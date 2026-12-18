import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { normalizeIpAddress } from "./anti-clone";
import { areDemoToolsEnabled } from "./demo-tools";

export const ORGANIZER_COOKIE = "hustly_org_session";
export const DEVICE_COOKIE = "hustly_device_id";

const SESSION_SECRET =
  process.env.SESSION_SECRET ??
  (process.env.NODE_ENV === "development"
    ? "hustly-local-dev-secret-change-in-prod-2026"
    : "");

const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

// Lightweight in-process sliding window rate limiter per IP+bucket
const rateBuckets = new Map<string, number[]>();

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const cutoff = now - windowMs;
  const recent = (rateBuckets.get(key) ?? []).filter((t) => t > cutoff);
  if (recent.length >= maxRequests) {
    const retryAfterSec = Math.max(
      1,
      Math.ceil((recent[0] + windowMs - now) / 1000)
    );
    rateBuckets.set(key, recent);
    return { allowed: false, retryAfterSec };
  }
  recent.push(now);
  rateBuckets.set(key, recent);
  return { allowed: true, retryAfterSec: 0 };
}

function signPayload(payload: string): string {
  if (!SESSION_SECRET) {
    throw new Error("SESSION_SECRET must be configured outside development.");
  }
  return crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(payload)
    .digest("hex");
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function createOrganizerToken(): string {
  const exp = Date.now() + SESSION_TTL_MS;
  const nonce = crypto.randomBytes(12).toString("hex");
  const payload = `organizer:${exp}:${nonce}`;
  const sig = signPayload(payload);
  return Buffer.from(`${payload}.${sig}`).toString("base64url");
}

export function verifyOrganizerToken(token: string | undefined): boolean {
  if (!token) return false;
  try {
    const decoded = Buffer.from(token, "base64url").toString("utf8");
    const lastDot = decoded.lastIndexOf(".");
    if (lastDot === -1) return false;
    const payload = decoded.slice(0, lastDot);
    const sig = decoded.slice(lastDot + 1);
    const expected = signPayload(payload);
    if (!safeEqual(sig, expected)) return false;

    const parts = payload.split(":");
    if (parts[0] !== "organizer") return false;
    const exp = Number(parts[1]);
    return Number.isFinite(exp) && Date.now() < exp;
  } catch {
    return false;
  }
}

export function isOrganizerRequest(req: NextRequest): boolean {
  const cookie = req.cookies.get(ORGANIZER_COOKIE)?.value;
  return verifyOrganizerToken(cookie);
}

/**
 * Use for organizer-only API routes. The signed cookie is only a transport
 * convenience; the Firebase session and current allowlist remain authoritative.
 * This closes the gap where a disabled/revoked organizer could keep using an
 * old cookie until its TTL expired.
 */
export async function isVerifiedOrganizerRequest(
  req: NextRequest
): Promise<boolean> {
  if (!isOrganizerRequest(req)) return false;
  try {
    const [{ getFirebaseSession }, { isPlatformOrganizerEmail }] = await Promise.all([
      import("./firebase/session"),
      import("./platform-organizer"),
    ]);
    const identity = await getFirebaseSession(true);
    return Boolean(
      identity?.email &&
        identity.email_verified === true &&
        isPlatformOrganizerEmail(identity.email)
    );
  } catch {
    return false;
  }
}

export function attachOrganizerCookie(res: NextResponse, token: string): void {
  res.cookies.set(ORGANIZER_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });
}

