import { auth, firestore } from "./firebase-admin.mjs";
import {
  ALL_BACKUP_COLLECTIONS,
  LEGACY_COLLECTION,
  LEGACY_DOC_ID,
  META_COLLECTION,
  META_DOC_ID,
  SCHEMA_VERSION,
} from "./firestore-v2-helpers.mjs";

const failures = [];
const warnings = [];

function checkPass(label) {
  console.log(`[PASS] ${label}`);
}

function checkWarn(label) {
  warnings.push(label);
  console.log(`[WARN] ${label}`);
}

function checkFail(label) {
  failures.push(label);
  console.log(`[FAIL] ${label}`);
}

// 1. Environment Configuration Checks
const requiredPublicEnv = [
  "NEXT_PUBLIC_FIREBASE_API_KEY",
  "NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN",
  "NEXT_PUBLIC_FIREBASE_PROJECT_ID",
  "NEXT_PUBLIC_FIREBASE_APP_ID",
];
const missingPublic = requiredPublicEnv.filter((key) => !(process.env[key] ?? "").trim());
if (missingPublic.length > 0) {
  checkFail(`Thiếu biến client Firebase: ${missingPublic.join(", ")}`);
} else {
  checkPass("Cấu hình NEXT_PUBLIC_FIREBASE_* đầy đủ.");
}

const secret = (process.env.SESSION_SECRET ?? "").trim();
if (secret.length < 32) {
  checkFail("SESSION_SECRET phải dài ít nhất 32 ký tự.");
} else {
  checkPass("SESSION_SECRET đạt độ dài >= 32 ký tự.");
}

if (process.env.ALLOW_DEMO_TOOLS === "false" && process.env.NEXT_PUBLIC_DEMO_CATALOG === "false") {
  checkPass("Đã tắt ALLOW_DEMO_TOOLS=false & NEXT_PUBLIC_DEMO_CATALOG=false cho staging/prod.");
} else {
  checkWarn(
    `Đang bật cờ demo (${process.env.ALLOW_DEMO_TOOLS ?? "unset"} / ${
      process.env.NEXT_PUBLIC_DEMO_CATALOG ?? "unset"
    }) — hãy đặt cả hai về false trước khi mở thật.`
  );
}

// 2. Firestore v2 Collections & Counters Check
let judgeRows = [];
try {
  const [metaSnap, legacySnap] = await Promise.all([
    firestore.collection(META_COLLECTION).doc(META_DOC_ID).get(),
    firestore.collection(LEGACY_COLLECTION).doc(LEGACY_DOC_ID).get(),
  ]);

  if (!metaSnap.exists) {
    if (legacySnap.exists) {
      checkFail(
        "Firestore vẫn đang dùng document đơn lẻ cũ (hustly_app_state/current). Hãy chạy 'npm run db:migrate-collections' để tách collection."
      );
    } else {
      checkFail(
        "Firestore chưa được khởi tạo (thiếu hustly_meta/counters). Hãy chạy 'npm run db:init-empty' hoặc 'npm run db:import-json'."
      );
    }
  } else {
    const meta = metaSnap.data() ?? {};
    if (meta.schemaVersion === SCHEMA_VERSION) {
      checkPass(`Firestore v${SCHEMA_VERSION} multi-collection (${META_COLLECTION}/${META_DOC_ID}) đã sẵn sàng.`);
    } else {
      checkWarn(`schemaVersion trong ${META_COLLECTION}/${META_DOC_ID} là ${meta.schemaVersion ?? "unset"}.`);
    }

    const colSnaps = await Promise.all(
      ALL_BACKUP_COLLECTIONS.map((col) => firestore.collection(col).get())
    );
    const countsLine = ALL_BACKUP_COLLECTIONS.map(
      (col, idx) => `${col}=${colSnaps[idx].size}`
    ).join(", ");
    console.log(`[INFO] Số lượng document hiện có: ${countsLine}`);

    const judgesIdx = ALL_BACKUP_COLLECTIONS.indexOf("hustly_judges");
    if (judgesIdx !== -1) {
      judgeRows = colSnaps[judgesIdx].docs.map((d) => ({
        id: d.id,
        ...d.data(),
      }));
    }
  }
} catch (error) {
  checkFail(
    `Không kết nối được Firestore: ${
      error instanceof Error ? error.message : "unknown error"
    }`
  );
}

// 3. Firebase Auth Role Accounts (Admin, BTC, Judges)
async function verifyAuthEmailList(emails, roleLabel, requiredNonEmpty) {
  if (emails.length === 0) {
    if (requiredNonEmpty) {
      checkFail(`Thiếu danh sách email cho vai trò ${roleLabel}.`);
    } else {
      checkWarn(`Chưa cấu hình email nào cho vai trò ${roleLabel}.`);
    }
    return;
  }

  for (const email of emails) {
    try {
      const userRecord = await auth.getUserByEmail(email);
      if (userRecord.disabled) {
        checkFail(`${roleLabel} (${email}) đang bị VÔ HIỆU HÓA trong Firebase Auth.`);
      } else if (!userRecord.emailVerified) {
        checkFail(
          `${roleLabel} (${email}) chưa xác minh email (emailVerified=false). Hãy xác minh trước khi mở cổng.`
        );
      } else {
        checkPass(`${roleLabel} (${email}) tồn tại & đã xác minh email.`);
      }
    } catch {
      checkFail(
        `${roleLabel} (${email}) CHƯA tồn tại trong Firebase Authentication — hãy tạo user trong Firebase Console.`
      );
    }
  }
}

const adminEmails = (process.env.PLATFORM_ADMIN_EMAILS ?? "")
  .split(",")
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);
const organizerEmails = (process.env.PLATFORM_ORGANIZER_EMAILS ?? "")
  .split(",")
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

await verifyAuthEmailList(adminEmails, "Admin", true);
await verifyAuthEmailList(organizerEmails, "BTC", false);

for (const judge of judgeRows) {
  const email = typeof judge.email === "string" ? judge.email.trim().toLowerCase() : "";
  if (!email) {
    checkWarn(`Hồ sơ giám khảo ${judge.name ?? judge.id} chưa gắn email để đăng nhập /judge.`);
    continue;
  }
  await verifyAuthEmailList([email], `Giám khảo (${judge.name ?? judge.id})`, false);
}

console.log(
  `\nTổng kết Pilot Verify: ${failures.length} lỗi chặn phát hành, ${warnings.length} cảnh báo.`
);
if (failures.length > 0) {
  process.exit(1);
}
