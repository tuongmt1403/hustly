import { NextRequest, NextResponse } from "next/server";
import {
  isDisposableEmail,
  isValidEmailSyntax,
  normalizeCanonicalEmail,
  normalizeUniversityId,
} from "@/lib/anti-clone";
import { extractServerIp } from "@/lib/server-auth";
import { checkRequestRateLimit } from "@/lib/shared-rate-limit";
import { withDbRead, withDbWrite } from "@/lib/server-db";
import { getPublishedCompetitionById } from "@/lib/published-competitions";
import {
  defaultTribeForPillar,
  ROLE_PILLAR_META,
} from "@/lib/smart-matching";
import { JoinRequest, RolePillar, TribeId } from "@/lib/types";
import { resolveParticipantIdentity } from "@/lib/participant-identity";

const VALID_PILLARS: RolePillar[] = ["tech", "design", "business", "product"];
const VALID_TRIBES: TribeId[] = ["ocea", "ferno", "jade", "aura"];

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

export async function POST(req: NextRequest) {
  const ip = extractServerIp(req);
  const rate = await checkRequestRateLimit("join-request", ip, 15, 60_000);
  if (!rate.available) {
    return NextResponse.json(
      { error: "Yêu cầu tham gia hiện chưa sẵn sàng. Vui lòng thử lại sau." },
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
    teamId?: string;
    name?: string;
    email?: string;
    university?: string;
    rolePillar?: RolePillar;
    roleTitle?: string;
    skills?: string[] | string;
    tribe?: TribeId;
    noteVi?: string;
  };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Dữ liệu không hợp lệ." }, { status: 400 });
  }

  const teamId = (body.teamId ?? "").trim();
  const name = (body.name ?? "").trim();
  const email = (body.email ?? "").trim();

  if (!teamId || !name || !email) {
    return NextResponse.json(
      { error: "Vui lòng điền đầy đủ đội muốn tham gia, họ tên và email." },
      { status: 400 }
    );
  }
  if (!isValidEmailSyntax(email)) {
    return NextResponse.json(
      { error: "Email không đúng định dạng." },
      { status: 400 }
    );
  }
  if (isDisposableEmail(email)) {
    return NextResponse.json(
      { error: "Vui lòng dùng email thật thay vì email dùng một lần." },
      { status: 400 }
    );
  }

  const identityResult = await resolveParticipantIdentity(email);
  if (identityResult.required && !identityResult.identity) {
    return NextResponse.json(
      { error: identityResult.error },
      { status: identityResult.status }
    );
  }
  const applicantAuthUserId = identityResult.identity?.userId;

  const university =
    (body.university ?? "").trim() || "Trường đại học / đơn vị khác";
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
  const rawNote = (body.noteVi ?? "").trim().slice(0, 300);
  const noteVi =
    rawNote ||
    "Mình muốn tham gia cùng đội và đóng góp đúng thế mạnh chuyên môn.";

  const canonicalEmail = normalizeCanonicalEmail(email);
  const teamCompetitionId = await withDbRead(
    (db) => db.teams.find((team) => team.id === teamId)?.competitionId ?? null
  );
  if (!teamCompetitionId) {
    return NextResponse.json({ error: "Không tìm thấy đội thi này." }, { status: 404 });
  }
  const teamCompetition =
    await getPublishedCompetitionById(teamCompetitionId);
  if (teamCompetition?.status === "ended") {
    return NextResponse.json(
      { error: "Cuộc thi của đội này đã kết thúc — không thể gửi yêu cầu gia nhập." },
      { status: 400 }
    );
  }
  if (!teamCompetition) {
    return NextResponse.json(
      { error: "Cuộc thi của đội này không còn được công bố." },
      { status: 404 }
    );
  }

  const outcome = await withDbWrite((db) => {
    const team = db.teams.find((t) => t.id === teamId);
    if (!team) {
      return { status: 404 as const, error: "Không tìm thấy đội thi này." };
    }
    if (team.members.length >= team.maxSize) {
      return {
        status: 409 as const,
        error: "Đội đã đủ số lượng thành viên tối đa.",
      };
    }

    const activeRegistration = db.ipRecords.find((record) => {
      if (record.revoked) return false;
      const emailMatches =
        record.canonicalEmail === canonicalEmail ||
        normalizeCanonicalEmail(record.rawEmail) === canonicalEmail;
      const identityMatches = applicantAuthUserId
        ? record.authUserId === applicantAuthUserId || emailMatches
        : emailMatches;
      return (
        identityMatches &&
        Boolean(record.activeTeamByCompetition[team.competitionId])
      );
    });
    if (activeRegistration) {
      const activeTeamName =
        activeRegistration.activeTeamByCompetition[team.competitionId]
          ?.teamName ?? "đội khác";
      return {
        status: 409 as const,
        error:
          activeRegistration.activeTeamByCompetition[team.competitionId]
            ?.teamId === team.id
            ? "Tài khoản này đã là thành viên của đội."
            : `Tài khoản này đã tham gia đội "${activeTeamName}" trong cùng cuộc thi.`,
      };
    }

    const acceptedElsewhere = db.joinRequests.find((request) => {
      const identityMatches = applicantAuthUserId
        ? request.applicantAuthUserId === applicantAuthUserId ||
          (!request.applicantAuthUserId &&
            normalizeCanonicalEmail(request.applicantEmail ?? "") ===
              canonicalEmail)
        : normalizeCanonicalEmail(request.applicantEmail ?? "") ===
          canonicalEmail;
      return (
        identityMatches &&
        request.competitionId === team.competitionId &&
        request.status === "accepted"
      );
    });
    if (acceptedElsewhere) {
      return {
        status: 409 as const,
        error:
          acceptedElsewhere.teamId === team.id
            ? "Yêu cầu của tài khoản này đã được chấp nhận vào đội."
            : `Tài khoản này đã được nhận vào đội "${acceptedElsewhere.teamName}" trong cùng cuộc thi.`,
      };
    }

    const duplicatePending = db.joinRequests.find(
      (jr) =>
        jr.teamId === team.id &&
        jr.status === "pending" &&
        (applicantAuthUserId
          ? jr.applicantAuthUserId === applicantAuthUserId
          : jr.applicantEmail &&
            normalizeCanonicalEmail(jr.applicantEmail) === canonicalEmail)
    );
    if (duplicatePending) {
      return {
        status: 409 as const,
        error:
          "Email này đã gửi yêu cầu xin vào đội và đang chờ trưởng nhóm phản hồi.",
      };
    }

    const created: JoinRequest = {
      id: `JR-${db.nextJoinRequestSeq++}`,
      teamId: team.id,
      teamName: team.name,
      competitionId: team.competitionId,
      applicantName: name,
      applicantEmail: email,
      applicantAuthUserId,
      universityId: normalizeUniversityId(university),
      university,
      rolePillar,
      roleTitle,
      skills,
      tribe,
      noteVi,
      status: "pending",
      createdAt: new Date().toISOString(),
    };

    const leaderName =
      team.members.find((m) => m.isLeader)?.name ??
      team.members[0]?.name ??
      "Trưởng nhóm";

    db.joinRequests.unshift(created);
    return { status: 200 as const, request: created, leaderName };
  });

  if (outcome.status !== 200) {
    return NextResponse.json(
      { error: outcome.error },
      { status: outcome.status }
    );
  }

  const safeRequest = { ...outcome.request };
  delete safeRequest.applicantAuthUserId;
  return NextResponse.json({
    request: safeRequest,
    leaderName: outcome.leaderName,
  });
}
