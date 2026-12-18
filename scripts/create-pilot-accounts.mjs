import { auth, firestore, configuredProjectId } from "./firebase-admin.mjs";

if (process.env.PILOT_ENV !== "staging" || process.argv[2] !== "--confirm-staging") {
  console.error(
    "[STOP] Chỉ chạy trên Firebase staging: đặt PILOT_ENV=staging và truyền --confirm-staging."
  );
  process.exit(1);
}

const password = (process.env.PILOT_TEST_PASSWORD ?? "").trim();
if (password.length < 12) {
  console.error("[STOP] PILOT_TEST_PASSWORD phải có ít nhất 12 ký tự.");
  process.exit(1);
}

const accounts = [
  { email: "pilot-admin@example.test", name: "Pilot Admin", role: "admin" },
  { email: "pilot-organizer@example.test", name: "Pilot BTC", role: "organizer" },
  { email: "pilot-judge-1@example.test", name: "Pilot Judge One", role: "judge", judgeId: "pilot-judge-1" },
  { email: "pilot-judge-2@example.test", name: "Pilot Judge Two", role: "judge", judgeId: "pilot-judge-2" },
  { email: "pilot-candidate-1@example.test", name: "Pilot Candidate One", role: "candidate" },
  { email: "pilot-candidate-2@example.test", name: "Pilot Candidate Two", role: "candidate" },
];

async function ensureUser(account) {
  try {
    const existing = await auth.getUserByEmail(account.email);
    await auth.updateUser(existing.uid, {
      displayName: account.name,
      password,
      emailVerified: true,
      disabled: false,
    });
    return existing.uid;
  } catch (error) {
    if (error?.code !== "auth/user-not-found") throw error;
    const created = await auth.createUser({
      email: account.email,
      displayName: account.name,
      password,
      emailVerified: true,
    });
    return created.uid;
  }
}

for (const account of accounts) {
  const uid = await ensureUser(account);
  console.log(`[OK] ${account.role}: ${account.email} (${uid})`);

  if (account.role === "judge") {
    await firestore.collection("hustly_judges").doc(account.judgeId).set(
      {
        id: account.judgeId,
        name: account.name,
        initials: account.name
          .split(" ")
          .map((part) => part[0])
          .join("")
          .slice(0, 3)
          .toUpperCase(),
        email: account.email,
        title: "Pilot Judge",
        organization: "Hustly QA",
        affiliation_university_id: "pilot",
        affiliation_university: "Pilot QA",
        tracks: ["ai-tech", "edtech", "fintech", "social-impact"],
        mentored_team_ids: [],
        max_capacity: 20,
      },
      { merge: true }
    );
    console.log(`[OK] Hồ sơ judge đã sẵn sàng: ${account.judgeId}`);
  }
}

console.log(`\n[READY] Pilot accounts created/updated in Firebase project: ${configuredProjectId}`);
console.log("[NEXT] Chỉ thêm pilot-admin và pilot-organizer vào allowlist của staging.");
console.log("[NEXT] Không dùng các tài khoản này ở production và không commit password.");
