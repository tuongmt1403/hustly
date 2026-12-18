import { NextRequest, NextResponse } from "next/server";
import {
  evaluateIpRegistration,
  normalizeCanonicalEmail,
  normalizeUniversityId,
  resolveCanonicalTeamId,
  type IpCheckResult,
} from "@/lib/anti-clone";
import {
  attachDeviceCookie,
  attachParticipantCookie,
  describeUserAgent,
  extractServerIp,
  isDemoToolsAllowed,
  ParticipantSession,
  resolveServerDeviceCookie,
  toPublicParticipantSession,
} from "@/lib/server-auth";
import { checkRequestRateLimit } from "@/lib/shared-rate-limit";
import { withDbWrite } from "@/lib/server-db";
import { resolveParticipantIdentity } from "@/lib/participant-identity";
import {
  defaultTribeForPillar,
  makeInitials,
  ROLE_PILLAR_META,
} from "@/lib/smart-matching";
import { RolePillar, Team, TeamMember } from "@/lib/types";
import { getPublishedCompetitionById } from "@/lib/published-competitions";
import { isCompetitionDeadlinePassed } from "@/lib/competition-deadline";

const VALID_ROLE_PILLARS: RolePillar[] = [
  "tech",
  "design",
  "business",
  "product",
];

interface DemoOverride {
  ipAddress: string;
  networkLabel: string;
  deviceId: string;
  deviceLabel: string;
}

const ALLOWED_DEMO_SCENARIOS: Record<string, DemoOverride> = {
  "same-ip-device": {
    ipAddress: "113.190.42.18",
    networkLabel: "VNPT Hà Nội · Mạng nhà riêng",
    deviceId: "dev_win11_chrome_9a8b",
    deviceLabel: "Windows 11 · Chrome 131",
  },
  "shared-wifi": {
    ipAddress: "14.232.164.91",
    networkLabel: "Wi-Fi KTX Bách khoa",
    deviceId: "dev_win11_edge_8812",
    deviceLabel: "Windows 11 · Edge 130",
  },
  "gmail-alias": {
    ipAddress: "42.114.90.12",
    networkLabel: "4G Viettel",
    deviceId: "dev_ios_safari_9011",
    deviceLabel: "iOS · Safari",
  },
  "clean-new": {
    ipAddress: "118.70.128.44",
    networkLabel: "FPT Telecom Hà Nội",
    deviceId: "dev_mac_safari_7721",
    deviceLabel: "macOS · Safari 18",
  },
};

