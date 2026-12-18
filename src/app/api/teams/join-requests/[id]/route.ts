import { NextRequest, NextResponse } from "next/server";
import { normalizeCanonicalEmail } from "@/lib/anti-clone";
import { getParticipantSession, isVerifiedOrganizerRequest } from "@/lib/server-auth";
import { withDbWrite } from "@/lib/server-db";
import { makeInitials } from "@/lib/smart-matching";
import { JoinRequest } from "@/lib/types";
import { verifyParticipantSessionIdentity } from "@/lib/participant-identity";
import { isParticipantTeamLeader } from "@/lib/team-authorization";

function sanitizeJoinRequests(
  requests: JoinRequest[],
  isOrg: boolean,
  participantTeamId: string | null
): JoinRequest[] {
  return requests.map((jr) => {
    const safeRequest = { ...jr };
    delete safeRequest.applicantAuthUserId;
    if (isOrg || (participantTeamId && participantTeamId === jr.teamId)) {
      return safeRequest;
    }
    return {
      id: jr.id,
      teamId: jr.teamId,
      teamName: jr.teamName,
      competitionId: jr.competitionId,
      applicantName: jr.applicantName,
      universityId: jr.universityId,
      university: jr.university,
      rolePillar: jr.rolePillar,
      roleTitle: jr.roleTitle,
      skills: jr.skills,
      tribe: jr.tribe,
      noteVi: jr.noteVi,
      status: jr.status,
      createdAt: jr.createdAt,
    };
  });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const isOrg = await isVerifiedOrganizerRequest(req);
  const participant = getParticipantSession(req);
  if (!isOrg && !participant) {
    return NextResponse.json(
      {
        error:
          "Vui lòng đăng nhập phiên đội (trưởng nhóm hoặc Ban tổ chức) để duyệt yêu cầu tham gia.",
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

  const { id } = await context.params;
  let body: { action?: "accept" | "reject" };
  try {
    body = (await req.json()) as { action?: "accept" | "reject" };
  } catch {
    return NextResponse.json({ error: "Dữ liệu không hợp lệ." }, { status: 400 });
  }

  const action = body.action;
  if (action !== "accept" && action !== "reject") {
    return NextResponse.json(
      { error: "Thao tác duyệt không hợp lệ (chỉ chấp nhận accept hoặc reject)." },
      { status: 400 }
    );
  }

  const outcome = await withDbWrite((db) => {
    const jr = db.joinRequests.find((r) => r.id === id);
    if (!jr) {
      return { status: 404 as const, error: "Không tìm thấy yêu cầu tham gia." };
    }

    if (
      !isOrg &&
      participant &&
      !isParticipantTeamLeader(db, participant, jr.teamId)
    ) {
      return {
        status: 403 as const,
        error: "Chỉ trưởng nhóm mới có thể duyệt yêu cầu tham gia.",
      };
    }

    if (!isOrg && participant && participant.teamId !== jr.teamId) {
      return {
        status: 403 as const,
        error: `Phiên hiện tại thuộc đội ${participant.teamName}. Vui lòng đăng nhập phiên của đội ${jr.teamName} để duyệt yêu cầu này.`,
      };
    }

    if (!isOrg && participant) {
      const callerCanonical = normalizeCanonicalEmail(participant.email);
      const matchingSessions = db.ipRecords.filter(
        (r) =>
          (r.canonicalEmail === callerCanonical ||
            normalizeCanonicalEmail(r.rawEmail) === callerCanonical) &&
          r.activeTeamByCompetition[participant.competitionId]?.teamId ===
            participant.teamId
      );
      if (
        matchingSessions.length > 0 &&
        matchingSessions.every((r) => Boolean(r.revoked))
      ) {
        return {
          status: 403 as const,
          error:
            "Phiên đăng ký của đội đã bị Ban tổ chức thu hồi — không thể duyệt thành viên.",
        };
      }
    }

    if (jr.status !== "pending") {
      return {
        status: 409 as const,
        error: "Yêu cầu tham gia này đã được xử lý trước đó.",
      };
    }

    if (action === "reject") {
      jr.status = "rejected";
      return {
        status: 200 as const,
        teams: db.teams,
        joinRequests: sanitizeJoinRequests(
          db.joinRequests,
          isOrg,
          participant?.teamId ?? null
        ),
      };
    }

    const team = db.teams.find((t) => t.id === jr.teamId);
    if (!team) {
      return { status: 404 as const, error: "Không tìm thấy đội thi." };
    }
    if (team.members.length >= team.maxSize) {
      return {
        status: 409 as const,
        error: "Đội đã đủ số lượng thành viên tối đa.",
      };
    }

    if (jr.applicantAuthUserId) {
      const activeSession = db.ipRecords.find(
        (record) =>
          !record.revoked &&
          record.authUserId === jr.applicantAuthUserId &&
          record.activeTeamByCompetition[team.competitionId]?.teamId !==
            undefined &&
          record.activeTeamByCompetition[team.competitionId]?.teamId !==
            team.id
      );
      if (activeSession) {
        const otherTeam =
          activeSession.activeTeamByCompetition[team.competitionId]?.teamName ??
          "đội khác";
        return {
          status: 409 as const,
          error: `Ứng viên đã tham gia đội ${otherTeam} trong cùng cuộc thi.`,
        };
      }

      const acceptedRequest = db.joinRequests.find(
        (request) =>
          request.id !== jr.id &&
          request.applicantAuthUserId === jr.applicantAuthUserId &&
          request.competitionId === team.competitionId &&
          request.status === "accepted" &&
          request.teamId !== team.id
      );
      if (acceptedRequest) {
        return {
          status: 409 as const,
          error: `Ứng viên đã được nhận vào đội ${acceptedRequest.teamName} trong cùng cuộc thi.`,
        };
      }
    }

    const normalizedApplicantName = jr.applicantName.trim().toLowerCase();
    const matchingCandidates = db.candidates.filter(
      (candidate) =>
        candidate.name.trim().toLowerCase() === normalizedApplicantName &&
        candidate.universityId === jr.universityId
    );
    const matchingCandidate = jr.applicantAuthUserId
      ? db.candidates.find(
          (candidate) =>
            db.candidateAuthUserIds[candidate.id] ===
            jr.applicantAuthUserId
        ) ??
        (matchingCandidates.length === 1 ? matchingCandidates[0] : undefined)
      : matchingCandidates[0];
    const memberId = matchingCandidate ? matchingCandidate.id : `M-${jr.id}`;

    if (
      team.members.some(
        (m) =>
          m.id === memberId ||
          (m.name.trim().toLowerCase() === normalizedApplicantName &&
            m.universityId === jr.universityId)
      )
    ) {
      return {
        status: 409 as const,
        error: `${jr.applicantName} đã là thành viên của đội ${team.name}.`,
      };
    }

    // Enforce single-team exclusivity across teams and active competition registrations
    const otherTeamByRoster = db.teams.find(
      (other) =>
        other.id !== team.id &&
        other.competitionId === team.competitionId &&
        other.members.some(
          (m) =>
            m.id === memberId ||
            (m.name.trim().toLowerCase() === normalizedApplicantName &&
              m.universityId === jr.universityId)
        )
    );
    if (otherTeamByRoster) {
      return {
        status: 409 as const,
        error: `${jr.applicantName} hiện đã tham gia đội ${otherTeamByRoster.name}.`,
      };
    }

    if (jr.applicantEmail) {
      const applicantCanonical = normalizeCanonicalEmail(jr.applicantEmail);
      const otherActiveSession = db.ipRecords.find((r) => {
        if (r.revoked) return false;
        if (
          jr.applicantAuthUserId &&
          r.authUserId === jr.applicantAuthUserId
        ) {
          const teamInComp = r.activeTeamByCompetition[team.competitionId];
          return Boolean(teamInComp && teamInComp.teamId !== team.id);
        }
        const emailMatch =
          r.canonicalEmail === applicantCanonical ||
          normalizeCanonicalEmail(r.rawEmail) === applicantCanonical;
        if (!emailMatch) return false;
        const teamInComp = r.activeTeamByCompetition[team.competitionId];
        return Boolean(teamInComp && teamInComp.teamId !== team.id);
      });
      if (otherActiveSession) {
        const otherTeamName =
          otherActiveSession.activeTeamByCompetition[team.competitionId]
            ?.teamName ?? "đội khác";
        return {
          status: 409 as const,
          error: `Email ứng viên đã đăng ký ở đội ${otherTeamName} trong cùng cuộc thi.`,
        };
      }
    }

    team.members.push({
      id: memberId,
      name: jr.applicantName,
      initials: makeInitials(jr.applicantName),
      universityId: jr.universityId,
      university: jr.university,
      rolePillar: jr.rolePillar,
      roleTitle: jr.roleTitle,
      skills: jr.skills,
      tribe: jr.tribe,
    });
    jr.status = "accepted";

    return {
      status: 200 as const,
      teams: db.teams,
      joinRequests: sanitizeJoinRequests(
        db.joinRequests,
        isOrg,
        participant?.teamId ?? null
      ),
    };
  });

  if (outcome.status !== 200) {
    return NextResponse.json(
      { error: outcome.error },
      { status: outcome.status }
    );
  }

  return NextResponse.json({
    teams: outcome.teams,
    joinRequests: outcome.joinRequests,
  });
}