export function clearOrganizerCookie(res: NextResponse): void {
  res.cookies.set(ORGANIZER_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

// ---------------------------------------------------------------------------
// Participant (team) session: signed HttpOnly cookie
// ---------------------------------------------------------------------------

export const PARTICIPANT_COOKIE = "hustly_participant_session";
const PARTICIPANT_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export interface ParticipantSession {
  userId?: string;
  email: string;
  fullName: string;
  teamId: string;
  teamName: string;
  competitionId: string;
}

export type PublicParticipantSession = Omit<ParticipantSession, "userId">;

export function toPublicParticipantSession(
  session: ParticipantSession
): PublicParticipantSession {
  return {
    email: session.email,
    fullName: session.fullName,
    teamId: session.teamId,
    teamName: session.teamName,
    competitionId: session.competitionId,
  };
}

interface ParticipantTokenPayload extends ParticipantSession {
  exp: number;
}

export function createParticipantToken(session: ParticipantSession): string {
  const payload: ParticipantTokenPayload = {
    userId: session.userId,
    email: session.email,
    fullName: session.fullName,
    teamId: session.teamId,
    teamName: session.teamName,
    competitionId: session.competitionId,
    exp: Date.now() + PARTICIPANT_TTL_MS,
  };
  const body = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const sig = signPayload(`participant:${body}`);
  return `${body}.${sig}`;
}

export function verifyParticipantToken(
  token: string | undefined
): ParticipantSession | null {
  if (!token) return null;
  try {
    const lastDot = token.lastIndexOf(".");
    if (lastDot === -1) return null;
    const body = token.slice(0, lastDot);
    const sig = token.slice(lastDot + 1);
    if (!safeEqual(sig, signPayload(`participant:${body}`))) return null;

    const parsed = JSON.parse(
      Buffer.from(body, "base64url").toString("utf8")
    ) as Partial<ParticipantTokenPayload>;
    if (
      (parsed.userId !== undefined && typeof parsed.userId !== "string") ||
      typeof parsed.email !== "string" ||
      typeof parsed.fullName !== "string" ||
      typeof parsed.teamId !== "string" ||
      typeof parsed.teamName !== "string" ||
      typeof parsed.competitionId !== "string" ||
      typeof parsed.exp !== "number" ||
      !Number.isFinite(parsed.exp) ||
      Date.now() >= parsed.exp
    ) {
      return null;
    }
    return {
      userId: parsed.userId,
      email: parsed.email,
      fullName: parsed.fullName,
      teamId: parsed.teamId,
      teamName: parsed.teamName,
      competitionId: parsed.competitionId,
    };
  } catch {
    return null;
  }
}

export function getParticipantSession(
  req: NextRequest
): ParticipantSession | null {
  return verifyParticipantToken(req.cookies.get(PARTICIPANT_COOKIE)?.value);
}

export function attachParticipantCookie(
  res: NextResponse,
  session: ParticipantSession
): void {
  res.cookies.set(PARTICIPANT_COOKIE, createParticipantToken(session), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: Math.floor(PARTICIPANT_TTL_MS / 1000),
  });
}

export function clearParticipantCookie(res: NextResponse): void {
  res.cookies.set(PARTICIPANT_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

/**
 * Demo scenarios (IP/device spoofing presets) are honored only for local
 * development hosts or authenticated organizers, and only when not disabled.
 */
export function isDemoToolsAllowed(req: NextRequest): boolean {
  if (!areDemoToolsEnabled()) return false;
  const host = (req.headers.get("host") ?? "").trim().toLowerCase();
  const isLocalHost =
    host === "localhost" ||
    host === "127.0.0.1" ||
    host.startsWith("localhost:") ||
    host.startsWith("127.0.0.1:");
  return isLocalHost || isOrganizerRequest(req);
}

/**
 * Extracts real client IP server-side from trusted headers.
 */
export function extractServerIp(req: NextRequest): string {
  const cfIp = req.headers.get("cf-connecting-ip");
  if (cfIp) return normalizeIpAddress(cfIp);

  const realIp = req.headers.get("x-real-ip");
  if (realIp) return normalizeIpAddress(realIp);

  const xff = req.headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return normalizeIpAddress(first);
  }
  return "127.0.0.1";
}

/**
 * Reads or issues a server-signed HttpOnly device attestation cookie.
 */
export function resolveServerDeviceCookie(req: NextRequest): {
  deviceId: string;
  cookieToSet?: string;
} {
  const existing = req.cookies.get(DEVICE_COOKIE)?.value;
  if (existing) {
    const [id, sig] = existing.split(".");
    if (id && sig && safeEqual(sig, signPayload(`dev:${id}`))) {
      return { deviceId: id };
    }
  }
  const newId = `dev_srv_${crypto.randomBytes(8).toString("hex")}`;
  const sig = signPayload(`dev:${newId}`);
  return { deviceId: newId, cookieToSet: `${newId}.${sig}` };
}

export function attachDeviceCookie(
  res: NextResponse,
  cookieValue: string
): void {
  res.cookies.set(DEVICE_COOKIE, cookieValue, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && process.env.HTTPS === "true",
    path: "/",
    maxAge: 365 * 24 * 60 * 60,
  });
}

export function describeUserAgent(req: NextRequest): string {
  const ua = req.headers.get("user-agent") ?? "";
  const os = /Windows/i.test(ua)
    ? "Windows"
    : /Macintosh|Mac OS/i.test(ua)
      ? "macOS"
      : /iPhone|iPad/i.test(ua)
        ? "iOS"
        : /Android/i.test(ua)
          ? "Android"
          : /Linux/i.test(ua)
            ? "Linux"
            : "Thiết bị web";
  const browser = /Edg\//i.test(ua)
    ? "Edge"
    : /Chrome\//i.test(ua)
      ? "Chrome"
      : /Firefox\//i.test(ua)
        ? "Firefox"
        : /Safari\//i.test(ua)
          ? "Safari"
          : "Browser";
  return `${os} · ${browser}`;
}
