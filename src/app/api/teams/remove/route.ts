import { NextRequest, NextResponse } from "next/server";
import { normalizeCanonicalEmail } from "@/lib/anti-clone";
import { getParticipantSession, isVerifiedOrganizerRequest } from "@/lib/server-auth";
import { withDbWrite } from "@/lib/server-db";
import { verifyParticipantSessionIdentity } from "@/lib/participant-identity";
import { isParticipantTeamLeader } from "@/lib/team-authorization";

export async function POST(req: NextRequest) {
  const isOrg = await isVerifiedOrganizerRequest(req);
  const participant = getParticipantSession(req);
  if (!isOrg && !participant) {
    return NextResponse.json(
      {
        error:
          "Vui lòng đăng nhập phiên đội (trưởng nhóm hoặc Ban tổ chức) trước khi gỡ thành viên khỏi đội.",
      },
      { status: 401 }
    );
  }
  if (!isOrg && participant) {
    const identityCheck = await verifyParticipantSessionIdentity(
      participant.userId
    );
    if (!identityCheck.valid) {
      return NextResponse.json(
        { error: identityCheck.error },
        { status: identityCheck.status }
      );
    }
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
        error: `Phiên hiện tại thuộc đội ${participant.teamName}. Vui lòng đăng nhập phiên đội của đội này để gỡ thành viên.`,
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
            "Phiên đăng ký của đội đã bị Ban tổ chức thu hồi — không thể gỡ thành viên.",
        };
      }
    }

    const team = db.teams.find((t) => t.id === teamId);
    if (!team) return { status: 404, error: "Không tìm thấy đội." };
    if (
      !isOrg &&
      participant &&
      !isParticipantTeamLeader(db, participant, teamId)
    ) {
      return {
        status: 403,
        error: "Chỉ trưởng nhóm mới có thể gỡ thành viên.",
      };
    }
    const member = team.members.find((m) => m.id === memberId);
    if (!member) return { status: 404, error: "Không tìm thấy thành viên." };
    if (member.isLeader) {
      return { status: 403, error: "Không thể gỡ Trưởng nhóm khỏi đội." };
    }
    team.members = team.members.filter((m) => m.id !== memberId);
    const candidateAuthUserId = db.candidateAuthUserIds[memberId];
    for (const record of db.ipRecords) {
      if (
        record.activeTeamByCompetition[team.competitionId]?.teamId ===
          team.id &&
        (`M-${record.id}` === memberId ||
          (candidateAuthUserId &&
            record.authUserId === candidateAuthUserId))
      ) {
        record.revoked = true;
      }
    }
    for (const request of db.joinRequests) {
      if (
        request.teamId === team.id &&
        request.competitionId === team.competitionId &&
        request.status === "accepted" &&
        (`M-${request.id}` === memberId ||
          (candidateAuthUserId &&
            request.applicantAuthUserId === candidateAuthUserId))
      ) {
        request.status = "revoked";
      }
    }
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
