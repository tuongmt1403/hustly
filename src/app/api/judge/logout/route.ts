import { NextResponse } from "next/server";
import { FIREBASE_SESSION_COOKIE } from "@/lib/firebase/session";
import { clearOrganizerCookie, clearParticipantCookie } from "@/lib/server-auth";

export async function POST() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(FIREBASE_SESSION_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  clearOrganizerCookie(response);
  clearParticipantCookie(response);
  return response;
}
