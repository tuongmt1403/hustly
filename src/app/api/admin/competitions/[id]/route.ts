import { NextRequest, NextResponse } from "next/server";
import { getPlatformAdmin } from "@/lib/platform-admin";
import { getFirebaseCollection } from "@/lib/firebase/data";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getPlatformAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Không có quyền Admin." }, { status: 401 });
    }

    const { id } = await params;
    let body: { isPublished?: unknown; status?: unknown };
    try {
      body = (await req.json()) as typeof body;
    } catch {
      return NextResponse.json({ error: "Dữ liệu không hợp lệ." }, { status: 400 });
    }

    const updates: Record<string, boolean | string> = {};
    if (typeof body.isPublished === "boolean") {
      updates.is_published = body.isPublished;
    }
    if (
      typeof body.status === "string" &&
      ["open", "ongoing", "upcoming", "ended"].includes(body.status)
    ) {
      updates.status = body.status;
    }
    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: "Không có thay đổi hợp lệ." }, { status: 400 });
    }

    const competitionRef = getFirebaseCollection("platform_competitions").doc(id);
    const document = await competitionRef.get();
    if (!document.exists) {
      return NextResponse.json({ error: "Không tìm thấy cuộc thi." }, { status: 404 });
    }
    await competitionRef.update({
      ...updates,
      updated_at: new Date().toISOString(),
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Unable to update platform competition:", error);
    return NextResponse.json(
      { error: "Không thể cập nhật cuộc thi." },
      { status: 503 }
    );
  }
}
