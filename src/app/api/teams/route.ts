import { NextRequest, NextResponse } from "next/server";
import {
  isDisposableEmail,
  isValidEmailSyntax,
  normalizeCanonicalEmail,
  normalizeTeamKey,
  normalizeUniversityId,
  resolveCanonicalTeamId,
} from "@/lib/anti-clone";
import { INITIAL_COMPETITIONS } from "@/lib/mock-data";
import { getPublishedCompetitionById } from "@/lib/published-competitions";
import {
  attachDeviceCookie,
  attachParticipantCookie,
  clearParticipantCookie,
  describeUserAgent,
  extractServerIp,
  getParticipantSession,
  isVerifiedOrganizerRequest,
  ParticipantSession,
  resolveServerDeviceCookie,
  toPublicParticipantSession,
} from "@/lib/server-auth";
import { checkRequestRateLimit } from "@/lib/shared-rate-limit";
import { withDbRead, withDbWrite } from "@/lib/server-db";
import {
  resolveParticipantIdentity,
  verifyParticipantSessionIdentity,
} from "@/lib/participant-identity";
import {
  defaultTribeForPillar,
  makeInitials,
  ROLE_PILLAR_META,
} from "@/lib/smart-matching";
import {
  CompetitionChatMessage,
  CompetitionType,
  JoinRequest,
  RolePillar,
  Team,
  TribeId,
} from "@/lib/types";

const VALID_COMP_TYPES: CompetitionType[] = [
  "hackathon",
  "case",
  "pitch",
  "research",
];
const VALID_PILLARS: RolePillar[] = ["tech", "design", "business", "product"];
const VALID_TRIBES: TribeId[] = ["ocea", "ferno", "jade", "aura"];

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

function normalizeSkills(
  rawSkills: string[] | string | undefined,
  fallback: string
): string[] {
  const list = Array.isArray(rawSkills)
    ? rawSkills
    : typeof rawSkills === "string"
      ? rawSkills.split(",")
      : [];
  const cleaned = list
    .map((s) => (typeof s === "string" ? s.trim() : ""))
    .filter((s) => s.length > 0)
    .slice(0, 6);
  return cleaned.length > 0 ? cleaned : [fallback];
}

function computeCompetitionCounts(
  chatMessages: CompetitionChatMessage[],
  teams: Team[]
): {
  chatCounts: Record<string, number>;
  recruitingTeamCounts: Record<string, number>;
} {
  const chatCounts: Record<string, number> = {};
  const recruitingTeamCounts: Record<string, number> = {};
  const endedCompIds = new Set<string>();
  for (const comp of INITIAL_COMPETITIONS) {
    chatCounts[comp.id] = 0;
    recruitingTeamCounts[comp.id] = 0;
    if (comp.status === "ended") {
      endedCompIds.add(comp.id);
    }
  }
  for (const msg of chatMessages) {
    chatCounts[msg.competitionId] = (chatCounts[msg.competitionId] ?? 0) + 1;
  }
  for (const team of teams) {
    if (
      !endedCompIds.has(team.competitionId) &&
      team.members.length < team.maxSize
    ) {
      recruitingTeamCounts[team.competitionId] =
        (recruitingTeamCounts[team.competitionId] ?? 0) + 1;
    }
  }
  return { chatCounts, recruitingTeamCounts };
}

