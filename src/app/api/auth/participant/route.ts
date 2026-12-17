import { NextRequest, NextResponse } from "next/server";
import {
  isValidEmailSyntax,
  normalizeCanonicalEmail,
  resolveCanonicalTeamId,
} from "@/lib/anti-clone";
import {
  attachParticipantCookie,
  clearParticipantCookie,
  extractServerIp,
  getParticipantSession,
  ParticipantSession,
  toPublicParticipantSession,
} from "@/lib/server-auth";
import { checkRequestRateLimit } from "@/lib/shared-rate-limit";
import { withDbRead } from "@/lib/server-db";
import { Team } from "@/lib/types";
import { resolveParticipantIdentity } from "@/lib/participant-identity";

/**
 * Seeded team leaders mapped cleanly to their official emails so leaders of
 * seeded teams (including teams outside hosted IP records like NovaCase) can
 * authenticate and manage their rosters via signed HttpOnly sessions.
 */
const SEEDED_LEADER_EMAILS: Record<string, string> = {
  "M-01": "minhan.dev@gmail.com",
  "M-03": "hoangminh.neu@gmail.com",
};

export async function GET(req: NextRequest) {
  const session = getParticipantSession(req);
  if (!session) {
    return NextResponse.json({ participant: null });
  }

  const identityResult = await resolveParticipantIdentity();
  if (identityResult.required && !identityResult.identity) {
    if (identityResult.status === 503) {
      return NextResponse.json(
        { error: identityResult.error },
        { status: identityResult.status }
      );
    }
    const res = NextResponse.json({ participant: null });
    clearParticipantCookie(res);
    return res;
  }
  if (
    identityResult.identity &&
    session.userId !== identityResult.identity.userId
  ) {
    const res = NextResponse.json({ participant: null });
    clearParticipantCookie(res);
    return res;
  }

  // If the participant has IP session records for this team+competition and ALL
  // of them were revoked by BTC, invalidate the cookie immediately.
  const isRevoked = await withDbRead((db) => {
    const canonical = normalizeCanonicalEmail(session.email);
    const matching = db.ipRecords.filter(
      (r) =>
        (session.userId
          ? r.authUserId === session.userId ||
            (!r.authUserId &&
              (r.canonicalEmail === canonical ||
                normalizeCanonicalEmail(r.rawEmail) === canonical))
          : r.canonicalEmail === canonical ||
            normalizeCanonicalEmail(r.rawEmail) === canonical) &&
        r.activeTeamByCompetition[session.competitionId]?.teamId ===
          session.teamId
    );
    return matching.length > 0 && matching.every((r) => Boolean(r.revoked));
  });

  if (isRevoked) {
    const res = NextResponse.json({ participant: null });
    clearParticipantCookie(res);
    return res;
  }

  const hasTeamAccess = await withDbRead((db) => {
    const team = db.teams.find((candidate) => candidate.id === session.teamId);
    if (!team || team.competitionId !== session.competitionId) return false;

    const currentUserId = identityResult.identity?.userId ?? session.userId;
    const sessionEmail = normalizeCanonicalEmail(session.email);
    const activeRegistration = db.ipRecords.some((record) => {
      if (record.revoked) return false;
      const identityMatches = currentUserId
        ? record.authUserId === currentUserId ||
          (!record.authUserId &&
            (record.canonicalEmail === sessionEmail ||
              normalizeCanonicalEmail(record.rawEmail) === sessionEmail))
        : record.canonicalEmail === sessionEmail ||
          normalizeCanonicalEmail(record.rawEmail) === sessionEmail;
      return (
        identityMatches &&
        record.activeTeamByCompetition[session.competitionId]?.teamId ===
          session.teamId
      );
    });

    const acceptedRequest = db.joinRequests.some((request) => {
      if (
        request.status !== "accepted" ||
        request.teamId !== session.teamId ||
        request.competitionId !== session.competitionId
      ) {
        return false;
      }
      return currentUserId
        ? request.applicantAuthUserId === currentUserId ||
          (!request.applicantAuthUserId &&
            normalizeCanonicalEmail(request.applicantEmail ?? "") ===
              sessionEmail)
        : normalizeCanonicalEmail(request.applicantEmail ?? "") ===
            sessionEmail;
    });

    const invitedCandidate =
      currentUserId &&
      team.members.some(
        (member) =>
          db.candidateAuthUserIds[member.id] === currentUserId
      );
    const seededLeader = team.members.some(
      (member) =>
        member.isLeader &&
        normalizeCanonicalEmail(
          SEEDED_LEADER_EMAILS[member.id] ?? ""
        ) === sessionEmail
    );

    return (
      activeRegistration ||
      acceptedRequest ||
      Boolean(invitedCandidate) ||
      seededLeader
    );
  });
  if (!hasTeamAccess) {
    const res = NextResponse.json({ participant: null });
    clearParticipantCookie(res);
    return res;
  }

  return NextResponse.json({
    participant: toPublicParticipantSession(session),
  });
}

