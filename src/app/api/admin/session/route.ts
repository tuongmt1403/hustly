import { NextResponse } from "next/server";
import { getPlatformAdmin } from "@/lib/platform-admin";

export async function GET() {
  try {
    const admin = await getPlatformAdmin();
    return NextResponse.json({
      authenticated: Boolean(admin),
      email: admin?.email ?? null,
    });
  } catch (error) {
    console.error("Unable to check platform admin session:", error);
    return NextResponse.json(
      { error: "Cổng Admin chưa được cấu hình đầy đủ." },
      { status: 503 }
    );
  }
}
