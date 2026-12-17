import { NextResponse } from "next/server";
import { getPlatformAdmin } from "@/lib/platform-admin";
import {
  attachOrganizerCookie,
  createOrganizerToken,
} from "@/lib/server-auth";

export async function POST() {
  try {
    const admin = await getPlatformAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Không có quyền Admin." }, { status: 401 });
    }

    const response = NextResponse.json({ ok: true });
    attachOrganizerCookie(response, createOrganizerToken());
    return response;
  } catch (error) {
    console.error("Unable to create organizer session for platform admin:", error);
    return NextResponse.json(
      { error: "Không thể mở quyền nghiệp vụ BTC." },
      { status: 503 }
    );
  }
}