export async function POST(req: NextRequest) {
  const ip = extractServerIp(req);
  const rate = await checkRequestRateLimit("participant-auth", ip, 15, 60_000);
  if (!rate.available) {
    return NextResponse.json(
      { error: "Đăng nhập phiên đội hiện chưa sẵn sàng. Vui lòng thử lại sau." },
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

  let body: { email?: string; teamId?: string; competitionId?: string };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Dữ liệu không hợp lệ." }, { status: 400 });
  }

  const rawEmail = (body.email ?? "").trim();
  if (!rawEmail || !isValidEmailSyntax(rawEmail)) {
    return NextResponse.json(
      { error: "Vui lòng nhập email hợp lệ để đăng nhập phiên đội." },
      { status: 400 }
    );
  }

  const identityResult = await resolveParticipantIdentity(rawEmail);
  if (identityResult.required && !identityResult.identity) {
    return NextResponse.json(
      { error: identityResult.error },
      { status: identityResult.status }
    );
  }
  const authUserId = identityResult.identity?.userId;

  const requestedTeamId = (body.teamId ?? "").trim();
  const requestedCompetitionId = (body.competitionId ?? "").trim();
  const canonical = normalizeCanonicalEmail(rawEmail);

  const outcome = await withDbRead((db) => {
    const knownTeams: Pick<Team, "id" | "name">[] = [
      ...db.teams,
      ...db.ipRecords.flatMap((r) =>
        Object.values(r.activeTeamByCompetition).map((t) => ({
          id: t.teamId,
          name: t.teamName,
        }))
      ),
    ];

    const normalizedRequestedTeamId = requestedTeamId
      ? resolveCanonicalTeamId(requestedTeamId, knownTeams)
      : "";

    const emailMatches = (r: (typeof db.ipRecords)[number]) =>
      r.canonicalEmail === canonical ||
      normalizeCanonicalEmail(r.rawEmail) === canonical;
    const matchingRecords = db.ipRecords.filter((r) =>
      authUserId
        ? r.authUserId === authUserId || (!r.authUserId && emailMatches(r))
        : emailMatches(r)
    );
    const activeRecords = matchingRecords.filter((r) => !r.revoked);
    const revokedRecords = matchingRecords.filter((r) => Boolean(r.revoked));

    const candidates: ParticipantSession[] = [];
    const seenKeys = new Set<string>();

    const pushCandidate = (candidate: ParticipantSession) => {
      const key = `${candidate.competitionId}::${candidate.teamId}`;
      if (seenKeys.has(key)) return;
      seenKeys.add(key);
      candidates.push(candidate);
    };

    // 1. Active non-revoked IP session records (most recent first)
    for (const rec of activeRecords) {
      for (const [compId, teamInfo] of Object.entries(
        rec.activeTeamByCompetition
      )) {
        pushCandidate({
          userId: rec.authUserId ?? authUserId,
          email: rec.rawEmail,
          fullName: rec.fullName,
          teamId: teamInfo.teamId,
          teamName: teamInfo.teamName,
          competitionId: compId,
        });
      }
    }

    // Accepted join requests grant team access just like a direct registration.
    for (const request of db.joinRequests) {
      if (request.status !== "accepted") continue;
      const requestMatches = authUserId
        ? request.applicantAuthUserId === authUserId ||
          (!request.applicantAuthUserId &&
            normalizeCanonicalEmail(request.applicantEmail ?? "") === canonical)
        : normalizeCanonicalEmail(request.applicantEmail ?? "") === canonical;
      if (!requestMatches) continue;

      const team = db.teams.find((candidate) => candidate.id === request.teamId);
      if (!team) continue;
      const requestRevoked = matchingRecords.some(
        (record) =>
          Boolean(record.revoked) &&
          record.activeTeamByCompetition[team.competitionId]?.teamId ===
            team.id
      );
      if (requestRevoked) continue;

      pushCandidate({
        userId: request.applicantAuthUserId ?? authUserId,
        email: request.applicantEmail ?? rawEmail,
        fullName: request.applicantName,
        teamId: team.id,
        teamName: team.name,
        competitionId: team.competitionId,
      });
    }

    if (authUserId && identityResult.identity) {
      for (const team of db.teams) {
        const teamRevoked = matchingRecords.some(
          (record) =>
            Boolean(record.revoked) &&
            record.activeTeamByCompetition[team.competitionId]?.teamId ===
              team.id
        );
        if (teamRevoked) continue;

        for (const member of team.members) {
          if (db.candidateAuthUserIds[member.id] !== authUserId) continue;
          pushCandidate({
            userId: authUserId,
            email: identityResult.identity.email,
            fullName: member.name,
            teamId: team.id,
            teamName: team.name,
            competitionId: team.competitionId,
          });
        }
      }
    }

    // 2. Seeded team leaders in db.teams (e.g. M-01 OrbitZero, M-03 NovaCase)
    for (const team of db.teams) {
      const leader = team.members.find((m) => m.isLeader);
      if (!leader) continue;
      const leaderEmail = SEEDED_LEADER_EMAILS[leader.id];
      if (!leaderEmail) continue;
      if (normalizeCanonicalEmail(leaderEmail) !== canonical) continue;

      // Do not allow sign-in if the leader's IP sessions for this team were all revoked
      const teamIpRecords = matchingRecords.filter(
        (r) => r.activeTeamByCompetition[team.competitionId]?.teamId === team.id
      );
      if (
        teamIpRecords.length > 0 &&
        teamIpRecords.every((r) => Boolean(r.revoked))
      ) {
        continue;
      }

      pushCandidate({
        userId: authUserId,
        email: leaderEmail,
        fullName: leader.name,
        teamId: team.id,
        teamName: team.name,
        competitionId: team.competitionId,
      });
    }

    if (candidates.length === 0) {
      if (revokedRecords.length > 0) {
        return {
          status: 403 as const,
          error:
            "Phiên đăng ký của email này đã bị BTC thu hồi do vi phạm chống clone.",
        };
      }
      return {
        status: 401 as const,
        error:
          "Không tìm thấy phiên đăng ký đội hoạt động cho email này. Hãy đăng ký đội tại trang Cuộc thi trước.",
      };
    }

    let chosen: ParticipantSession | undefined;

    if (requestedTeamId) {
      const teamMatched = candidates.filter(
        (c) =>
          c.teamId === requestedTeamId ||
          c.teamId === normalizedRequestedTeamId
      );
      if (teamMatched.length === 0) {
        return {
          status: 403 as const,
          error:
            "Email này không thuộc đội đã chọn. Vui lòng chọn đúng đội hoặc đăng nhập bằng email trưởng nhóm tương ứng.",
        };
      }
      chosen =
        (requestedCompetitionId
          ? teamMatched.find((c) => c.competitionId === requestedCompetitionId)
          : undefined) ?? teamMatched[0];
    } else if (requestedCompetitionId) {
      chosen =
        candidates.find((c) => c.competitionId === requestedCompetitionId) ??
        candidates[0];
    } else {
      chosen = candidates[0];
    }

    return { status: 200 as const, participant: chosen };
  });

  if (outcome.status !== 200) {
    return NextResponse.json(
      { error: outcome.error },
      { status: outcome.status }
    );
  }

  const res = NextResponse.json({
    participant: toPublicParticipantSession(outcome.participant),
  });
  attachParticipantCookie(res, outcome.participant);
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ participant: null });
  clearParticipantCookie(res);
  return res;
}