export async function GET(req: NextRequest) {
  try {
    const requestRate = await checkRequestRateLimit(
      "public-teams-read",
      extractServerIp(req),
      60,
      60_000
    );
    if (!requestRate.available) {
      return NextResponse.json(
        { error: "Dữ liệu đội thi tạm thời chưa sẵn sàng." },
        { status: 503 }
      );
    }
    if (!requestRate.allowed) {
      return NextResponse.json(
        { error: "Bạn xem dữ liệu quá nhanh. Vui lòng thử lại sau." },
        { status: 429 }
      );
    }
    const isOrg = await isVerifiedOrganizerRequest(req);
    let participant = getParticipantSession(req);
    let clearParticipantSession = false;
    if (!isOrg && participant) {
      const identityCheck = await verifyParticipantSessionIdentity(
        participant.userId
      );
      if (!identityCheck.valid) {
        if (identityCheck.status === 503) {
          return NextResponse.json(
            { error: identityCheck.error },
            { status: identityCheck.status }
          );
        }
        participant = null;
        clearParticipantSession = true;
      }
    }
    const participantTeamId = participant?.teamId ?? null;
    const competitionId = req.nextUrl.searchParams.get("competitionId")?.trim();
    const requestedPage = Number(req.nextUrl.searchParams.get("page") ?? "1");
    const requestedPageSize = Number(
      req.nextUrl.searchParams.get("pageSize") ?? "100"
    );
    const page = Number.isFinite(requestedPage) && requestedPage > 0
      ? Math.floor(requestedPage)
      : 1;
    const pageSize = Math.min(
      200,
      Math.max(
        1,
        Number.isFinite(requestedPageSize) ? Math.floor(requestedPageSize) : 100
      )
    );

    const data = await withDbRead((db) => {
      const counts = computeCompetitionCounts(db.chatMessages, db.teams);
      const scopedTeams = competitionId
        ? db.teams.filter((team) => team.competitionId === competitionId)
        : db.teams;
      const start = (page - 1) * pageSize;
      const publicTeams = scopedTeams.slice(start, start + pageSize);
      const publicCandidates = db.candidates.slice(0, 200);
      return {
        teams: publicTeams,
        candidates: publicCandidates,
        joinRequests: sanitizeJoinRequests(
          participant || isOrg ? db.joinRequests : [],
          isOrg,
          participantTeamId
        ),
        chatCounts: counts.chatCounts,
        recruitingTeamCounts: counts.recruitingTeamCounts,
        pagination: {
          page,
          pageSize,
          totalTeams: scopedTeams.length,
          hasMore: start + publicTeams.length < scopedTeams.length,
        },
      };
    });

    const res = NextResponse.json(data);
    if (clearParticipantSession) {
      clearParticipantCookie(res);
    }
    return res;
  } catch (error) {
    console.error("Unable to load teams:", error);
    return NextResponse.json(
      { error: "Không thể tải dữ liệu đội thi. Vui lòng thử lại sau." },
      { status: 503 }
    );
  }
}

