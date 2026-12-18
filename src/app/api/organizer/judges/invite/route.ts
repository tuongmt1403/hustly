import { NextRequest, NextResponse } from "next/server";
import { isValidEmailSyntax } from "@/lib/anti-clone";
import { isVerifiedOrganizerRequest } from "@/lib/server-auth";
import { withDbRead, withDbWrite } from "@/lib/server-db";

export async function POST(req: NextRequest) {
  if (!(await isVerifiedOrganizerRequest(req))) {
    return NextResponse.json(
      { error: "Vui lòng đăng nhập quyền BTC." },
      { status: 401 }
    );
  }

  let body: { judgeId?: unknown; email?: unknown };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Dữ liệu không hợp lệ." }, { status: 400 });
  }

  const judgeId = typeof body.judgeId === "string" ? body.judgeId.trim() : "";
  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!judgeId || !isValidEmailSyntax(email)) {
    return NextResponse.json(
      { error: "Vui lòng chọn giám khảo và nhập email hợp lệ." },
      { status: 400 }
    );
  }

  const existing = await withDbRead((db) => ({
    judge: db.judges.find((candidate) => candidate.id === judgeId) ?? null,
    duplicate: db.judges.some(
      (candidate) =>
        candidate.id !== judgeId && candidate.email?.toLowerCase() === email
    ),
  }));
  if (!existing.judge) {
    return NextResponse.json(
      { error: "Không tìm thấy giám khảo." },
      { status: 404 }
    );
  }
  if (existing.duplicate) {
    return NextResponse.json(
      { error: "Email này đã được gắn với một giám khảo khác." },
      { status: 409 }
    );
  }

  try {
    const updated = await withDbWrite((db) => {
      const target = db.judges.find((candidate) => candidate.id === judgeId);
      if (!target) return false;
      if (
        db.judges.some(
          (candidate) =>
            candidate.id !== judgeId &&
            candidate.email?.toLowerCase() === email
        )
      ) {
        return false;
      }
      target.email = email;
      return true;
    });
    if (!updated) {
      return NextResponse.json(
        { error: "Email đã thay đổi đồng thời; hãy tải lại danh sách giám khảo." },
        { status: 409 }
      );
    }

    return NextResponse.json({
      ok: true,
      message: `Đã gắn ${email} với hồ sơ giám khảo. Tạo tài khoản Firebase cho email này và hướng dẫn giám khảo xác minh email để đăng nhập.`,
    });
  } catch (error) {
    console.error("Unable to invite judge:", error);
    return NextResponse.json(
      { error: "Không thể cấp quyền giám khảo. Kiểm tra cấu hình và thử lại." },
      { status: 503 }
    );
  }
}
