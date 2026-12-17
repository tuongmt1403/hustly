import { NextResponse } from "next/server";
import { getFirebaseSession } from "@/lib/firebase/session";
import { isPlatformOrganizerEmail } from "@/lib/platform-organizer";
import {
  attachOrganizerCookie,
  createOrganizerToken,
} from "@/lib/server-auth";

export async function POST() {
  try {
    const identity = await getFirebaseSession();
    if (
      !identity?.email ||
      identity.email_verified !== true ||
      !isPlatformOrganizerEmail(identity.email)
    ) {
      return NextResponse.json(
        { error: "Email này chưa được cấp quyền Ban tổ chức." },
        { status: 403 }
      );
    }

    const response = NextResponse.json({ ok: true });
    attachOrganizerCookie(response, createOrganizerToken());
    return response;
  } catch (error) {
    console.error("Unable to create organizer session:", error);
    return NextResponse.json(
      { error: "Không thể mở phiên Ban tổ chức." },
      { status: 503 }
    );
  }
}
