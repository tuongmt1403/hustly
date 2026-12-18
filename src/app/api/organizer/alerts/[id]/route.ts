import { NextRequest, NextResponse } from "next/server";
import { isVerifiedOrganizerRequest } from "@/lib/server-auth";
import { withDbWrite } from "@/lib/server-db";
import { AlertStatus } from "@/lib/types";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isVerifiedOrganizerRequest(req))) {
    return NextResponse.json(
      { error: "Vui lòng đăng nhập quyền BTC." },
      { status: 401 }
    );
  }

  const { id } = await context.params;
  let body: { status?: AlertStatus; confirmReopen?: boolean };
  try {
    body = (await req.json()) as {
      status?: AlertStatus;
      confirmReopen?: boolean;
    };
  } catch {
    return NextResponse.json({ error: "Dữ liệu không hợp lệ." }, { status: 400 });
  }

  const nextStatus = body.status;
  if (
    nextStatus !== "BLOCKED_CONFIRMED" &&
    nextStatus !== "APPROVED_SHARED_WIFI"
  ) {
    return NextResponse.json(
      { error: "Trạng thái duyệt không hợp lệ." },
      { status: 400 }
    );
  }

  const outcome = await withDbWrite((db) => {
    const alert = db.cloneAlerts.find((a) => a.id === id);
    if (!alert) {
      return { status: 404, error: "Không tìm thấy cảnh báo." };
    }

    // Forbid approving hard-blocked clone alerts as "Shared Wi-Fi"
    if (
      alert.decision === "BLOCKED" &&
      nextStatus === "APPROVED_SHARED_WIFI"
    ) {
      return {
        status: 400,
        error:
          "Không thể duyệt Wi-Fi chung cho ca đã bị chặn cứng (trùng thiết bị hoặc email alias).",
      };
    }

    // Guard against accidental 1-click reversal of an already blocked/revoked shared-Wi-Fi alert
    if (
      alert.status === "BLOCKED_CONFIRMED" &&
      alert.decision === "SHARED_WIFI_REVIEW" &&
      nextStatus === "APPROVED_SHARED_WIFI" &&
      body.confirmReopen !== true
    ) {
      return {
        status: 400,
        error:
          "Cảnh báo này đã bị xác nhận thu hồi. Cần xác nhận mở lại duyệt (confirmReopen: true) để chuyển sang Duyệt Wi-Fi chung.",
      };
    }

    alert.status = nextStatus;

    // Atomically revoke or reinstate the linked provisional IpSessionRecord
    if (alert.sessionRecordId) {
      const rec = db.ipRecords.find((r) => r.id === alert.sessionRecordId);
      if (rec) {
        rec.revoked = nextStatus === "BLOCKED_CONFIRMED";
      }
    }

    return {
      status: 200,
      cloneAlerts: db.cloneAlerts,
      activeSessionCount: db.ipRecords.filter((r) => !r.revoked).length,
      pendingCount: db.cloneAlerts.filter((a) => a.status === "PENDING").length,
    };
  });

  if (outcome.status !== 200) {
    return NextResponse.json(
      { error: outcome.error },
      { status: outcome.status }
    );
  }

  return NextResponse.json(outcome);
}
