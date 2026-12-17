import { NextRequest, NextResponse } from "next/server";
import { normalizeCanonicalEmail } from "@/lib/anti-clone";
import { getParticipantSession, isOrganizerRequest } from "@/lib/server-auth";
import { withDbWrite } from "@/lib/server-db";

export async function POST(req: NextRequest) {
  const isOrg = isOrganizerRequest(req);
  const participant = getParticipantSession(req);
  if (!isOrg && !participant) {
    return NextResponse.json(
      {
        error:
          "Vui lòng đăng nhập phiên trưởng nhóm (hoặc BTC) trước khi gỡ thành viên khỏi đội.",
      },
      { status: 401 }
    );
  }

  let body: { teamId?: string; memberId?: string };
  try {
    body = (await req.json()) as { teamId?: string; memberId?: string };
  } catch {
    return NextResponse.json({ error: "Dữ liệu không hợp lệ." }, { status: 400 });
  }

  const { teamId, memberId } = body;
  if (!teamId || !memberId) {
    return NextResponse.json(
      { error: "Thiếu thông tin đội hoặc thành viên." },
      { status: 400 }
    );
  }

  if (!isOrg && participant && participant.teamId !== teamId) {
    return NextResponse.json(
      {
        error: `Phiên hiện tại thuộc đội ${participant.teamName}. Vui lòng đăng nhập đúng trưởng nhóm của đội này để gỡ thành viên.`,
      },
      { status: 403 }
    );
  }

  const outcome = await withDbWrite((db) => {
    if (!isOrg && participant) {
      const canonical = normalizeCanonicalEmail(participant.email);
      const matchingSessions = db.ipRecords.filter(
        (r) =>
          (r.canonicalEmail === canonical ||
            normalizeCanonicalEmail(r.rawEmail) === canonical) &&
          r.activeTeamByCompetition[participant.competitionId]?.teamId ===
            participant.teamId
      );
      if (
        matchingSessions.length > 0 &&
        matchingSessions.every((r) => Boolean(r.revoked))
      ) {
        return {
          status: 403,
          error:
            "Phiên đăng ký của đội đã bị BTC thu hồi — không thể gỡ thành viên.",
        };
      }
    }

    const team = db.teams.find((t) => t.id === teamId);
    if (!team) return { status: 404, error: "Không tìm thấy đội." };
    const member = team.members.find((m) => m.id === memberId);
    if (!member) return { status: 404, error: "Không tìm thấy thành viên." };
    if (member.isLeader) {
      return { status: 403, error: "Không thể gỡ Trưởng nhóm khỏi đội." };
    }
    team.members = team.members.filter((m) => m.id !== memberId);
    return { status: 200, teams: db.teams, candidates: db.candidates };
  });

  if (outcome.status !== 200) {
    return NextResponse.json(
      { error: outcome.error },
      { status: outcome.status }
    );
  }
  return NextResponse.json({
    teams: outcome.teams,
    candidates: outcome.candidates,
  });
}
