import "server-only";

import { cookies } from "next/headers";
import type { DecodedIdToken } from "firebase-admin/auth";
import { getFirebaseAdminAuth } from "@/lib/firebase/admin";

export const FIREBASE_SESSION_COOKIE = "hustly_firebase_session";
export const FIREBASE_SESSION_MAX_AGE_MS = 5 * 24 * 60 * 60 * 1000;

export async function getFirebaseSession(
  checkRevoked = true
): Promise<DecodedIdToken | null> {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get(FIREBASE_SESSION_COOKIE)?.value;
  if (!sessionCookie) return null;

  try {
    return await getFirebaseAdminAuth().verifySessionCookie(
      sessionCookie,
      checkRevoked
    );
  } catch (error) {
    const code =
      typeof error === "object" && error !== null && "code" in error
        ? String(error.code)
        : "";
    if (code.startsWith("auth/")) return null;
    throw error;
  }
}
