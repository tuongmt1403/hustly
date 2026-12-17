import { NextResponse } from "next/server";
import { getPlatformAdmin } from "@/lib/platform-admin";
import { withDbRead } from "@/lib/server-db";

export async function GET() {
  try {
    const admin = await getPlatformAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Không có quyền Admin." }, { status: 401 });
    }

    const overview = await withDbRead((db) => {
      const progressByCompetition: Record<
        string,
        {
          participants: number;
          teams: number;
          submissions: number;
          pendingReview: number;
        }
      > = {};
      const ensure = (competitionId: string) =>
        (progressByCompetition[competitionId] ??= {
          participants: 0,
          teams: 0,
          submissions: 0,
          pendingReview: 0,
        });

      for (const record of db.ipRecords) {
        if (record.revoked) continue;
        for (const competitionId of Object.keys(record.activeTeamByCompetition)) {
          ensure(competitionId).participants += 1;
        }
      }
      for (const team of db.teams) {
        ensure(team.competitionId).teams += 1;
      }
      for (const submission of db.submissions) {
        ensure(submission.competitionId).submissions += 1;
      }
      for (const alert of db.cloneAlerts) {
        if (alert.status === "PENDING") {
          ensure(alert.competitionId).pendingReview += 1;
        }
      }

      return {
        activeParticipants: db.ipRecords.filter((record) => !record.revoked).length,
        teams: db.teams.length,
        submissions: db.submissions.length,
        pendingReview: db.cloneAlerts.filter((alert) => alert.status === "PENDING")
          .length,
        progressByCompetition,
      };
    });

    return NextResponse.json(overview);
  } catch (error) {
    console.error("Unable to load platform admin overview:", error);
    return NextResponse.json(
      { error: "Không tải được tiến độ hệ thống." },
      { status: 503 }
    );
  }
}
