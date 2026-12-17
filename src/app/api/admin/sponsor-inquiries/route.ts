import { NextRequest, NextResponse } from "next/server";
import { getPlatformAdmin } from "@/lib/platform-admin";
import { getFirebaseCollection } from "@/lib/firebase/data";

export async function GET() {
  try {
    const admin = await getPlatformAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Không có quyền Admin." }, { status: 401 });
    }

    const snapshot = await getFirebaseCollection("sponsor_inquiries")
      .orderBy("created_at", "desc")
      .limit(200)
      .get();
    const inquiries: Record<string, unknown>[] = snapshot.docs.map(
      (document) =>
        ({
          id: document.id,
          ...document.data(),
        }) as Record<string, unknown>
    );
    return NextResponse.json({ inquiries });
  } catch (error) {
    console.error("Unable to list sponsor inquiries:", error);
    return NextResponse.json(
      { error: "Không tải được hộp thư tài trợ." },
      { status: 503 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const admin = await getPlatformAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Không có quyền Admin." }, { status: 401 });
    }

    let body: { id?: unknown; status?: unknown };
    try {
      body = (await req.json()) as typeof body;
    } catch {
      return NextResponse.json({ error: "Dữ liệu không hợp lệ." }, { status: 400 });
    }
    const validStatuses = ["new", "contacted", "closed", "spam"];
    if (
      typeof body.id !== "string" ||
      typeof body.status !== "string" ||
      !validStatuses.includes(body.status)
    ) {
      return NextResponse.json({ error: "Trạng thái yêu cầu không hợp lệ." }, { status: 400 });
    }

    const inquiry = getFirebaseCollection("sponsor_inquiries").doc(body.id);
    const existing = await inquiry.get();
    if (!existing.exists) {
      return NextResponse.json(
        { error: "Không tìm thấy yêu cầu để cập nhật." },
        { status: 404 }
      );
    }
    await inquiry.update({
      status: body.status,
      updated_at: new Date().toISOString(),
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Unable to update sponsor inquiry:", error);
    return NextResponse.json(
      { error: "Không cập nhật được yêu cầu tài trợ." },
      { status: 503 }
    );
  }
}
