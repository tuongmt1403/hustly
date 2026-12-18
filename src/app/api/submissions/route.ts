import { NextRequest, NextResponse } from "next/server";
import {
  isValidHttpUrl,
  normalizeCanonicalEmail,
  normalizeUniversityId,
  resolveCanonicalTeamId,
} from "@/lib/anti-clone";
import { assignJudgesForSubmission } from "@/lib/judge-balancer";
import {
  extractServerIp,
  getParticipantSession,
  isVerifiedOrganizerRequest,
} from "@/lib/server-auth";
import { checkRequestRateLimit } from "@/lib/shared-rate-limit";
import { withDbWrite } from "@/lib/server-db";
import {
  PublicJudgeSummary,
  Team,
  TrackId,
  TrackSubmission,
} from "@/lib/types";
import { getPublishedCompetitionById } from "@/lib/published-competitions";
import { verifyParticipantSessionIdentity } from "@/lib/participant-identity";
import { isCompetitionDeadlinePassed } from "@/lib/competition-deadline";

export async function POST(req: NextRequest) {
  const realIp = extractServerIp(req);
  const rate = await checkRequestRateLimit("submission", realIp, 20, 60_000);
  if (!rate.available) {
    return NextResponse.json(
      { error: "Nộp bài hiện chưa sẵn sàng. Vui lòng thử lại sau." },
      { status: 503 }
    );
  }
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `Bạn thao tác quá nhanh. Vui lòng thử lại sau ${rate.retryAfterSec} giây.`,
      },
      { status: 429 }
    );
  }

  let body: {
    competitionId?: string;
    teamName?: string;
    university?: string;
    trackId?: TrackId;
    projectTitle?: string;
    tagline?: string;
    pitchDeckUrl?: string;
    demoUrl?: string;
  };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Dữ liệu không hợp lệ." }, { status: 400 });
  }

  const comp = body.competitionId
    ? await getPublishedCompetitionById(body.competitionId)
    : null;
  if (!comp || comp.hostMode !== "hosted") {
    return NextResponse.json(
      { error: "Chỉ sự kiện hustly buddy mới hỗ trợ nộp bài theo Track." },
      { status: 400 }
    );
  }
  if (comp.status === "upcoming") {
    return NextResponse.json(
      { error: `Cổng nộp bài của ${comp.title} chưa mở (${comp.timeline}).` },
      { status: 400 }
    );
  }
  if (comp.status === "ended") {
    return NextResponse.json(
      { error: "Cuộc thi này đã kết thúc — cổng đăng ký và nộp bài đã đóng." },
      { status: 400 }
    );
  }
  if (isCompetitionDeadlinePassed(comp)) {
    return NextResponse.json(
      { error: "Đã hết hạn nộp bài cho cuộc thi này." },
      { status: 409 }
    );
  }

  const validTracks = (comp.tracks ?? []).map((t) => t.id);
  const trackId = body.trackId;
  if (!trackId || !validTracks.includes(trackId)) {
    return NextResponse.json(
      { error: "Track không thuộc danh sách Track của cuộc thi này." },
      { status: 400 }
    );
  }

  const teamName = (body.teamName ?? "").trim();
  const university = (body.university ?? "").trim();
  const projectTitle = (body.projectTitle ?? "").trim();
  const tagline = (
    body.tagline ?? "Bài dự thi nộp theo Track trên hustly.space."
  ).trim();
  const pitchDeckUrl = (body.pitchDeckUrl ?? "").trim();
  const demoUrl = (body.demoUrl ?? "").trim();

  if (!teamName || !university || !projectTitle) {
    return NextResponse.json(
      { error: "Vui lòng điền đầy đủ tên đội, trường và tên dự án." },
      { status: 400 }
    );
  }
  if (!isValidHttpUrl(pitchDeckUrl) || !isValidHttpUrl(demoUrl)) {
    return NextResponse.json(
      { error: "Link Pitch Deck và Link Demo phải bắt đầu bằng https:// hoặc http://." },
      { status: 400 }
    );
  }

  const isOrg = await isVerifiedOrganizerRequest(req);
  const participant = getParticipantSession(req);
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

  const outcome = await withDbWrite((db) => {
    const knownTeams: Pick<Team, "id" | "name">[] = [
      ...db.teams,
      ...db.ipRecords.flatMap((r) => {
        const entry = r.activeTeamByCompetition[comp.id];
        return entry ? [{ id: entry.teamId, name: entry.teamName }] : [];
      }),
      ...db.submissions
        .filter((s) => s.competitionId === comp.id)
        .map((s) => ({ id: s.teamId, name: s.teamName })),
    ];
    const canonicalTeamId = resolveCanonicalTeamId(teamName, knownTeams);

    // 1. Enforce Registration-to-Submission integrity: team must have >=1 active IpSessionRecord
    const teamSessions = db.ipRecords.filter(
      (r) => r.activeTeamByCompetition[comp.id]?.teamId === canonicalTeamId
    );
    if (teamSessions.length === 0) {
      return {
        status: 403,
        error:
          "Đội chưa hoàn tất Đăng ký đội cho cuộc thi này — vui lòng đăng ký đội trước khi nộp bài.",
      };
    }
    if (teamSessions.every((r) => Boolean(r.revoked))) {
      return {
        status: 403,
        error:
          "Đội đã bị Ban tổ chức thu hồi phiên do vi phạm quy định chống tài khoản ảo — không thể nộp bài.",
      };
    }

    // 2. Verify caller holds organizer session OR participant session matching comp.id & canonicalTeamId
    if (!isOrg) {
      if (!participant) {
        return {
          status: 401,
          error:
            "Vui lòng đăng ký đội hoặc đăng nhập phiên đội của bạn trước khi nộp bài.",
        };
      }
      if (
        participant.competitionId !== comp.id ||
        participant.teamId !== canonicalTeamId
      ) {
        return {
          status: 403,
          error: `Phiên hiện tại thuộc đội ${participant.teamName}. Vui lòng đăng nhập đúng phiên đội ${teamName} tại ${comp.title} để nộp bài.`,
        };
      }
      const team = db.teams.find((candidate) => candidate.id === canonicalTeamId);
      const callerEmail = normalizeCanonicalEmail(participant.email);
      const callerIsRegisteredMember = teamSessions.some((record) => {
        if (record.revoked) return false;
        const identityMatches = participant.userId
          ? record.authUserId === participant.userId ||
            (!record.authUserId &&
              (record.canonicalEmail === callerEmail ||
                normalizeCanonicalEmail(record.rawEmail) === callerEmail))
          : record.canonicalEmail === callerEmail ||
            normalizeCanonicalEmail(record.rawEmail) === callerEmail;
        return (
          identityMatches &&
          Boolean(
            team?.members.some((member) => member.id === `M-${record.id}`)
          )
        );
      });
      const callerIsAcceptedMember = db.joinRequests.some((request) => {
        if (
          request.status !== "accepted" ||
          request.teamId !== canonicalTeamId ||
          request.competitionId !== comp.id
        ) {
          return false;
        }
        return participant.userId
          ? request.applicantAuthUserId === participant.userId ||
            (!request.applicantAuthUserId &&
              normalizeCanonicalEmail(request.applicantEmail ?? "") ===
                callerEmail)
          : normalizeCanonicalEmail(request.applicantEmail ?? "") ===
              callerEmail;
      });
      const callerIsInvitedMember =
        Boolean(participant.userId) &&
        Boolean(
          team?.members.some(
            (member) =>
              db.candidateAuthUserIds[member.id] === participant.userId
          )
        );
      if (
        !callerIsRegisteredMember &&
        !callerIsAcceptedMember &&
        !callerIsInvitedMember
      ) {
        return {
          status: 403,
          error:
            "Tài khoản này không còn là thành viên hợp lệ của đội. Vui lòng đăng nhập lại hoặc liên hệ trưởng nhóm.",
        };
      }

      const callerCanonical = normalizeCanonicalEmail(participant.email);
      const callerSessions = teamSessions.filter(
        (r) =>
          (participant.userId
            ? r.authUserId === participant.userId ||
              (!r.authUserId &&
                (r.canonicalEmail === callerCanonical ||
                  normalizeCanonicalEmail(r.rawEmail) === callerCanonical))
            : r.canonicalEmail === callerCanonical ||
              normalizeCanonicalEmail(r.rawEmail) === callerCanonical)
      );
      if (
        callerSessions.length > 0 &&
        callerSessions.every((r) => Boolean(r.revoked))
      ) {
        return {
          status: 403,
          error:
            "Đội đã bị Ban tổ chức thu hồi phiên do vi phạm quy định chống tài khoản ảo — không thể nộp bài.",
        };
      }
    }

    // 3. Block duplicate submission by the same canonical team in the same competition
    const duplicate = db.submissions.find(
      (s) => s.competitionId === comp.id && s.teamId === canonicalTeamId
    );
    if (duplicate) {
      return {
        status: 409,
        error: `Đội ${teamName} đã nộp bài (${duplicate.id}) cho ${comp.title}.`,
      };
    }

    // 4. Collect ALL member universities from canonical team & active registrations to enforce full-team COI
    const matchedTeam = db.teams.find((t) => t.id === canonicalTeamId);
    const primaryUniId = normalizeUniversityId(university);
    const memberUniSet = new Set<string>([primaryUniId]);
    if (matchedTeam) {
      for (const m of matchedTeam.members) {
        memberUniSet.add(m.universityId || normalizeUniversityId(m.university));
      }
    }
    for (const ses of teamSessions) {
      if (!ses.revoked && ses.universityId) {
        memberUniSet.add(ses.universityId);
      }
    }
    const memberUniversityIds = Array.from(memberUniSet);

    const competitionSubmissions = db.submissions.filter(
      (s) => s.competitionId === comp.id
    );

    const assignment = assignJudgesForSubmission(
      {
        teamId: canonicalTeamId,
        university,
        memberUniversityIds,
        trackId,
      },
      db.judges,
      competitionSubmissions,
      2
    );

    const created: TrackSubmission = {
      id: `SUB-${db.nextSubmissionSeq++}`,
      competitionId: comp.id,
      teamId: canonicalTeamId,
      teamName,
      universityId: primaryUniId,
      university,
      memberUniversityIds,
      trackId,
      projectTitle,
      tagline,
      pitchDeckUrl,
      demoUrl,
      submittedAt: new Date().toISOString(),
      assignedJudgeIds: assignment.assignedJudgeIds,
      coiAvoidedNames: assignment.coiAvoidedNames,
      assignmentNoteVi: assignment.assignmentNoteVi,
      isManualLocked: false,
    };

    db.submissions.unshift(created);

    const assignedJudges: PublicJudgeSummary[] = created.assignedJudgeIds
      .map((id) => db.judges.find((j) => j.id === id))
      .filter((j): j is NonNullable<typeof j> => Boolean(j))
      .map((j) => ({
        id: j.id,
        name: j.name,
        organization: j.organization,
        affiliationUniversity: j.affiliationUniversity,
      }));

    return { status: 200, submission: created, assignedJudges };
  });

  if (outcome.status !== 200) {
    return NextResponse.json(
      { error: outcome.error },
      { status: outcome.status }
    );
  }

  return NextResponse.json({
    submission: outcome.submission,
    assignedJudges: outcome.assignedJudges,
  });
}
