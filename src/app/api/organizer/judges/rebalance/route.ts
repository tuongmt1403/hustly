import { NextRequest, NextResponse } from "next/server";
import { rebalanceAllSubmissions } from "@/lib/judge-balancer";
import { isVerifiedOrganizerRequest } from "@/lib/server-auth";
import { withDbWrite } from "@/lib/server-db";

export async function POST(req: NextRequest) {
  if (!(await isVerifiedOrganizerRequest(req))) {
    return NextResponse.json(
      { error: "Vui lòng đăng nhập quyền BTC." },
      { status: 401 }
    );
  }

  let body: { competitionId?: string; resetLocks?: boolean } = {};
  try {
    body = (await req.json()) as {
      competitionId?: string;
      resetLocks?: boolean;
    };
  } catch {
    // Allow empty body
  }

  const submissions = await withDbWrite((db) => {
    db.submissions = rebalanceAllSubmissions(db.submissions, db.judges, {
      competitionId:
        body.competitionId && body.competitionId !== "all"
          ? body.competitionId
          : undefined,
      resetLocks: body.resetLocks ?? false,
    });
    return db.submissions;
  });

  return NextResponse.json({ submissions });
}
