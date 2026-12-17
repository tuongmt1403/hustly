import {
  CloneAlert,
  CloneDecision,
  CloneSignalCode,
  IpSessionRecord,
  Team,
} from "./types";

const DISPOSABLE_ROOT_DOMAINS = new Set([
  "tempmail.com",
  "10minutemail.com",
  "guerrillamail.com",
  "yopmail.com",
  "mailinator.com",
  "trashmail.com",
  "sharklasers.com",
  "getnada.com",
  "temp-mail.org",
  "dispostable.com",
  "mohmal.com",
  "maildrop.cc",
]);

const GMAIL_DOMAINS = new Set(["gmail.com", "googlemail.com"]);
const PROTON_DOMAINS = new Set([
  "proton.me",
  "protonmail.com",
  "protonmail.ch",
  "pm.me",
]);
const YAHOO_DOMAINS = new Set(["yahoo.com", "yahoo.com.vn", "ymail.com"]);

const UNIVERSITY_CANONICAL_MAP: { id: string; patterns: RegExp[] }[] = [
  { id: "hust", patterns: [/\bhust\b/i, /bách khoa hà nội/i] },
  { id: "neu", patterns: [/\bneu\b/i, /kinh tế quốc dân/i] },
  { id: "ftu", patterns: [/\bftu\b/i, /ngoại thương/i] },
  { id: "uet", patterns: [/\buet\b/i, /đh công nghệ/i, /đhqghn/i] },
  { id: "fpt", patterns: [/\bfpt\b/i] },
  { id: "ueh", patterns: [/\bueh\b/i, /kinh tế tp\.?hcm/i] },
  { id: "hcmut", patterns: [/\bhcmut\b/i, /bách khoa tp\.?hcm/i] },
  { id: "hvnh", patterns: [/\bhvnh\b/i, /học viện ngân hàng/i] },
  { id: "dav", patterns: [/\bdav\b/i, /ngoại giao/i] },
];

export function normalizeUniversityId(rawUniversity: string): string {
  const cleaned = rawUniversity.trim();
  if (!cleaned) return "unknown";
  for (const entry of UNIVERSITY_CANONICAL_MAP) {
    if (entry.patterns.some((p) => p.test(cleaned))) {
      return entry.id;
    }
  }
  return cleaned
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "unknown";
}

/**
 * Canonical alphanumeric key for team name comparisons so "OrbitZero",
 * "Orbit Zero", and "team-orbit-zero" resolve identically.
 */
export function normalizeTeamKey(rawName: string): string {
  return rawName
    .normalize("NFKC")
    .toLowerCase()
    .replace(/^team[-_\s]+/, "")
    .replace(/[^a-z0-9\u00c0-\u1ef9]/g, "");
}

export function resolveCanonicalTeamId(
  rawTeamName: string,
  knownTeams: Pick<Team, "id" | "name">[]
): string {
  const targetKey = normalizeTeamKey(rawTeamName);
  if (!targetKey) return "team-unnamed";

  for (const t of knownTeams) {
    if (
      normalizeTeamKey(t.name) === targetKey ||
      normalizeTeamKey(t.id) === targetKey
    ) {
      return t.id;
    }
  }

  const slug = rawTeamName
    .normalize("NFKC")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\u00c0-\u1ef9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `team-${slug || "unnamed"}`;
}

/**
 * Strips zero-width/invisible characters, applies NFKC, normalizes IPv4-mapped IPv6.
 */
export function normalizeIpAddress(rawIp: string): string {
  const cleaned = rawIp.normalize("NFKC").trim().toLowerCase();
  if (!cleaned) return "";
  if (cleaned.startsWith("::ffff:")) {
    return cleaned.slice(7);
  }
  return cleaned;
}

export function isValidHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function isValidEmailSyntax(rawEmail: string): boolean {
  const cleaned = rawEmail
    .normalize("NFKC")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .trim();
  if (!cleaned || cleaned.length > 254) return false;
  // Must contain exactly one @ and valid local/domain segments
  const parts = cleaned.split("@");
  if (parts.length !== 2) return false;
  const [local, domain] = parts;
  if (!local || local.length > 64 || !domain || domain.length > 253) {
    return false;
  }
  if (local.startsWith(".") || local.endsWith(".") || local.includes("..")) {
    return false;
  }
  if (
    domain.startsWith(".") ||
    domain.endsWith(".") ||
    domain.includes("..") ||
    !domain.includes(".")
  ) {
    return false;
  }
  const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+$/;
  return emailRegex.test(cleaned);
}

