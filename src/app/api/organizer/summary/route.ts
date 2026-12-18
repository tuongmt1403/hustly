import { NextRequest, NextResponse } from "next/server";
import { isVerifiedOrganizerRequest } from "@/lib/server-auth";
import { withDbRead } from "@/lib/server-db";

export async function GET(req: NextRequest) {
  const authenticated = await isVerifiedOrganizerRequest(req);
  if (!authenticated) {
    return NextResponse.json({ authenticated: false, pendingCount: 0 });
  }

  const pendingCount = await withDbRead(
    (db) => db.cloneAlerts.filter((a) => a.status === "PENDING").length
  );
  return NextResponse.json({ authenticated: true, pendingCount });
}
