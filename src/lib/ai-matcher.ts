import { normalizeUniversityId } from "./anti-clone";
import { ServerDatabase } from "./server-db";
import {
  analyzeMembers,
  COMPETITION_BLUEPRINTS,
  defaultTribeForPillar,
  ROLE_PILLAR_META,
} from "./smart-matching";
import {
  AiChatIntent,
  AiMatchResponse,
  AiRecommendedCandidate,
  AiRecommendedCompetition,
  AiRecommendedTeam,
  Competition,
  CompetitionType,
  RolePillar,
} from "./types";

export interface AiChatHistoryItem {
  role: "user" | "assistant";
  content: string;
}

export interface AiMatchChatInput {
  message: string;
  preferredCompetitionId?: string;
  history?: AiChatHistoryItem[];
}

function stripVietnamese(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Boundary-safe phrase matcher on accent-stripped lowercase text so short
 * English tokens ("ai", "ui", "ba", "pm") never false-match Vietnamese words
 * like "tai chinh", "ban", or "vui".
 */
function hasToken(normalizedText: string, phrase: string): boolean {
  const escaped = escapeRegex(phrase);
  const pattern = new RegExp(`(?:^|[^a-z0-9+])${escaped}(?:$|[^a-z0-9+])`, "i");
  return pattern.test(normalizedText);
}

const LEADER_INTENT_PHRASES = [
  "doi minh thieu",
  "nhom minh thieu",
  "team minh thieu",
  "doi em thieu",
  "nhom em thieu",
  "team em thieu",
  "doi dang thieu",
  "nhom dang thieu",
  "team dang thieu",
  "doi minh can",
  "nhom minh can",
  "team minh can",
  "tuyen thanh vien",
  "tuyen them",
  "tuyen ban",
  "tuyen dong doi",
  "tim thanh vien",
  "tim nguoi lam",
  "tim ung vien",
  "tim ban lam",
  "can them ban",
  "can tim ban",
  "can 1 ban",
  "can 2 ban",
  "goi y ung vien",
  "bo sung thanh vien",
];

const COMPETITION_INTENT_PHRASES = [
  "cuoc thi nao",
  "nen thi cuoc thi",
  "nen thi gi",
  "thpt thi gi",
  "cap 3 thi gi",
  "hoc sinh cap 3 thi",
  "co cuoc thi nao",
  "goi y cuoc thi",
  "cuoc thi dang mo",
  "cuoc thi sap toi",
  "thi giai nao",
  "con mo dang ky",
  "het han chua",
];

const PILLAR_KEYWORDS: Record<RolePillar, string[]> = {
  tech: [
    "react",
    "reactjs",
    "next",
    "nextjs",
    "next.js",
    "node",
    "nodejs",
    "node.js",
    "typescript",
    "javascript",
    "python",
    "java",
    "c++",
    "cpp",
    "golang",
    "rust",
    "sql",
    "fastapi",
    "django",
    "flutter",
    "mobile",
    "web",
    "backend",
    "frontend",
    "fullstack",
    "full-stack",
    "ai",
    "ml",
    "llm",
    "rag",
    "pytorch",
    "code",
    "coding",
    "dev",
    "developer",
    "engineer",
    "lap trinh",
    "ky thuat",
    "cong nghe",
    "tech",
    "it",
    "cntt",
  ],
  design: [
    "figma",
    "ui",
    "ux",
    "ui/ux",
    "uiux",
    "design",
    "designer",
    "thiet ke",
    "slide",
    "slide deck",
    "pitch deck",
    "canva",
    "do hoa",
    "visual",
    "poster",
    "prototype",
    "branding",
    "ux writing",
    "giao dien",
  ],
  business: [
    "business",
    "kinh doanh",
    "kinh te",
    "marketing",
    "finance",
    "tai chinh",
    "chung khoan",
    "dau tu",
    "pitch",
    "pitching",
    "thuyet trinh",
    "case",
    "gtm",
    "go-to-market",
    "pricing",
    "ban hang",
    "sales",
    "chien luoc",
    "strategy",
    "startup",
    "khoi nghiep",
    "unit economics",
    "market sizing",
    "biz",
    "growth",
  ],
  product: [
    "product",
    "pm",
    "ba",
    "business analyst",
    "research",
    "nghien cuu",
    "data",
    "du lieu",
    "phan tich",
    "khao sat",
    "user research",
    "prd",
    "van hanh",
    "operations",
    "mvp",
    "quan tri san pham",
  ],
};

const SKILL_EXTRACTORS: { label: string; patterns: string[] }[] = [
  { label: "React", patterns: ["react", "reactjs"] },
  { label: "Next.js", patterns: ["next", "nextjs", "next.js"] },
  { label: "TypeScript", patterns: ["typescript", "ts"] },
  { label: "Node.js", patterns: ["node", "nodejs", "node.js"] },
  { label: "Python", patterns: ["python", "fastapi", "django"] },
  { label: "Java", patterns: ["java"] },
  { label: "C++", patterns: ["c++", "cpp"] },
  { label: "Backend", patterns: ["backend"] },
  { label: "Frontend", patterns: ["frontend"] },
  { label: "Fullstack", patterns: ["fullstack", "full-stack"] },
  { label: "AI / ML", patterns: ["ai", "ml", "llm", "rag", "pytorch"] },
  { label: "Mobile", patterns: ["flutter", "mobile", "react native"] },
  { label: "Figma", patterns: ["figma"] },
  { label: "UI/UX", patterns: ["ui/ux", "uiux", "ui", "ux", "giao dien"] },
  { label: "Pitch Deck", patterns: ["pitch deck", "slide", "slide deck", "canva"] },
  { label: "Prototype", patterns: ["prototype"] },
  { label: "Tài chính", patterns: ["tai chinh", "finance", "chung khoan", "dau tu"] },
  { label: "Marketing / GTM", patterns: ["marketing", "gtm", "go-to-market", "growth"] },
  { label: "Chiến lược / Case", patterns: ["chien luoc", "strategy", "case", "pricing"] },
  { label: "Thuyết trình / Pitch", patterns: ["pitch", "pitching", "thuyet trinh"] },
  { label: "Product / PM", patterns: ["product", "pm", "prd", "mvp"] },
  { label: "User Research", patterns: ["research", "nghien cuu", "khao sat", "user research"] },
  { label: "Data / Phân tích", patterns: ["data", "du lieu", "phan tich", "ba", "sql"] },
];

const UNIVERSITY_EXTRACTORS: { label: string; patterns: string[] }[] = [
  { label: "ĐH Bách khoa Hà Nội (HUST)", patterns: ["hust", "bach khoa ha noi", "bk hn", "bkhn"] },
  { label: "ĐH Kinh tế Quốc dân (NEU)", patterns: ["neu", "kinh te quoc dan", "ktqd"] },
  { label: "ĐH Ngoại thương (FTU)", patterns: ["ftu", "ngoai thuong"] },
  { label: "ĐH Công nghệ — ĐHQGHN (UET)", patterns: ["uet", "dh cong nghe", "dhqghn"] },
  { label: "ĐH FPT Hà Nội", patterns: ["fpt", "dh fpt"] },
  { label: "ĐH Kinh tế TP.HCM (UEH)", patterns: ["ueh", "kinh te tp.hcm", "kinh te tphcm"] },
  { label: "ĐH Bách khoa TP.HCM (HCMUT)", patterns: ["hcmut", "bach khoa tp.hcm", "bach khoa tphcm", "bkhcm"] },
  { label: "Học viện Ngân hàng (HVNH)", patterns: ["hvnh", "hoc vien ngan hang", "ngan hang"] },
  { label: "Học viện Ngoại giao (DAV)", patterns: ["dav", "ngoai giao"] },
  { label: "Học viện Tài chính (AOF)", patterns: ["aof", "hvtc", "hoc vien tai chinh"] },
  { label: "Học sinh THPT", patterns: ["thpt", "cap 3", "hoc sinh cap 3", "lop 10", "lop 11", "lop 12"] },
];

const COMPETITION_KEYWORDS: { competitionId: string; patterns: string[] }[] = [
  { competitionId: "hack-at-hustly-2026", patterns: ["hack@hustly", "hack at hustly", "hack hustly"] },
  { competitionId: "hustly-ai-sprint-02", patterns: ["ai builder sprint", "ai sprint", "sprint 02", "sprint #02"] },
  { competitionId: "vn-greentech-buildathon", patterns: ["greentech", "green tech", "buildathon", "cong nghe xanh"] },
  { competitionId: "mit-50k-vietnam", patterns: ["mit 50k", "mit $50k", "mit50k"] },
  { competitionId: "diamond-challenge-2026", patterns: ["diamond challenge", "diamond"] },
  { competitionId: "neu-business-case", patterns: ["neu business case", "business case challenge"] },
  { competitionId: "go-finance-2026", patterns: ["go finance", "gofinance", "ssc neu"] },
  { competitionId: "ptdttc-2026", patterns: ["phan tich dau tu", "ptdttc", "dau tu tai chinh"] },
  { competitionId: "csc-2026", patterns: ["corporate strategy challenge", "csc2026", "csc 2026"] },
];

function extractPillars(norm: string): RolePillar[] {
  const pillars: RolePillar[] = [];
  const order: RolePillar[] = ["tech", "design", "business", "product"];
  for (const pillar of order) {
    if (PILLAR_KEYWORDS[pillar].some((kw) => hasToken(norm, kw))) {
      pillars.push(pillar);
    }
  }
  return pillars;
}

function extractSkills(norm: string): string[] {
  const found: string[] = [];
  for (const item of SKILL_EXTRACTORS) {
    if (item.patterns.some((p) => hasToken(norm, p))) {
      found.push(item.label);
    }
  }
  return found.slice(0, 6);
}

function extractUniversity(norm: string): { university?: string; isHighSchool: boolean } {
  const isHighSchool = ["thpt", "cap 3", "hoc sinh cap 3", "lop 10", "lop 11", "lop 12", "high school"].some(
    (kw) => hasToken(norm, kw)
  );
  for (const entry of UNIVERSITY_EXTRACTORS) {
    if (entry.patterns.some((p) => hasToken(norm, p))) {
      return {
        university: entry.label,
        isHighSchool: isHighSchool || entry.label === "Học sinh THPT",
      };
    }
  }
  return { university: isHighSchool ? "Học sinh THPT" : undefined, isHighSchool };
}

function extractCompetitionType(norm: string): CompetitionType | undefined {
  if (hasToken(norm, "hackathon") || hasToken(norm, "buildathon") || hasToken(norm, "sprint")) {
    return "hackathon";
  }
  if (hasToken(norm, "case") || hasToken(norm, "giai tinh huong") || hasToken(norm, "case study")) {
    return "case";
  }
  if (hasToken(norm, "pitch") || hasToken(norm, "khoi nghiep") || hasToken(norm, "startup")) {
    return "pitch";
  }
  if (hasToken(norm, "research") || hasToken(norm, "nghien cuu") || hasToken(norm, "bai viet hoc thuat")) {
    return "research";
  }
  return undefined;
}

function extractCompetitionId(
  norm: string,
  competitions: Competition[]
): string | undefined {
  for (const entry of COMPETITION_KEYWORDS) {
    if (entry.patterns.some((p) => hasToken(norm, p))) {
      if (competitions.some((c) => c.id === entry.competitionId)) {
        return entry.competitionId;
      }
    }
  }
  return undefined;
}

function detectIntent(
  currentNorm: string,
  mentionedEndedComp: boolean
): AiChatIntent {
  if (LEADER_INTENT_PHRASES.some((p) => hasToken(currentNorm, p))) {
    return "leader_find_candidate";
  }
  const asksToJoinTeam = [
    "tim doi",
    "xin vao doi",
    "ghep doi",
    "tim team",
    "vao team",
    "di 1 minh",
    "di mot minh",
    "chua co doi",
  ].some((p) => hasToken(currentNorm, p));

  if (
    mentionedEndedComp ||
    (!asksToJoinTeam &&
      COMPETITION_INTENT_PHRASES.some((p) => hasToken(currentNorm, p)))
  ) {
    return "find_competition";
  }
  return "solo_find_team";
}

function formatPillarList(pillars: RolePillar[]): string {
  return pillars.map((p) => ROLE_PILLAR_META[p].short).join(", ");
}

export function runAiMatchChat(
  input: AiMatchChatInput,
  db: ServerDatabase,
  competitions: Competition[]
): AiMatchResponse {
  const currentNorm = stripVietnamese(input.message);
  const recentUserTexts = (input.history ?? [])
    .filter((h) => h.role === "user" && typeof h.content === "string")
    .slice(-4)
    .map((h) => stripVietnamese(h.content));
  const combinedNorm = [...recentUserTexts, currentNorm].join(" ");

  const currentCompId = extractCompetitionId(currentNorm, competitions);
  const currentCompObj = currentCompId
    ? competitions.find((c) => c.id === currentCompId)
    : undefined;
  const currentCompType = extractCompetitionType(currentNorm);

  const historyCompId = extractCompetitionId(
    recentUserTexts.join(" "),
    competitions
  );
  const activeHistoryCompId = historyCompId
    ? competitions.find(
        (c) =>
          c.id === historyCompId &&
          c.status !== "ended" &&
          (!currentCompType || c.type === currentCompType)
      )?.id
    : undefined;

  const preferredValid =
    input.preferredCompetitionId &&
    competitions.some((c) => c.id === input.preferredCompetitionId)
      ? input.preferredCompetitionId
      : undefined;

  const detectedCompId = currentCompId ?? preferredValid ?? activeHistoryCompId;
  const detectedCompObj = detectedCompId
    ? competitions.find((c) => c.id === detectedCompId)
    : undefined;
  const mentionedEndedComp = currentCompObj?.status === "ended";

  const intent = detectIntent(currentNorm, mentionedEndedComp);

  const currentPillars = extractPillars(currentNorm);
  const rolePillars =
    currentPillars.length > 0 ? currentPillars : extractPillars(combinedNorm);

  const currentSkills = extractSkills(currentNorm);
  const skills =
    currentSkills.length > 0 ? currentSkills : extractSkills(combinedNorm);

  // Resolve university & THPT strictly from newest to oldest user turn so a newer
  // school/THPT cue overrides earlier turns cleanly without stale cross-turn leakage.
  const newestToOldestUserTurns = [
    currentNorm,
    ...[...recentUserTexts].reverse(),
  ];
  let university: string | undefined;
  let isHighSchool = false;
  for (const turnNorm of newestToOldestUserTurns) {
    const extracted = extractUniversity(turnNorm);
    if (extracted.university || extracted.isHighSchool) {
      isHighSchool = extracted.isHighSchool;
      university =
        extracted.university ??
        (extracted.isHighSchool ? "Học sinh THPT" : undefined);
      break;
    }
  }

  const competitionType =
    currentCompType ??
    (detectedCompObj && detectedCompObj.status !== "ended"
      ? detectedCompObj.type
      : undefined) ??
    extractCompetitionType(combinedNorm);

  const compById = new Map<string, Competition>(
    competitions.map((c) => [c.id, c])
  );

  // 1. Score & rank open teams in ACTIVE competitions (status !== "ended")
  const activeOpenTeams = db.teams.filter((t) => {
    const comp = compById.get(t.competitionId);
    return Boolean(comp && comp.status !== "ended" && t.members.length < t.maxSize);
  });

  const scoredTeams: { rec: AiRecommendedTeam; offBlueprint: boolean }[] = [];

  for (const team of activeOpenTeams) {
    const comp = compById.get(team.competitionId);
    if (!comp) continue;

    const currentAnalysis = analyzeMembers(team.members, comp.type);
    const blueprint =
      COMPETITION_BLUEPRINTS[comp.type] ?? COMPETITION_BLUEPRINTS.hackathon;
    const missingRoles: RolePillar[] = [
      ...currentAnalysis.criticalGaps,
      ...currentAnalysis.secondaryGaps,
    ];
    const leaderName =
      team.members.find((m) => m.isLeader)?.name ??
      team.members[0]?.name ??
      "Trưởng nhóm";

    let bestScore = 50;
    let bestProjected = currentAnalysis.balanceScore;
    let bestDelta = 0;
    let bestOffBlueprint = false;
    let bestReasonVi =
      missingRoles.length > 0
        ? `Đội đang thiếu ${formatPillarList(missingRoles)} cho ${comp.title}.`
        : `Đội còn ${team.maxSize - team.members.length} vị trí trống tại ${comp.title}.`;

    if (rolePillars.length > 0) {
      let initialized = false;
      for (const pillar of rolePillars) {
        const synthetic = {
          rolePillar: pillar,
          tribe: defaultTribeForPillar(pillar),
        };
        const projected = analyzeMembers(
          [...team.members, synthetic],
          comp.type
        );
        const offBlueprint = blueprint.target[pillar] === 0;
        const rawDelta = projected.balanceScore - currentAnalysis.balanceScore;
        const balanceDelta = offBlueprint ? Math.min(0, rawDelta) : rawDelta;
        const projectedBalance = offBlueprint
          ? Math.min(currentAnalysis.balanceScore, projected.balanceScore)
          : projected.balanceScore;

        const fillsCritical =
          !offBlueprint && currentAnalysis.criticalGaps.includes(pillar);
        const fillsSecondary =
          !offBlueprint && currentAnalysis.secondaryGaps.includes(pillar);

        let score = 55;
        if (fillsCritical) score += 32;
        else if (fillsSecondary) score += 18;
        else if (offBlueprint) score -= 25;

        if (detectedCompId && !mentionedEndedComp && team.competitionId === detectedCompId) {
          score += 15;
        } else if (competitionType && comp.type === competitionType) {
          score += 10;
        }
        if (balanceDelta > 0) {
          score += Math.min(8, Math.round(balanceDelta / 4));
        }
        if (
          university &&
          !team.members.some(
            (m) => m.universityId === normalizeUniversityId(university)
          )
        ) {
          score += 2;
        }
        score = Math.max(45, Math.min(98, score));

        const pillarLabel = ROLE_PILLAR_META[pillar].short;
        let reasonVi = `Có thể đồng hành cùng ${team.name} ở mảng ${pillarLabel}.`;
        if (fillsCritical) {
          reasonVi = `Bù trực tiếp lỗ hổng cốt lõi ${pillarLabel} (độ cân bằng ${currentAnalysis.balanceScore}% → ${projectedBalance}%${balanceDelta > 0 ? `, +${balanceDelta}%` : ""}).`;
        } else if (fillsSecondary) {
          reasonVi = `Bổ sung mảnh ghép ${pillarLabel} còn thiếu giúp đội tiến gần 100% cân bằng (${currentAnalysis.balanceScore}% → ${projectedBalance}%).`;
        } else if (offBlueprint) {
          reasonVi = `Mảng ${pillarLabel} nằm ngoài khung ưu tiên của ${blueprint.labelVi}.`;
        }

        if (
          !initialized ||
          score > bestScore ||
          (score === bestScore && balanceDelta > bestDelta)
        ) {
          initialized = true;
          bestScore = score;
          bestProjected = projectedBalance;
          bestDelta = balanceDelta;
          bestOffBlueprint = offBlueprint;
          bestReasonVi = reasonVi;
        }
      }
    } else {
      let score = 60;
      if (detectedCompId && !mentionedEndedComp && team.competitionId === detectedCompId) {
        score += 22;
      } else if (competitionType && comp.type === competitionType) {
        score += 14;
      }
      if (missingRoles.length > 0) score += 8;
      bestScore = Math.max(45, Math.min(94, score));
    }

    scoredTeams.push({
      offBlueprint: bestOffBlueprint,
      rec: {
        teamId: team.id,
        teamName: team.name,
        competitionId: comp.id,
        competitionSlug: comp.slug,
        competitionTitle: comp.title,
        competitionStatus: comp.status,
        competitionType: comp.type,
        leaderName,
        currentMembersCount: team.members.length,
        maxSize: team.maxSize,
        currentBalance: currentAnalysis.balanceScore,
        projectedBalance: bestProjected,
        balanceDelta: bestDelta,
        matchScore: bestScore,
        missingRoles,
        reasonVi: bestReasonVi,
      },
    });
  }

  scoredTeams.sort(
    (a, b) =>
      Number(a.offBlueprint) - Number(b.offBlueprint) ||
      b.rec.matchScore - a.rec.matchScore ||
      b.rec.balanceDelta - a.rec.balanceDelta ||
      a.rec.currentBalance - b.rec.currentBalance ||
      a.rec.teamId.localeCompare(b.rec.teamId)
  );

  const highMatchNonOffBlueprint = scoredTeams.filter(
    (item) => !item.offBlueprint && item.rec.matchScore >= 70
  );
  const filteredTeams =
    highMatchNonOffBlueprint.length >= 2
      ? scoredTeams.filter((item) => !item.offBlueprint)
      : scoredTeams;
  const recommendedTeams: AiRecommendedTeam[] =
    intent === "leader_find_candidate"
      ? []
      : filteredTeams.slice(0, 4).map((x) => x.rec);

  // 2. Score & rank available candidates (for leader_find_candidate)
  const takenIds = new Set<string>();
  const takenNameUni = new Set<string>();
  for (const team of db.teams) {
    for (const m of team.members) {
      takenIds.add(m.id);
      takenNameUni.add(`${m.name.trim().toLowerCase()}::${m.universityId}`);
    }
  }

  const availableCandidates = db.candidates.filter(
    (c) =>
      !takenIds.has(c.id) &&
      !takenNameUni.has(`${c.name.trim().toLowerCase()}::${c.universityId}`)
  );

  const recommendedCandidates: AiRecommendedCandidate[] =
    intent === "leader_find_candidate"
      ? availableCandidates
          .map((cand) => {
            let score = 55;
            const matchesPillar = rolePillars.includes(cand.rolePillar);
            if (matchesPillar) score += 30;

            const candSkillNorm = stripVietnamese(
              `${cand.roleTitle} ${cand.skills.join(" ")} ${cand.bioVi}`
            );
            const matchedSkills = skills.filter((sk) =>
              hasToken(candSkillNorm, stripVietnamese(sk))
            );
            score += Math.min(12, matchedSkills.length * 6);

            if (
              university &&
              cand.universityId === normalizeUniversityId(university)
            ) {
              score += 6;
            }
            if (cand.pastCompetitions >= 4) score += 5;

            score = Math.max(48, Math.min(98, score));
            const pillarLabel = ROLE_PILLAR_META[cand.rolePillar].short;
            const reasonVi = matchesPillar
              ? `Đúng mảng ${pillarLabel} đội đang cần (${cand.roleTitle}, đã thi ${cand.pastCompetitions} cuộc thi).`
              : `Ứng viên tự do nổi bật ở mảng ${pillarLabel} (${cand.skills.slice(0, 2).join(", ")}, đã thi ${cand.pastCompetitions} cuộc thi).`;

            return {
              id: cand.id,
              name: cand.name,
              initials: cand.initials,
              rolePillar: cand.rolePillar,
              roleTitle: cand.roleTitle,
              university: cand.university,
              skills: cand.skills,
              tribe: cand.tribe,
              bioVi: cand.bioVi,
              pastCompetitions: cand.pastCompetitions,
              matchScore: score,
              reasonVi,
            };
          })
          .sort(
            (a, b) =>
              b.matchScore - a.matchScore ||
              b.pastCompetitions - a.pastCompetitions ||
              a.id.localeCompare(b.id)
          )
          .slice(0, 4)
      : [];

  // 3. Score & rank ACTIVE competitions (status !== "ended")
  const activeCompetitions = competitions.filter((c) => c.status !== "ended");
  const recommendedCompetitions: AiRecommendedCompetition[] = activeCompetitions
    .map((comp) => {
      let score = 50;
      const reasons: string[] = [];

      if (isHighSchool && comp.id === "diamond-challenge-2026") {
        score += 45;
        reasons.push("Dành riêng cho học sinh THPT với giải thưởng quốc tế");
      }
      if (detectedCompId && !mentionedEndedComp && comp.id === detectedCompId) {
        score += 35;
        reasons.push("Đúng cuộc thi bạn đang quan tâm");
      }
      if (competitionType && comp.type === competitionType) {
        score += 22;
        reasons.push(`Đúng thể loại ${COMPETITION_BLUEPRINTS[comp.type].labelVi}`);
      } else if (mentionedEndedComp && detectedCompObj && comp.type === detectedCompObj.type) {
        score += 24;
        reasons.push(`Cùng thể loại ${COMPETITION_BLUEPRINTS[comp.type].labelVi} và hiện đang mở`);
      }

      if (rolePillars.includes("tech") && comp.type === "hackathon") {
        score += 14;
        reasons.push("Phù hợp thế mạnh lập trình / làm sản phẩm thực chiến");
      }
      if (rolePillars.includes("business") && (comp.type === "case" || comp.type === "pitch")) {
        score += 14;
        reasons.push("Phù hợp thế mạnh kinh doanh / chiến lược / thuyết trình");
      }
      if (rolePillars.includes("design") && comp.hostMode === "hosted") {
        score += 10;
        reasons.push("Nhiều đội đang tìm gấp thành viên UI/UX & Pitch Deck");
      }
      if (comp.hostMode === "hosted" && comp.status !== "upcoming") {
        score += 6;
        if (reasons.length === 0) {
          reasons.push("Cuộc thi hustly buddy — đăng ký và nộp bài trực tiếp trên nền tảng");
        }
      }

      const openTeamCount = activeOpenTeams.filter(
        (t) => t.competitionId === comp.id
      ).length;
      if (openTeamCount > 0 && reasons.length < 2) {
        reasons.push(`Hiện có ${openTeamCount} đội đang tuyển thành viên`);
      }

      const reasonVi =
        reasons.length > 0
          ? `${reasons.slice(0, 2).join(" · ")}.`
          : `Hạn nộp ${comp.deadline} · giải thưởng ${comp.prizePool}.`;

      return {
        score,
        item: {
          id: comp.id,
          slug: comp.slug,
          title: comp.title,
          organizer: comp.organizer,
          status: comp.status,
          hostMode: comp.hostMode,
          type: comp.type,
          deadline: comp.deadline,
          prizePool: comp.prizePool,
          reasonVi,
        },
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, intent === "find_competition" ? 4 : 3)
    .map((x) => x.item);

  // 4. Craft concise, natural Vietnamese reply & follow-up chips
  let replyVi = "";
  let followUpSuggestions: string[] = [];

  if (mentionedEndedComp && detectedCompObj) {
    const topAlt = recommendedCompetitions[0];
    replyVi = `${detectedCompObj.title} đã kết thúc (${detectedCompObj.timeline}, hạn nộp ${detectedCompObj.deadline}) nên cổng đăng ký và ghép đội đã đóng. Hiện có ${recommendedCompetitions.length} cuộc thi đang mở rất phù hợp thay thế — nổi bật là ${topAlt?.title ?? "NEU Business Case Challenge 2026"}${recommendedTeams[0] ? ` (đội ${recommendedTeams[0].teamName} của trưởng nhóm ${recommendedTeams[0].leaderName} cũng đang mở tuyển)` : ""}.`;
    followUpSuggestions = [
      "Mình làm Business / Tài chính, tìm đội NEU Business Case",
      "Gợi ý các cuộc thi đang mở tháng này",
      "Mình đi 1 mình, làm Design Figma tìm đội Hackathon",
    ];
  } else if (intent === "leader_find_candidate") {
    const pillarSummary =
      rolePillars.length > 0
        ? formatPillarList(rolePillars)
        : "các mảng kỹ năng đội bạn cần";
    if (recommendedCandidates.length > 0) {
      const topCand = recommendedCandidates[0];
      replyVi = `Mình tìm thấy ${recommendedCandidates.length} ứng viên tự do đang sẵn sàng cho mảng ${pillarSummary}. Nổi bật nhất là ${topCand.name} (${topCand.roleTitle} · ${topCand.university}, độ hợp ${topCand.matchScore}%). Bạn có thể mời trực tiếp vào đội từ tab Quản lý đội của tôi.`;
    } else {
      replyVi =
        "Hiện tại các ứng viên tự do trong danh sách đều đã tham gia đội khác. Bạn có thể đăng tin tuyển ngay trong Chat tổng của cuộc thi để các bạn đi 1 mình chủ động gửi đơn xin gia nhập nhé.";
    }
    followUpSuggestions = [
      "Tìm ứng viên làm UI/UX Figma & Pitch Deck",
      "Tìm bạn chuyên Business / GTM có kinh nghiệm pitch",
      "Tìm lập trình viên AI / Fullstack cho Hackathon",
    ];
  } else if (intent === "find_competition") {
    const topComp = recommendedCompetitions[0];
    if (isHighSchool) {
      replyVi = `Với học sinh THPT, lựa chọn sáng giá nhất đang mở là ${topComp?.title ?? "The Diamond Challenge 2026–2027"} (${topComp?.prizePool ?? "$100,000+"}, hạn ${topComp?.deadline ?? "15/01/2027"}). Bạn có thể vào thẳng Chat tổng của cuộc thi này để rủ các bạn cấp 3 khác lập đội ngay!`;
    } else {
      const topTeamNote = recommendedTeams[0]
        ? ` Nếu muốn ghép đội ngay, đội ${recommendedTeams[0].teamName} (trưởng nhóm ${recommendedTeams[0].leaderName}) cũng đang mở tuyển.`
        : "";
      replyVi = `Mình đã lọc ${recommendedCompetitions.length} cuộc thi đang mở phù hợp nhất cho bạn — nổi bật là ${topComp?.title ?? "HACK@HUSTLY 2026"} (hạn ${topComp?.deadline ?? "sắp tới"}).${topTeamNote}`;
    }
    followUpSuggestions = [
      "Mình làm React + Next.js, gợi ý đội Hackathon đang thiếu Tech",
      "Mình học kinh tế muốn ghép đội Case hoặc Startup Pitch",
      "Mình làm UI/UX Figma, tìm đội bù kỹ năng ngay",
    ];
  } else {
    // solo_find_team
    if (recommendedTeams.length > 0) {
      const top = recommendedTeams[0];
      const profileParts: string[] = [];
      if (rolePillars.length > 0) {
        profileParts.push(`thế mạnh ${formatPillarList(rolePillars)}`);
      }
      if (university) {
        profileParts.push(university);
      }
      const profileIntro =
        profileParts.length > 0
          ? `Dựa trên ${profileParts.join(" · ")}, `
          : "";
      const deltaText =
        top.balanceDelta > 0
          ? ` — giúp nâng độ cân bằng đội lên ${top.projectedBalance}% (+${top.balanceDelta}%)`
          : "";
      replyVi = `${profileIntro}đội hợp nhất với bạn hiện tại là ${top.teamName} (${top.competitionTitle}, độ hợp ${top.matchScore}%${deltaText}). Bạn có thể bấm Xin gia nhập ngay bên dưới để gửi đơn tới trưởng nhóm ${top.leaderName} duyệt.`;
    } else {
      replyVi =
        "Hiện chưa có đội mở tuyển trùng khớp hoàn toàn, nhưng bạn có thể đăng hồ sơ cá nhân hoặc nhắn vào Chat tổng của cuộc thi bạn thích để các đội chủ động liên hệ nhé.";
    }
    followUpSuggestions =
      rolePillars.includes("tech")
        ? [
            "Đội nào thi Pitch / Startup đang thiếu Tech?",
            "Mình học HUST/UET, nên thi cuộc thi nào tháng này?",
            "Đội mình đang thiếu bạn Design Figma & Pitch Deck",
          ]
        : rolePillars.includes("design")
          ? [
              "Đội nào thi Case Competition đang cần làm slide?",
              "Mình có thể làm cả UI/UX lẫn Product, đội nào hợp nhất?",
              "Gợi ý các cuộc thi đang mở có nhiều đội thiếu Design",
            ]
          : [
              "Mình làm UI/UX Figma ở FPT, tìm đội Hackathon",
              "Mình học Kinh tế NEU, muốn ghép đội Business Case",
              "Mình học cấp 3 THPT thì nên thi cuộc thi nào?",
            ];
  }

  return {
    replyVi,
    detectedProfile: {
      intent,
      rolePillars,
      skills,
      ...(university ? { university } : {}),
      ...(competitionType ? { competitionType } : {}),
      ...(detectedCompId ? { competitionId: detectedCompId } : {}),
      ...(isHighSchool ? { isHighSchool: true } : {}),
    },
    recommendedTeams,
    recommendedCandidates,
    recommendedCompetitions,
    followUpSuggestions: followUpSuggestions.slice(0, 3),
  };
}
