import "server-only";
import crypto from "node:crypto";
import { checkRateLimit } from "@/lib/server-auth";
import { getFirebaseAdminFirestore } from "@/lib/firebase/admin";

export type RequestRateLimitResult = {
  available: boolean;
  allowed: boolean;
  retryAfterSec: number;
};

export async function checkRequestRateLimit(
  scope: string,
  key: string,
  maxRequests: number,
  windowMs: number
): Promise<RequestRateLimitResult> {
  if (process.env.NODE_ENV !== "production") {
    return {
      available: true,
      ...checkRateLimit(`${scope}:${key}`, maxRequests, windowMs),
    };
  }

  try {
    const allowed = await consumeSharedRateLimit(
      `${scope}:${key}`,
      maxRequests,
      Math.max(1, Math.ceil(windowMs / 1000))
    );
    return {
      available: true,
      allowed,
      retryAfterSec: allowed ? 0 : Math.max(1, Math.ceil(windowMs / 1000)),
    };
  } catch (error) {
    console.error(`Unable to apply ${scope} rate limit:`, error);
    return { available: false, allowed: false, retryAfterSec: 0 };
  }
}

export async function consumeSharedRateLimit(
  key: string,
  limit: number,
  windowSeconds: number
): Promise<boolean> {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    throw new Error("SESSION_SECRET must be configured for shared rate limiting.");
  }
  const keyHash = crypto
    .createHmac("sha256", secret)
    .update(key)
    .digest("hex");
  const firestore = getFirebaseAdminFirestore();
  const rateRef = firestore.collection("hustly_rate_limits").doc(keyHash);
  return firestore.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(rateRef);
    const now = Date.now();
    const cutoff = now - windowSeconds * 1000;
    const storedEvents = snapshot.data()?.events;
    const recentEvents = Array.isArray(storedEvents)
      ? storedEvents.filter(
          (timestamp): timestamp is number =>
            typeof timestamp === "number" && timestamp > cutoff
        )
      : [];
    if (recentEvents.length >= limit) return false;
    transaction.set(rateRef, {
      events: [...recentEvents, now],
      expiresAt: new Date(now + windowSeconds * 1000),
    });
    return true;
  });
}