export async function POST(req: NextRequest) {
  const realIp = extractServerIp(req);
  const rate = await checkRequestRateLimit("registration", realIp, 25, 60_000);
  if (!rate.available) {
    return NextResponse.json(
      { error: "Đăng ký hiện chưa sẵn sàng. Vui lòng thử lại sau." },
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
    fullName?: string;
    email?: string;
    teamName?: string;
    university?: string;
    rolePillar?: RolePillar;
    roleTitle?: string;
    demoScenarioId?: string;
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
      { error: "Chỉ hỗ trợ đăng ký trực tiếp cho sự kiện hustly buddy." },
      { status: 400 }
    );
  }
  if (comp.status === "upcoming") {
    return NextResponse.json(
      { error: `Cổng đăng ký của ${comp.title} chưa mở (${comp.timeline}).` },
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
      { error: "Đã hết hạn đăng ký cho cuộc thi này." },
      { status: 409 }
    );
  }

  const fullName = (body.fullName ?? "").trim();
  const email = (body.email ?? "").trim();
  const teamName = (body.teamName ?? "").trim();
  const university =
    (body.university ?? "").trim() || "Trường đại học / đơn vị khác";
  const rolePillar: RolePillar =
    body.rolePillar && VALID_ROLE_PILLARS.includes(body.rolePillar)
      ? body.rolePillar
      : "tech";
  const roleTitle =
    (body.roleTitle ?? "").trim() || ROLE_PILLAR_META[rolePillar].labelVi;

  if (!fullName || !email || !teamName) {
    return NextResponse.json(
      { error: "Vui lòng điền đầy đủ họ tên, email và tên đội." },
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
  const authUserId = identityResult.identity?.userId;

  const deviceInfo = resolveServerDeviceCookie(req);
  const rawDemoId =
    typeof body.demoScenarioId === "string" ? body.demoScenarioId.trim() : "";
  const demoPreset =
    rawDemoId && isDemoToolsAllowed(req)
      ? ALLOWED_DEMO_SCENARIOS[rawDemoId]
      : undefined;

  const effectiveIp = demoPreset ? demoPreset.ipAddress : realIp;
  const effectiveNetwork = demoPreset
    ? demoPreset.networkLabel
    : "Kết nối mạng hiện tại";
  const effectiveDeviceId = demoPreset
    ? demoPreset.deviceId
    : deviceInfo.deviceId;
  const effectiveDeviceLabel = demoPreset
    ? demoPreset.deviceLabel
    : describeUserAgent(req);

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

    const targetTeamId = resolveCanonicalTeamId(teamName, knownTeams);
    const alertId = `IP-${db.nextAlertSeq}`;
    const timestampIso = new Date().toISOString();

    const acceptedJoin = authUserId
      ? db.joinRequests.find(
          (request) =>
            request.applicantAuthUserId === authUserId &&
            request.competitionId === comp.id &&
            request.status === "accepted"
        )
      : undefined;
    const evalResult: IpCheckResult = acceptedJoin
      ? {
          decision: "BLOCKED" as const,
          signalCode: "AUTH_ACCOUNT_DUPLICATE" as const,
          canonicalEmail: normalizeCanonicalEmail(email),
          headlineVi: "Tài khoản đã thuộc đội khác",
          detailVi: `Tài khoản Hustly này đã được nhận vào đội ${acceptedJoin.teamName} trong ${comp.title}. Mỗi tài khoản chỉ được tham gia một đội trong cuộc thi.`,
          generatedAlert: undefined,
        }
      : evaluateIpRegistration(
      {
        fullName,
        email,
        authUserId,
        ipAddress: effectiveIp,
        networkLabel: effectiveNetwork,
        deviceId: effectiveDeviceId,
        deviceLabel: effectiveDeviceLabel,
        competitionId: comp.id,
        competitionTitle: comp.title,
        targetTeamId,
        targetTeamName: teamName,
        alertId,
        timestampIso,
      },
      db.ipRecords
    );

    let sessionRecordId: string | undefined;
    let participant: ParticipantSession | undefined;

    if (
      evalResult.decision === "ALLOWED" ||
      evalResult.decision === "SHARED_WIFI_REVIEW"
    ) {
      sessionRecordId = `SES-${String(db.nextSessionSeq++).padStart(2, "0")}`;
      const universityId = normalizeUniversityId(university);
      db.ipRecords.unshift({
        id: sessionRecordId,
        authUserId,
        fullName,
        rawEmail: email,
        canonicalEmail: evalResult.canonicalEmail,
        ipAddress: effectiveIp,
        networkLabel: effectiveNetwork,
        deviceId: effectiveDeviceId,
        deviceLabel: effectiveDeviceLabel,
        universityId,
        university,
        activeTeamByCompetition: {
          [comp.id]: { teamId: targetTeamId, teamName },
        },
        registeredAt: timestampIso,
        revoked: false,
      });

      // Sync newly registered team/member into db.teams so /matching reflects registrations immediately
      const existingTeam = db.teams.find((t) => t.id === targetTeamId);
      const memberRecord: TeamMember = {
        id: `M-${sessionRecordId}`,
        name: fullName,
        initials: makeInitials(fullName),
        universityId,
        university,
        rolePillar,
        roleTitle,
        skills: [ROLE_PILLAR_META[rolePillar].short],
        tribe: defaultTribeForPillar(rolePillar),
        isLeader: !existingTeam,
      };
      if (!existingTeam) {
        db.teams.unshift({
          id: targetTeamId,
          name: teamName,
          competitionId: comp.id,
          competitionType: comp.type,
          maxSize: 5,
          members: [memberRecord],
        });
      } else if (existingTeam.members.length < existingTeam.maxSize) {
        const normalizedName = fullName.toLowerCase();
        const alreadyInTeam = existingTeam.members.some(
          (m) =>
            m.id === memberRecord.id ||
            m.name.trim().toLowerCase() === normalizedName
        );
        if (!alreadyInTeam) {
          existingTeam.members.push(memberRecord);
        }
      }

      participant = {
        userId: authUserId,
        email,
        fullName,
        teamId: targetTeamId,
        teamName,
        competitionId: comp.id,
      };
    }

    let finalAlertId: string | undefined;
    let attemptsCount: number | undefined;

    if (evalResult.generatedAlert) {
      const alert = evalResult.generatedAlert;
      if (alert.decision === "BLOCKED") {
        const normalizedSuspectEmail = alert.suspectEmail.trim().toLowerCase();
        const existingIdx = db.cloneAlerts.findIndex(
          (a) =>
            a.decision === "BLOCKED" &&
            a.competitionId === alert.competitionId &&
            a.suspectEmail.trim().toLowerCase() === normalizedSuspectEmail &&
            a.ipAddress === alert.ipAddress &&
            a.signalCode === alert.signalCode
        );

        if (existingIdx !== -1) {
          const [existing] = db.cloneAlerts.splice(existingIdx, 1);
          existing.attemptsCount = (existing.attemptsCount ?? 1) + 1;
          existing.createdAt = timestampIso;
          existing.suspectName = alert.suspectName;
          existing.targetTeamId = alert.targetTeamId;
          existing.targetTeamName = alert.targetTeamName;
          existing.reasonVi = alert.reasonVi;
          db.cloneAlerts.unshift(existing);
          finalAlertId = existing.id;
          attemptsCount = existing.attemptsCount;
        } else {
          db.nextAlertSeq += 1;
          alert.sessionRecordId = sessionRecordId;
          alert.attemptsCount = 1;
          db.cloneAlerts.unshift(alert);
          finalAlertId = alert.id;
          attemptsCount = 1;
        }
      } else {
        db.nextAlertSeq += 1;
        alert.sessionRecordId = sessionRecordId;
        db.cloneAlerts.unshift(alert);
        finalAlertId = alert.id;
      }
    }

    return {
      decision: evalResult.decision,
      signalCode: evalResult.signalCode,
      headlineVi: evalResult.headlineVi,
      detailVi: evalResult.detailVi,
      alertId: finalAlertId,
      attemptsCount,
      teamId: targetTeamId,
      teamName,
      effectiveIp,
      effectiveNetwork,
      effectiveDeviceLabel,
      participant,
    };
  });

  const status =
    outcome.decision === "INVALID_INPUT"
      ? 400
      : outcome.decision === "BLOCKED"
        ? 409
        : 200;
  const res = NextResponse.json(
    {
      ...outcome,
      participant: outcome.participant
        ? toPublicParticipantSession(outcome.participant)
        : undefined,
    },
    { status }
  );
  if (deviceInfo.cookieToSet) {
    attachDeviceCookie(res, deviceInfo.cookieToSet);
  }
  if (outcome.participant) {
    attachParticipantCookie(res, outcome.participant);
  }
  return res;
}
