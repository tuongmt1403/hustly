import { auth } from "./firebase-admin.mjs";

function parseAllowlist(raw) {
  return (raw ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

const allowlist = Array.from(
  new Set([
    ...parseAllowlist(process.env.PLATFORM_ADMIN_EMAILS),
    ...parseAllowlist(process.env.PLATFORM_ORGANIZER_EMAILS),
  ])
);

if (allowlist.length === 0) {
  console.error(
    "[FAIL] Chưa cấu hình PLATFORM_ADMIN_EMAILS hoặc PLATFORM_ORGANIZER_EMAILS trong .env.local."
  );
  process.exit(1);
}

const emailArg = process.argv.find((arg) => arg.startsWith("--email="));
const requestedEmail = emailArg ? emailArg.slice("--email=".length).trim().toLowerCase() : "";

if (requestedEmail && !allowlist.includes(requestedEmail)) {
  console.error(
    `[FAIL] Email "${requestedEmail}" không nằm trong PLATFORM_ADMIN_EMAILS / PLATFORM_ORGANIZER_EMAILS.`
  );
  process.exit(1);
}

const targetEmails = requestedEmail ? [requestedEmail] : allowlist;
let failures = 0;

for (const email of targetEmails) {
  try {
    const user = await auth.getUserByEmail(email);
    if (user.disabled) {
      console.error(`[FAIL] Tài khoản ${email} (UID: ${user.uid}) đang bị vô hiệu hóa.`);
      failures += 1;
      continue;
    }
    if (!user.emailVerified) {
      await auth.updateUser(user.uid, { emailVerified: true });
      console.log(`[VERIFIED] Đã xác minh email cho ${email} (UID: ${user.uid}).`);
    } else {
      console.log(`[OK] ${email} đã xác minh email (UID: ${user.uid}).`);
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "unknown error";
    console.error(
      `[FAIL] Chưa tìm thấy user "${email}" trong Firebase Authentication (${message}). Hãy tạo tài khoản trong Firebase Console hoặc đăng ký tại /account trước.`
    );
    failures += 1;
  }
}

if (failures > 0) {
  process.exit(1);
}
