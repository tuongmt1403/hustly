import { NextRequest, NextResponse } from "next/server";
import { fillBackupJudgesForUnderstaffed } from "@/lib/judge-balancer";
import { isVerifiedOrganizerRequest } from "@/lib/server-auth";
import { withDbWrite } from "@/lib/server-db";

export async function POST(req: NextRequest) {
  if (!(await isVerifiedOrganizerRequest(req))) {
    return NextResponse.json(
      { error: "Vui lòng đăng nhập quyền BTC." },
      { status: 401 }
    );
  }

  let body: { competitionId?: string } = {};
  try {
    body = (await req.json()) as { competitionId?: string };
  } catch {
    // Allow empty body (defaults to all competitions)
  }

  const competitionId =
    body.competitionId && body.competitionId !== "all"
      ? body.competitionId
      : undefined;

  const result = await withDbWrite((db) => {
    const filled = fillBackupJudgesForUnderstaffed(db.submissions, db.judges, {
      competitionId,
      judgesPerSubmission: 2,
    });
    db.submissions = filled.submissions;
    return filled;
  });

  return NextResponse.json({
    filledCount: result.filledCount,
    remainingUnderstaffed: result.remainingUnderstaffed,
    submissions: result.submissions,
  });
}
