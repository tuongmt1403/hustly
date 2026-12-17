import { NextRequest, NextResponse } from "next/server";
import { isOrganizerRequest } from "@/lib/server-auth";
import { withDbRead } from "@/lib/server-db";

export async function GET(req: NextRequest) {
  if (!isOrganizerRequest(req)) {
    return NextResponse.json(
      { error: "Vui lòng đăng nhập quyền BTC." },
      { status: 401 }
    );
  }

  const data = await withDbRead((db) => ({
    judges: db.judges,
    submissions: db.submissions,
    evaluations: db.evaluations,
    cloneAlerts: db.cloneAlerts,
    suggestions: db.suggestions,
    activeSessionCount: db.ipRecords.filter((r) => !r.revoked).length,
    demoToolsEnabled: process.env.ALLOW_DEMO_TOOLS !== "false",
  }));

  return NextResponse.json(data);
}
