import "server-only";
import { getFirebaseSession } from "@/lib/firebase/session";

export async function getPlatformAdmin() {
  const allowedEmails = new Set(
    (process.env.PLATFORM_ADMIN_EMAILS ?? "")
      .split(",")
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean)
  );
  if (allowedEmails.size === 0) {
    throw new Error("PLATFORM_ADMIN_EMAILS must contain at least one address.");
  }

  const identity = await getFirebaseSession();
  if (
    !identity?.email ||
    identity.email_verified !== true ||
    !allowedEmails.has(identity.email.toLowerCase())
  ) {
    return null;
  }

  return { id: identity.uid, email: identity.email };
}
