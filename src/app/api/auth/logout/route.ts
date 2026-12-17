import { NextResponse } from "next/server";
import { clearOrganizerCookie } from "@/lib/server-auth";

export async function POST() {
  const res = NextResponse.json({ ok: true });
  clearOrganizerCookie(res);
  return res;
}
