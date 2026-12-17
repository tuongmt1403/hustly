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
          "Vui lòng đăng nhập phiên trưởng nhóm (hoặc BTC) trước khi mời thành viên vào đội.",
      },
      { status: 401 }
    );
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
        error: `Phiên hiện tại thuộc đội ${participant.teamName}. Vui lòng đăng nhập đúng trưởng nhóm của đội này để mời thành viên.`,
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
            "Phiên đăng ký của đội đã bị BTC thu hồi — không thể mời thành viên.",
        };
      }
    }

    const team = db.teams.find((t) => t.id === teamId);
    const cand = db.candidates.find((c) => c.id === candidateId);
    if (!team || !cand) {
      return { status: 404, error: "Không tìm thấy đội hoặc ứng viên." };
    }
    if (team.members.length >= team.maxSize) {
      return { status: 409, error: "Đội đã đủ số lượng thành viên tối đa." };
    }
    if (team.members.some((m) => m.id === cand.id)) {
      return { status: 409, error: "Ứng viên đã thuộc đội này." };
    }

    // Enforce single-team exclusivity across teams
    const existingOther = db.teams.find(
      (other) =>
        other.id !== team.id && other.members.some((m) => m.id === cand.id)
    );
    if (existingOther) {
      return {
        status: 409,
        error: `${cand.name} hiện đã tham gia đội ${existingOther.name}.`,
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
