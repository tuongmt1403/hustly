import { NextRequest, NextResponse } from "next/server";
import { areDemoToolsEnabled } from "@/lib/demo-tools";
import { isVerifiedOrganizerRequest } from "@/lib/server-auth";
import { resetServerDb } from "@/lib/server-db";

export async function POST(req: NextRequest) {
  if (!(await isVerifiedOrganizerRequest(req))) {
    return NextResponse.json(
      { error: "Vui lòng đăng nhập quyền BTC." },
      { status: 401 }
    );
  }
  if (!areDemoToolsEnabled()) {
    return NextResponse.json(
      { error: "Không thể đặt lại dữ liệu trên môi trường production." },
      { status: 403 }
    );
  }

  const fresh = await resetServerDb();
  return NextResponse.json({
    judges: fresh.judges,
    submissions: fresh.submissions,
    cloneAlerts: fresh.cloneAlerts,
    suggestions: fresh.suggestions,
    chatMessageCount: fresh.chatMessages.length,
    activeSessionCount: fresh.ipRecords.filter((r) => !r.revoked).length,
    pendingCount: fresh.cloneAlerts.filter((a) => a.status === "PENDING").length,
  });
}
