import "server-only";
import { getFirebaseSession } from "@/lib/firebase/session";
import { withDbRead } from "@/lib/server-db";

export async function getAuthenticatedJudge() {
  const identity = await getFirebaseSession();
  if (!identity?.email || identity.email_verified !== true) return null;

  const email = identity.email.trim().toLowerCase();
  const judge = await withDbRead(
    (db) => db.judges.find((candidate) => candidate.email?.toLowerCase() === email) ?? null
  );
  if (!judge) return null;

  return { id: judge.id, uid: identity.uid, email, name: judge.name };
}
