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
          "Vui lòng đăng nhập phiên đội (trưởng nhóm hoặc Ban tổ chức) trước khi mời thành viên vào đội.",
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

  let body: { teamId?: string; candidateId?: string };
  try {
    body = (await req.json()) as { teamId?: string; candidateId?: string };
  } catch {
    return NextResponse.json({ error: "Dữ liệu không hợp lệ." }, { status: 400 });
  }

  const { teamId, candidateId } = body;
  if (!teamId || !candidateId) {
    return NextResponse.json(
      { error: "Thiếu thông tin đội hoặc ứng viên." },
      { status: 400 }
    );
  }

  if (!isOrg && participant && participant.teamId !== teamId) {
    return NextResponse.json(
      {
        error: `Phiên hiện tại thuộc đội ${participant.teamName}. Vui lòng đăng nhập phiên đội của đội này để mời thành viên.`,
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
            "Phiên đăng ký của đội đã bị Ban tổ chức thu hồi — không thể mời thành viên.",
        };
      }
    }

    const team = db.teams.find((t) => t.id === teamId);
    const cand = db.candidates.find((c) => c.id === candidateId);
    if (!team || !cand) {
      return { status: 404, error: "Không tìm thấy đội hoặc ứng viên." };
    }
    if (
      !isOrg &&
      participant &&
      !isParticipantTeamLeader(db, participant, teamId)
    ) {
      return {
        status: 403,
        error: "Chỉ trưởng nhóm mới có thể mời thành viên.",
      };
    }
    if (team.members.length >= team.maxSize) {
      return { status: 409, error: "Đội đã đủ số lượng thành viên tối đa." };
    }
    const candidateAuthUserId = db.candidateAuthUserIds[cand.id];
    if (process.env.NODE_ENV === "production" && !candidateAuthUserId) {
      return {
        status: 403,
        error:
          "Chỉ có thể mời hồ sơ đã xác minh tài khoản Hustly. Ứng viên cần đăng nhập và xác minh email trước.",
      };
    }
    const normalizedCandName = cand.name.trim().toLowerCase();
    const matchesCandidate = (m: {
      id: string;
      name: string;
      universityId: string;
    }) =>
      m.id === cand.id ||
      (m.name.trim().toLowerCase() === normalizedCandName &&
        m.universityId === cand.universityId);

    if (team.members.some(matchesCandidate)) {
      return { status: 409, error: "Ứng viên đã thuộc đội này." };
    }

    // Enforce single-team exclusivity across teams
    const existingOther = db.teams.find(
      (other) =>
        other.id !== team.id &&
        other.competitionId === team.competitionId &&
        other.members.some(
          (member) =>
            matchesCandidate(member) ||
            (candidateAuthUserId &&
              db.candidateAuthUserIds[member.id] === candidateAuthUserId)
        )
    );
    if (existingOther) {
      return {
        status: 409,
        error: `${cand.name} hiện đã tham gia đội ${existingOther.name}.`,
      };
    }
    const existingTeamByAuthUser = candidateAuthUserId
      ? db.teams.find(
          (other) =>
            other.competitionId === team.competitionId &&
            other.members.some(
              (member) =>
                db.candidateAuthUserIds[member.id] === candidateAuthUserId
            )
        )
      : undefined;
    if (existingTeamByAuthUser) {
      return {
        status: 409,
        error: `Ứng viên này đã tham gia đội ${existingTeamByAuthUser.name} trong cùng cuộc thi.`,
      };
    }
    const activeSessionByAuthUser = candidateAuthUserId
      ? db.ipRecords.find(
          (record) =>
            !record.revoked &&
            record.authUserId === candidateAuthUserId &&
            Boolean(record.activeTeamByCompetition[team.competitionId])
        )
      : undefined;
    if (activeSessionByAuthUser) {
      const activeTeam =
        activeSessionByAuthUser.activeTeamByCompetition[team.competitionId];
      return {
        status: 409,
        error: `Ứng viên này đã tham gia đội ${activeTeam?.teamName ?? "khác"} trong cùng cuộc thi.`,
      };
    }

    team.members.push({
      id: cand.id,
      name: cand.name,
      initials: cand.initials,
      universityId: cand.universityId,
      university: cand.university,
      rolePillar: cand.rolePillar,
      roleTitle: cand.roleTitle,
      skills: cand.skills,
      tribe: cand.tribe,
    });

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
