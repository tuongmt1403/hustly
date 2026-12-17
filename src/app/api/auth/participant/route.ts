import { NextRequest, NextResponse } from "next/server";
import {
  isValidEmailSyntax,
  normalizeCanonicalEmail,
  resolveCanonicalTeamId,
} from "@/lib/anti-clone";
import {
  attachParticipantCookie,
  checkRateLimit,
  clearParticipantCookie,
  extractServerIp,
  getParticipantSession,
  ParticipantSession,
} from "@/lib/server-auth";
import { withDbRead } from "@/lib/server-db";
import { Team } from "@/lib/types";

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

  // If the participant has IP session records for this team+competition and ALL
  // of them were revoked by BTC, invalidate the cookie immediately.
  const isRevoked = await withDbRead((db) => {
    const canonical = normalizeCanonicalEmail(session.email);
    const matching = db.ipRecords.filter(
      (r) =>
        (r.canonicalEmail === canonical ||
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

  return NextResponse.json({ participant: session });
}

export async function POST(req: NextRequest) {
  const ip = extractServerIp(req);
  const rate = checkRateLimit(`participant-auth:${ip}`, 15, 60_000);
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

    const matchingRecords = db.ipRecords.filter(
      (r) =>
        r.canonicalEmail === canonical ||
        normalizeCanonicalEmail(r.rawEmail) === canonical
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
          email: rec.rawEmail,
          fullName: rec.fullName,
          teamId: teamInfo.teamId,
          teamName: teamInfo.teamName,
          competitionId: compId,
        });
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

  const res = NextResponse.json({ participant: outcome.participant });
  attachParticipantCookie(res, outcome.participant);
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ participant: null });
  clearParticipantCookie(res);
  return res;
}