/**
 * Normalizes email across major providers:
 * - Gmail / Googlemail: strips +tag and dots, maps googlemail -> gmail
 * - Proton: strips +tag and dots, unifies domains -> proton.me
 * - Yahoo: strips -subaddressing
 * - Outlook / iCloud: strips +tag
 * - Other providers: preserves the local part because alias rules are provider-specific
 */
export function normalizeCanonicalEmail(rawEmail: string): string {
  const cleaned = rawEmail
    .normalize("NFKC")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .trim()
    .toLowerCase();
  const parts = cleaned.split("@");
  if (parts.length !== 2) return cleaned;

  let [local, domain] = parts;

  if (GMAIL_DOMAINS.has(domain)) {
    domain = "gmail.com";
    const plusIdx = local.indexOf("+");
    if (plusIdx !== -1) local = local.slice(0, plusIdx);
    local = local.replace(/\./g, "");
  } else if (PROTON_DOMAINS.has(domain)) {
    domain = "proton.me";
    const plusIdx = local.indexOf("+");
    if (plusIdx !== -1) local = local.slice(0, plusIdx);
    local = local.replace(/\./g, "");
  } else if (YAHOO_DOMAINS.has(domain)) {
    const dashIdx = local.indexOf("-");
    if (dashIdx !== -1) local = local.slice(0, dashIdx);
  } else if (
    domain === "outlook.com" ||
    domain === "hotmail.com" ||
    domain === "live.com" ||
    domain === "icloud.com" ||
    domain === "me.com" ||
    domain === "mac.com"
  ) {
    const plusIdx = local.indexOf("+");
    if (plusIdx !== -1) local = local.slice(0, plusIdx);
  }

  return `${local}@${domain}`;
}

/**
 * Matches exact disposable domains AND subdomains (e.g. sub.tempmail.com).
 */
export function isDisposableEmail(rawEmail: string): boolean {
  const cleaned = rawEmail.normalize("NFKC").trim().toLowerCase();
  const parts = cleaned.split("@");
  if (parts.length !== 2) return false;
  const domain = parts[1];
  for (const root of DISPOSABLE_ROOT_DOMAINS) {
    if (domain === root || domain.endsWith(`.${root}`)) {
      return true;
    }
  }
  return false;
}

export interface IpRegistrationInput {
  fullName: string;
  email: string;
  authUserId?: string;
  ipAddress: string;
  networkLabel: string;
  deviceId: string;
  deviceLabel: string;
  competitionId: string;
  competitionTitle: string;
  targetTeamId: string;
  targetTeamName: string;
  alertId: string;
  timestampIso: string;
}

export interface IpCheckResult {
  decision: CloneDecision;
  signalCode?: CloneSignalCode;
  canonicalEmail: string;
  headlineVi: string;
  detailVi: string;
  matchedRecord?: IpSessionRecord;
  generatedAlert?: CloneAlert;
}

/**
 * Deterministic multi-pass anti-clone evaluation (no sensitive CCCD/MSSV):
 * Pass 0: Validate RFC email syntax & disposable domain (incl. subdomains).
 * Pass 1: Hard-block checks across ALL active records first (order-independent):
 *   - Stable Firebase user ID or canonical email duplicate within the competition
 *   - Same IP + Same Device fingerprint (only when both are non-empty)
 * Pass 2: Soft shared-IP check (same non-empty IP, different non-empty device)
 *   -> SHARED_WIFI_REVIEW (PENDING BTC 1-click approve/revoke).
 */