export async function POST(req: NextRequest) {
  const ip = extractServerIp(req);
  const rate = await checkRequestRateLimit("team-create", ip, 15, 60_000);
  if (!rate.available) {
    return NextResponse.json(
      { error: "Tạo đội hiện chưa sẵn sàng. Vui lòng thử lại sau." },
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
    teamName?: string;
    leaderName?: string;
    leaderEmail?: string;
    university?: string;
    competitionType?: CompetitionType;
    competitionId?: string;
    rolePillar?: RolePillar;
    roleTitle?: string;
    skills?: string[] | string;
    tribe?: TribeId;
  };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Dữ liệu không hợp lệ." }, { status: 400 });
  }

  const teamName = (body.teamName ?? "").trim();
  const leaderName = (body.leaderName ?? "").trim();
  const leaderEmail = (body.leaderEmail ?? "").trim();
  const university =
    (body.university ?? "").trim() || "Trường đại học / đơn vị khác";

  if (!teamName || !leaderName || !leaderEmail) {
    return NextResponse.json(
      { error: "Vui lòng điền đầy đủ tên đội, họ tên trưởng nhóm và email." },
      { status: 400 }
    );
  }
  if (!isValidEmailSyntax(leaderEmail)) {
    return NextResponse.json(
      { error: "Email trưởng nhóm không đúng định dạng." },
      { status: 400 }
    );
  }
  if (isDisposableEmail(leaderEmail)) {
    return NextResponse.json(
      { error: "Vui lòng dùng email thật thay vì email dùng một lần." },
      { status: 400 }
    );
  }

  const identityResult = await resolveParticipantIdentity(leaderEmail);
  if (identityResult.required && !identityResult.identity) {
    return NextResponse.json(
      { error: identityResult.error },
      { status: identityResult.status }
    );
  }
  const authUserId = identityResult.identity?.userId;

  const requestedCompetitionType: CompetitionType =
    body.competitionType && VALID_COMP_TYPES.includes(body.competitionType)
      ? body.competitionType
      : "hackathon";
  const rolePillar: RolePillar =
    body.rolePillar && VALID_PILLARS.includes(body.rolePillar)
      ? body.rolePillar
      : "tech";
  const tribe: TribeId =
    body.tribe && VALID_TRIBES.includes(body.tribe)
      ? body.tribe
      : defaultTribeForPillar(rolePillar);
  const roleTitle =
    (body.roleTitle ?? "").trim() || ROLE_PILLAR_META[rolePillar].labelVi;
  const skills = normalizeSkills(
    body.skills,
    ROLE_PILLAR_META[rolePillar].short
  );

  const requestedComp = body.competitionId
    ? await getPublishedCompetitionById(body.competitionId)
    : undefined;
  if (body.competitionId && !requestedComp) {
    return NextResponse.json(
      { error: "Không tìm thấy cuộc thi đã xuất bản." },
      { status: 404 }
    );
  }
  if (requestedComp?.status === "ended") {
    return NextResponse.json(
      { error: "Cuộc thi này đã kết thúc — không thể tạo đội mới." },
      { status: 400 }
    );
  }

  const competitionType = requestedComp?.type ?? requestedCompetitionType;
  const competitionId =
    requestedComp?.id ??
    INITIAL_COMPETITIONS.find(
      (c) =>
        c.type === competitionType &&
        c.hostMode === "hosted" &&
        c.status !== "upcoming" &&
        c.status !== "ended"
    )?.id ??
    INITIAL_COMPETITIONS.find(
      (c) => c.type === competitionType && c.status !== "ended"
    )?.id ??
    "hack-at-hustly-2026";

  const deviceInfo = resolveServerDeviceCookie(req);
  const deviceLabel = describeUserAgent(req);
  const isOrg = await isVerifiedOrganizerRequest(req);
  const canonicalEmail = normalizeCanonicalEmail(leaderEmail);

  const outcome = await withDbWrite((db) => {
    const teamKey = normalizeTeamKey(teamName);
    const duplicate = db.teams.find(
      (t) =>
        normalizeTeamKey(t.name) === teamKey ||
        normalizeTeamKey(t.id) === teamKey
    );
    if (duplicate) {
      return {
        status: 409 as const,
        error: `Tên đội "${duplicate.name}" đã tồn tại. Vui lòng chọn tên đội khác.`,
      };
    }

    const activeForAuthUser = authUserId
      ? db.ipRecords.filter(
          (r) =>
            !r.revoked &&
            r.authUserId === authUserId &&
            Boolean(r.activeTeamByCompetition[competitionId])
        )
      : [];
    if (activeForAuthUser.length > 0) {
      const existingTeamName =
        activeForAuthUser[0].activeTeamByCompetition[competitionId]
          ?.teamName ?? "đội khác";
      return {
        status: 409 as const,
        error: `Tài khoản Hustly này đã đăng ký ở đội "${existingTeamName}" trong cùng cuộc thi. Mỗi tài khoản chỉ tham gia 1 đội.`,
      };
    }
    const acceptedForAuthUser = authUserId
      ? db.joinRequests.find(
          (request) =>
            request.applicantAuthUserId === authUserId &&
            request.competitionId === competitionId &&
            request.status === "accepted"
        )
      : undefined;
    if (acceptedForAuthUser) {
      return {
        status: 409 as const,
        error: `Tài khoản này đã được nhận vào đội "${acceptedForAuthUser.teamName}" trong cùng cuộc thi.`,
      };
    }

    const revokedForComp = db.ipRecords.filter(
      (r) =>
        (r.canonicalEmail === canonicalEmail ||
          normalizeCanonicalEmail(r.rawEmail) === canonicalEmail) &&
        Boolean(r.activeTeamByCompetition[competitionId]) &&
        Boolean(r.revoked)
    );
    const activeForComp = db.ipRecords.filter(
      (r) =>
        (r.canonicalEmail === canonicalEmail ||
          normalizeCanonicalEmail(r.rawEmail) === canonicalEmail) &&
        Boolean(r.activeTeamByCompetition[competitionId]) &&
        !r.revoked
    );
    if (revokedForComp.length > 0 && activeForComp.length === 0) {
      return {
        status: 403 as const,
        error:
          "Email này đã bị Ban tổ chức thu hồi phiên — không thể tạo đội mới.",
      };
    }
    if (activeForComp.length > 0) {
      const existingTeamName =
        activeForComp[0].activeTeamByCompetition[competitionId]?.teamName ??
        "đội khác";
      return {
        status: 409 as const,
        error: `Email này đã đăng ký ở đội "${existingTeamName}" trong cùng cuộc thi. Mỗi thí sinh chỉ tham gia 1 đội cho mỗi cuộc thi.`,
      };
    }

    const teamId = resolveCanonicalTeamId(teamName, db.teams);
    const sessionRecordId = `SES-${String(db.nextSessionSeq++).padStart(2, "0")}`;
    const universityId = normalizeUniversityId(university);
    const nowIso = new Date().toISOString();

    const createdTeam: Team = {
      id: teamId,
      name: teamName,
      competitionId,
      competitionType,
      maxSize: competitionType === "case" ? 4 : 5,
      members: [
        {
          id: `M-${sessionRecordId}`,
          name: leaderName,
          initials: makeInitials(leaderName),
          universityId,
          university,
          rolePillar,
          roleTitle,
          skills,
          tribe,
          isLeader: true,
        },
      ],
    };

    db.teams.unshift(createdTeam);

    db.ipRecords.unshift({
      id: sessionRecordId,
      authUserId,
      fullName: leaderName,
      rawEmail: leaderEmail,
      canonicalEmail,
      ipAddress: ip,
      networkLabel: "Kết nối mạng hiện tại",
      deviceId: deviceInfo.deviceId,
      deviceLabel,
      universityId,
      university,
      activeTeamByCompetition: {
        [competitionId]: { teamId: createdTeam.id, teamName: createdTeam.name },
      },
      registeredAt: nowIso,
      revoked: false,
    });

    const participant: ParticipantSession = {
      userId: authUserId,
      email: leaderEmail,
      fullName: leaderName,
      teamId: createdTeam.id,
      teamName: createdTeam.name,
      competitionId,
    };

    const counts = computeCompetitionCounts(db.chatMessages, db.teams);

    return {
      status: 200 as const,
      team: createdTeam,
      participant,
      teams: db.teams,
      candidates: db.candidates,
      joinRequests: sanitizeJoinRequests(
        db.joinRequests,
        isOrg,
        participant.teamId
      ),
      chatCounts: counts.chatCounts,
      recruitingTeamCounts: counts.recruitingTeamCounts,
    };
  });

  if (outcome.status !== 200) {
    return NextResponse.json(
      { error: outcome.error },
      { status: outcome.status }
    );
  }

  const res = NextResponse.json({
    team: outcome.team,
    participant: toPublicParticipantSession(outcome.participant),
    teams: outcome.teams,
    candidates: outcome.candidates,
    joinRequests: outcome.joinRequests,
    chatCounts: outcome.chatCounts,
    recruitingTeamCounts: outcome.recruitingTeamCounts,
  });
  attachParticipantCookie(res, outcome.participant);
  if (deviceInfo.cookieToSet) {
    attachDeviceCookie(res, deviceInfo.cookieToSet);
  }
  return res;
}