export function evaluateIpRegistration(
  input: IpRegistrationInput,
  records: IpSessionRecord[]
): IpCheckResult {
  const rawEmail = input.email.trim();
  const canonicalEmail = normalizeCanonicalEmail(rawEmail);
  const ip = normalizeIpAddress(input.ipAddress);
  const deviceId = input.deviceId.trim();

  if (!isValidEmailSyntax(rawEmail)) {
    return {
      decision: "INVALID_INPUT",
      signalCode: "INVALID_EMAIL_SYNTAX",
      canonicalEmail,
      headlineVi: "Email không hợp lệ",
      detailVi: "Vui lòng nhập đúng định dạng email (ví dụ: ten@gmail.com).",
    };
  }

  if (isDisposableEmail(rawEmail)) {
    const domain = rawEmail.toLowerCase().split("@")[1] ?? "";
    const detailVi = `Miền email dùng một lần (${domain}) không được phép đăng ký đội thi.`;
    return {
      decision: "BLOCKED",
      signalCode: "DISPOSABLE_EMAIL_DOMAIN",
      canonicalEmail,
      headlineVi: "Chặn đăng ký: Email dùng một lần",
      detailVi,
      generatedAlert: {
        id: input.alertId,
        createdAt: input.timestampIso,
        competitionId: input.competitionId,
        competitionTitle: input.competitionTitle,
        suspectName: input.fullName,
        suspectEmail: rawEmail,
        targetTeamId: input.targetTeamId,
        targetTeamName: input.targetTeamName,
        ipAddress: ip || "unknown",
        networkLabel: input.networkLabel,
        deviceLabel: input.deviceLabel,
        matchedOriginalName: "Bộ lọc tên miền rác",
        matchedOriginalTeam: "—",
        matchedDeviceLabel: "—",
        decision: "BLOCKED",
        signalCode: "DISPOSABLE_EMAIL_DOMAIN",
        reasonVi: detailVi,
        status: "BLOCKED_CONFIRMED",
      },
    };
  }

  const activeRecords = records.filter((r) => !r.revoked);

  // Pass 1A: A verified account cannot enter two teams in the same competition.
  if (input.authUserId) {
    for (const record of activeRecords) {
      const existingTeam = record.activeTeamByCompetition[input.competitionId];
      if (!existingTeam || record.authUserId !== input.authUserId) continue;

      if (existingTeam.teamId === input.targetTeamId) {
        return {
          decision: "INVALID_INPUT",
          signalCode: "ALREADY_IN_TEAM",
          canonicalEmail,
          matchedRecord: record,
          headlineVi: "Tài khoản này đã đăng ký trong đội",
          detailVi: `${record.fullName} đã có tên trong đội ${existingTeam.teamName} tại ${input.competitionTitle}.`,
        };
      }

      const detailVi = `Tài khoản Hustly đã xác minh này đang ở đội ${existingTeam.teamName} trong ${input.competitionTitle}. Mỗi tài khoản chỉ được tham gia một đội trong cuộc thi.`;
      return {
        decision: "BLOCKED",
        signalCode: "AUTH_ACCOUNT_DUPLICATE",
        canonicalEmail,
        matchedRecord: record,
        headlineVi: "Tài khoản đã thuộc đội khác",
        detailVi,
        generatedAlert: {
          id: input.alertId,
          createdAt: input.timestampIso,
          competitionId: input.competitionId,
          competitionTitle: input.competitionTitle,
          suspectName: input.fullName,
          suspectEmail: rawEmail,
          targetTeamId: input.targetTeamId,
          targetTeamName: input.targetTeamName,
          ipAddress: ip || "unknown",
          networkLabel: input.networkLabel,
          deviceLabel: input.deviceLabel,
          matchedOriginalName: record.fullName,
          matchedOriginalTeam: existingTeam.teamName,
          matchedDeviceLabel: record.deviceLabel,
          decision: "BLOCKED",
          signalCode: "AUTH_ACCOUNT_DUPLICATE",
          reasonVi: detailVi,
          status: "BLOCKED_CONFIRMED",
        },
      };
    }
  }

  // Pass 1B: Canonical Email Duplicate (checked across all records)
  for (const record of activeRecords) {
    const existingTeam = record.activeTeamByCompetition[input.competitionId];
    if (!existingTeam) continue;

    if (record.canonicalEmail === canonicalEmail) {
      if (existingTeam.teamId === input.targetTeamId) {
        return {
          decision: "INVALID_INPUT",
          signalCode: "ALREADY_IN_TEAM",
          canonicalEmail,
          matchedRecord: record,
          headlineVi: "Email này đã đăng ký trong đội",
          detailVi: `${record.fullName} (${record.rawEmail}) đã có tên trong đội ${existingTeam.teamName} tại ${input.competitionTitle}. Không cần đăng ký lại.`,
        };
      }

      const isAlias = record.rawEmail.toLowerCase() !== rawEmail.toLowerCase();
      const isGmail = canonicalEmail.endsWith("@gmail.com");
      const detailVi = isAlias
        ? `Email "${rawEmail}" trùng với địa chỉ email đã đăng ký "${record.rawEmail}" (${record.fullName} — đội ${existingTeam.teamName}).`
        : `Email này đã thuộc đội ${existingTeam.teamName} trong ${input.competitionTitle}.`;

      return {
        decision: "BLOCKED",
        signalCode: "CANONICAL_EMAIL_DUPLICATE",
        canonicalEmail,
        matchedRecord: record,
        headlineVi: isAlias
          ? isGmail
            ? "Chặn tự động: Phát hiện dùng biến thể Gmail đã đăng ký"
            : "Chặn tự động: Phát hiện dùng biến thể email đã đăng ký"
          : "Chặn tự động: Email đã thuộc đội khác",
        detailVi,
        generatedAlert: {
          id: input.alertId,
          createdAt: input.timestampIso,
          competitionId: input.competitionId,
          competitionTitle: input.competitionTitle,
          suspectName: input.fullName,
          suspectEmail: rawEmail,
          targetTeamId: input.targetTeamId,
          targetTeamName: input.targetTeamName,
          ipAddress: ip || "unknown",
          networkLabel: input.networkLabel,
          deviceLabel: input.deviceLabel,
          matchedOriginalName: record.fullName,
          matchedOriginalTeam: existingTeam.teamName,
          matchedDeviceLabel: record.deviceLabel,
          decision: "BLOCKED",
          signalCode: "CANONICAL_EMAIL_DUPLICATE",
          reasonVi: detailVi,
          status: "BLOCKED_CONFIRMED",
        },
      };
    }
  }

  // Pass 1C: Same non-empty IP + Same non-empty Device across different teams (or second account on same team)
  if (ip && deviceId) {
    for (const record of activeRecords) {
      const existingTeam = record.activeTeamByCompetition[input.competitionId];
      if (!existingTeam) continue;

      if (
        normalizeIpAddress(record.ipAddress) === ip &&
        record.deviceId.trim() === deviceId
      ) {
        const detailVi = `Kết nối mạng (${ip}) và thiết bị ${input.deviceLabel} trùng khớp với ${record.fullName} đang ở đội ${existingTeam.teamName}.`;
        return {
          decision: "BLOCKED",
          signalCode: "SAME_IP_AND_DEVICE",
          canonicalEmail,
          matchedRecord: record,
          headlineVi: "Chặn tự động: Trùng mạng và cùng thiết bị",
          detailVi,
          generatedAlert: {
            id: input.alertId,
            createdAt: input.timestampIso,
            competitionId: input.competitionId,
            competitionTitle: input.competitionTitle,
            suspectName: input.fullName,
            suspectEmail: rawEmail,
            targetTeamId: input.targetTeamId,
            targetTeamName: input.targetTeamName,
            ipAddress: ip,
            networkLabel: input.networkLabel,
            deviceLabel: input.deviceLabel,
            matchedOriginalName: record.fullName,
            matchedOriginalTeam: existingTeam.teamName,
            matchedDeviceLabel: record.deviceLabel,
            decision: "BLOCKED",
            signalCode: "SAME_IP_AND_DEVICE",
            reasonVi: detailVi,
            status: "BLOCKED_CONFIRMED",
          },
        };
      }
    }
  }

  // Pass 2: Same non-empty IP + Different non-empty Device -> Shared Wi-Fi Review
  if (ip) {
    const sharedMatches = activeRecords.filter((record) => {
      const existingTeam = record.activeTeamByCompetition[input.competitionId];
      if (!existingTeam) return false;
      return (
        normalizeIpAddress(record.ipAddress) === ip &&
        record.deviceId.trim() !== deviceId
      );
    });

    if (sharedMatches.length > 0) {
      const first = sharedMatches[0];
      const existingTeam = first.activeTeamByCompetition[input.competitionId];
      const extraNote =
        sharedMatches.length > 1
          ? ` (và ${sharedMatches.length - 1} tài khoản khác cùng mạng)`
          : "";
      const detailVi = `Trùng mạng Wi-Fi ${ip} (${input.networkLabel}) với ${first.fullName} — đội ${existingTeam?.teamName ?? ""}${extraNote}, nhưng khác thiết bị (${input.deviceLabel} ≠ ${first.deviceLabel}). Không chặn oan — đã gửi Ban tổ chức duyệt Wi-Fi chung.`;

      return {
        decision: "SHARED_WIFI_REVIEW",
        signalCode: "SHARED_IP_DIFFERENT_DEVICE",
        canonicalEmail,
        matchedRecord: first,
        headlineVi: "Ghi nhận đăng ký · Chờ Ban tổ chức duyệt Wi-Fi chung",
        detailVi,
        generatedAlert: {
          id: input.alertId,
          createdAt: input.timestampIso,
          competitionId: input.competitionId,
          competitionTitle: input.competitionTitle,
          suspectName: input.fullName,
          suspectEmail: rawEmail,
          targetTeamId: input.targetTeamId,
          targetTeamName: input.targetTeamName,
          ipAddress: ip,
          networkLabel: input.networkLabel,
          deviceLabel: input.deviceLabel,
          matchedOriginalName: first.fullName,
          matchedOriginalTeam: existingTeam?.teamName ?? "—",
          matchedDeviceLabel: first.deviceLabel,
          decision: "SHARED_WIFI_REVIEW",
          signalCode: "SHARED_IP_DIFFERENT_DEVICE",
          reasonVi: detailVi,
          status: "PENDING",
        },
      };
    }
  }

  return {
    decision: "ALLOWED",
    canonicalEmail,
    headlineVi: "Đăng ký hợp lệ",
    detailVi: `Không phát hiện trùng thiết bị hoặc email đã đăng ký trong ${input.competitionTitle}.`,
  };
}
