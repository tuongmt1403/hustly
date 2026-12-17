"use client";

import {
  type FormEvent,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  INITIAL_COMPETITIONS,
  TRIBES,
  UNIVERSITIES_LIST,
} from "@/lib/mock-data";
import {
  analyzeMembers,
  COMPETITION_BLUEPRINTS,
  defaultTribeForPillar,
  rankCandidatesForTeam,
  ROLE_PILLAR_META,
} from "@/lib/smart-matching";
import { useOrganizerSummary } from "@/lib/store";
import {
  Competition,
  AiMatchResponse,
  AiRecommendedTeam,
  Candidate,
  CompetitionStatus,
  CompetitionType,
  JoinRequest,
  RolePillar,
  Team,
  TribeId,
} from "@/lib/types";

interface ParticipantSession {
  email: string;
  fullName: string;
  teamId: string;
  teamName: string;
  competitionId: string;
}

interface SoloApplicantStoredProfile {
  name: string;
  email: string;
  university: string;
  customUniversity: string;
  rolePillar: RolePillar;
  roleTitle: string;
  skills: string;
  tribe: TribeId;
}

interface SentJoinRequestRecord {
  id: string;
  teamId: string;
  teamName: string;
  leaderName: string;
  competitionTitle: string;
  createdAt: string;
}

interface AiChatBubble {
  id: string;
  role: "user" | "assistant";
  content: string;
  data?: AiMatchResponse;
}

interface ApplyModalTarget {
  team: Team;
  leaderName: string;
  competitionTitle: string;
  aiPrefill?: {
    rolePillar?: RolePillar;
    skills?: string[];
    university?: string;
  };
}

const OTHER_UNIVERSITY_LABEL = "Trường đại học / đơn vị khác";
const SOLO_PROFILE_STORAGE_KEY = "hustly_solo_applicant_profile";
const MY_JOIN_REQUESTS_STORAGE_KEY = "hustly_my_join_requests";

const CLEAN_SELECT_STYLE = {
  appearance: "none" as const,
  WebkitAppearance: "none" as const,
  MozAppearance: "none" as const,
  backgroundImage: "none",
};

const PILLARS: RolePillar[] = ["tech", "design", "business", "product"];
const TRIBE_ORDER: TribeId[] = ["ocea", "ferno", "jade", "aura"];
const COMP_TYPES: { id: CompetitionType; label: string }[] = [
  { id: "hackathon", label: "Hackathon" },
  { id: "case", label: "Case Competition" },
  { id: "pitch", label: "Startup Pitch" },
  { id: "research", label: "Research / Paper" },
];

const AI_STARTER_PROMPTS = [
  "Mình đi 1 mình, làm UI/UX Figma ở FPT muốn tìm đội thi Hackathon",
  "Mình học NEU chuyên Business & Pitch, tìm đội giải tình huống",
  "Mình code Next.js & AI ở HUST, có đội nào đang thiếu Tech không?",
  "Mình học sinh THPT muốn tìm cuộc thi phù hợp",
];

const DEMO_LEADER_PRESETS: Record<
  string,
  { email: string; label: string; competitionId: string }
> = {
  "team-orbit-zero": {
    email: "minhan.dev@gmail.com",
    label: "Trưởng nhóm OrbitZero",
    competitionId: "hack-at-hustly-2026",
  },
  "team-nova-biz": {
    email: "hoangminh.neu@gmail.com",
    label: "Trưởng nhóm NovaCase",
    competitionId: "neu-business-case",
  },
};

const TRIBE_DARK_STYLE: Record<
  TribeId,
  {
    pill: string;
    avatarBg: string;
    avatarRing: string;
    avatarText: string;
    border: string;
    dot: string;
  }
> = {
  ocea: {
    pill: "bg-sky-500/15 text-sky-200 border-sky-400/35",
    avatarBg: "bg-sky-500/20",
    avatarRing: "ring-sky-400/50",
    avatarText: "text-sky-200",
    border: "border-sky-400/55",
    dot: "#38BDF8",
  },
  ferno: {
    pill: "bg-orange-500/15 text-orange-200 border-orange-400/35",
    avatarBg: "bg-orange-500/20",
    avatarRing: "ring-orange-400/50",
    avatarText: "text-orange-200",
    border: "border-orange-400/55",
    dot: "#FB923C",
  },
  jade: {
    pill: "bg-emerald-500/15 text-emerald-200 border-emerald-400/35",
    avatarBg: "bg-emerald-500/20",
    avatarRing: "ring-emerald-400/50",
    avatarText: "text-emerald-200",
    border: "border-emerald-400/55",
    dot: "#34D399",
  },
  aura: {
    pill: "bg-purple-500/15 text-purple-200 border-purple-400/35",
    avatarBg: "bg-purple-500/20",
    avatarRing: "ring-purple-400/50",
    avatarText: "text-purple-200",
    border: "border-purple-400/55",
    dot: "#C084FC",
  },
};

const PILLAR_ICON_DARK: Record<RolePillar, string> = {
  tech: "bg-indigo-500/20 text-indigo-300",
  design: "bg-purple-500/20 text-purple-300",
  business: "bg-amber-500/20 text-amber-300",
  product: "bg-emerald-500/20 text-emerald-300",
};

const STATUS_BADGE_MAP: Record<
  CompetitionStatus,
  { label: string; className: string }
> = {
  ongoing: {
    label: "Đang diễn ra",
    className: "border-emerald-500/35 bg-emerald-500/15 text-emerald-200",
  },
  open: {
    label: "Đang mở",
    className: "border-emerald-500/35 bg-emerald-500/15 text-emerald-200",
  },
  upcoming: {
    label: "Sắp mở",
    className: "border-amber-500/35 bg-amber-500/15 text-amber-200",
  },
  ended: {
    label: "Đã kết thúc",
    className: "border-[#3C4357] bg-[#2B303E] text-[#C6CCE0]",
  },
};

function getMonogram(label: string): string {
  const cleaned = label.trim();
  if (!cleaned) return "HS";
  const caps = cleaned.match(/[A-ZÀ-Ỹ]/g);
  if (caps && caps.length >= 2) {
    return `${caps[0]}${caps[1]}`;
  }
  const parts = cleaned.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}

function getLeaderName(team: Team): string {
  return (
    team.members.find((m) => m.isLeader)?.name ??
    team.members[0]?.name ??
    "Trưởng nhóm"
  );
}

function formatShortTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function shortCompetitionLabel(title: string): string {
  if (title.length <= 26) return title;
  if (title.includes("MIT $50K")) return "MIT $50K Vietnam";
  if (title.includes("Diamond Challenge")) return "Diamond Challenge";
  if (title.includes("NEU Business Case")) return "NEU Business Case";
  if (title.includes("GreenTech")) return "VN GreenTech";
  if (title.includes("AI Builder Sprint")) return "AI Builder Sprint #02";
  return `${title.slice(0, 24)}…`;
}

function resolveUniversityField(
  rawUni?: string
): { university: string; customUniversity: string } {
  if (!rawUni || !rawUni.trim()) {
    return { university: UNIVERSITIES_LIST[0], customUniversity: "" };
  }
  const exact = UNIVERSITIES_LIST.find(
    (u) => u.toLowerCase() === rawUni.trim().toLowerCase()
  );
  if (exact) {
    return { university: exact, customUniversity: "" };
  }
  return {
    university: OTHER_UNIVERSITY_LABEL,
    customUniversity: rawUni.trim(),
  };
}

function PillarIcon({
  pillar,
  className = "h-4 w-4",
}: {
  pillar: RolePillar;
  className?: string;
}) {
  switch (pillar) {
    case "tech":
      return (
        <svg
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <polyline points="6.5 6 2.5 10 6.5 14" />
          <polyline points="13.5 6 17.5 10 13.5 14" />
          <line x1="11.5" y1="4.5" x2="8.5" y2="15.5" />
        </svg>
      );
    case "design":
      return (
        <svg
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <path d="M12.5 3.5l4 4-8.5 8.5H4v-4l8.5-8.5z" />
          <path d="M10.5 5.5l4 4" />
        </svg>
      );
    case "business":
      return (
        <svg
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <path d="M3 16h14" />
          <path d="M5 13l3.5-4 3 2.5L16 6" />
          <polyline points="13 6 16 6 16 9" />
        </svg>
      );
    case "product":
      return (
        <svg
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <polygon points="10 2.5 17.5 6.5 10 10.5 2.5 6.5 10 2.5" />
          <polyline points="2.5 10.5 10 14.5 17.5 10.5" />
          <polyline points="2.5 14 10 18 17.5 14" />
        </svg>
      );
  }
}

function BalanceRingGauge({
  score,
  status,
}: {
  score: number;
  status: "balanced" | "warning" | "critical";
}) {
  const clamped = Math.max(0, Math.min(100, score));
  const size = 104;
  const strokeWidth = 8.5;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    status === "balanced"
      ? "#10B981"
      : status === "warning"
        ? "#F59E0B"
        : "#F43F5E";

  return (
    <div
      className="relative flex h-[104px] w-[104px] shrink-0 items-center justify-center"
      role="img"
      aria-label={`Điểm cân bằng đội hình ${clamped}%`}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#262B38"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{
            transition: "stroke-dashoffset 450ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        />
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-display text-[24px] font-bold leading-none tracking-tight text-white tabular-nums">
          {clamped}%
        </span>
        <span className="mt-1 text-[11px] font-medium text-[#9BA3B8]">
          cân bằng
        </span>
      </div>
    </div>
  );
}

const INITIAL_AI_MESSAGES: AiChatBubble[] = [
  {
    id: "ai-welcome",
    role: "assistant",
    content:
      "Chào bạn! Hãy kể ngắn gọn mảng kỹ năng, công cụ quen dùng, trường học hoặc cuộc thi bạn quan tâm. Mình sẽ quét tất cả các đội đang mở tuyển trên hustly.space để chấm độ phù hợp, dự đoán mức tăng cân bằng đội hình và chỉ rõ Trưởng nhóm nào sẽ duyệt đơn cho bạn. Nếu bạn là trưởng nhóm, bạn cũng có thể hỏi mình tìm ứng viên bù mảng đang thiếu!",
  },
];

function SmartMatchingContent() {
  const searchParams = useSearchParams();
  const isDemoMode = searchParams.get("demo") === "1";
  const initialTeamParam = searchParams.get("team");
  const initialCompParam = searchParams.get("competition");
  const initialTabParam = searchParams.get("tab");
  const { authenticated: isOrganizer } = useOrganizerSummary();

  const validInitialComp = initialCompParam;

  const explicitInitialTab: "ai" | "teams" | "leader" | null =
    initialTabParam === "ai" ||
    initialTabParam === "teams" ||
    initialTabParam === "leader"
      ? initialTabParam
      : null;

  const [mode, setMode] = useState<"ai" | "teams" | "leader">(
    explicitInitialTab ?? "ai"
  );
  const [teams, setTeams] = useState<Team[]>([]);
  const [competitionCatalog, setCompetitionCatalog] =
    useState<Competition[]>(INITIAL_COMPETITIONS);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [joinRequests, setJoinRequests] = useState<JoinRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [teamId, setTeamId] = useState("");
  const [compOverride, setCompOverride] = useState<CompetitionType | null>(
    null
  );
  const [onlyGaps, setOnlyGaps] = useState(false);
  const [showTribesGuide, setShowTribesGuide] = useState(false);

  // Tab 1: AI Matchmaker Chat state
  const [aiMessages, setAiMessages] =
    useState<AiChatBubble[]>(INITIAL_AI_MESSAGES);
  const [aiInput, setAiInput] = useState("");
  const [aiPreferredCompId, setAiPreferredCompId] = useState<string>(
    validInitialComp ?? ""
  );
  const [aiSending, setAiSending] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const aiEndRef = useRef<HTMLDivElement | null>(null);

  // Tab 2: Recruiting Teams filter state
  const [teamsCompFilter, setTeamsCompFilter] = useState<string>(
    validInitialComp ?? "all"
  );
  const [teamsRoleFilter, setTeamsRoleFilter] = useState<"all" | RolePillar>(
    "all"
  );

  // Persistent Sent Applications & Solo Applicant Profile
  const [mySentRequests, setMySentRequests] = useState<SentJoinRequestRecord[]>(
    []
  );
  const [savedApplicant, setSavedApplicant] =
    useState<SoloApplicantStoredProfile>({
      name: "",
      email: "",
      university: UNIVERSITIES_LIST[0],
      customUniversity: "",
      rolePillar: "design",
      roleTitle: "",
      skills: "",
      tribe: "jade",
    });

  // Shared Apply Modal state
  const [applyModal, setApplyModal] = useState<ApplyModalTarget | null>(null);
  const [applyName, setApplyName] = useState("");
  const [applyEmail, setApplyEmail] = useState("");
  const [applyUni, setApplyUni] = useState(UNIVERSITIES_LIST[0]);
  const [applyCustomUni, setApplyCustomUni] = useState("");
  const [applyPillar, setApplyPillar] = useState<RolePillar>("design");
  const [applyRoleTitle, setApplyRoleTitle] = useState("");
  const [applySkills, setApplySkills] = useState("");
  const [applyTribe, setApplyTribe] = useState<TribeId>("jade");
  const [applyNote, setApplyNote] = useState("");
  const [applyBusy, setApplyBusy] = useState(false);
  const [applyError, setApplyError] = useState<string | null>(null);

  // Candidate Profile Modal state
  const [showSoloProfileModal, setShowSoloProfileModal] = useState(false);
  const [soloName, setSoloName] = useState("");
  const [soloEmail, setSoloEmail] = useState("");
  const [soloUni, setSoloUni] = useState(UNIVERSITIES_LIST[0]);
  const [soloCustomUni, setSoloCustomUni] = useState("");
  const [soloPillar, setSoloPillar] = useState<RolePillar>("design");
  const [soloRoleTitle, setSoloRoleTitle] = useState("");
  const [soloSkills, setSoloSkills] = useState("");
  const [soloTribe, setSoloTribe] = useState<TribeId>("jade");
  const [soloBio, setSoloBio] = useState("");
  const [soloPast, setSoloPast] = useState("1");
  const [soloBusy, setSoloBusy] = useState(false);
  const [soloError, setSoloError] = useState<string | null>(null);

  // Leader session & actions state
  const [busyId, setBusyId] = useState<string | null>(null);
  const [participant, setParticipant] = useState<ParticipantSession | null>(
    null
  );
  const [authEmail, setAuthEmail] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [toast, setToast] = useState<{
    kind: "ok" | "err";
    text: string;
  } | null>(null);

  // Create team modal state
  const [showCreateTeam, setShowCreateTeam] = useState(false);
  const [createBusy, setCreateBusy] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [newTeamName, setNewTeamName] = useState("");
  const [newLeaderName, setNewLeaderName] = useState("");
  const [newLeaderEmail, setNewLeaderEmail] = useState("");
  const [newUni, setNewUni] = useState(UNIVERSITIES_LIST[0]);
  const [newCustomUni, setNewCustomUni] = useState("");
  const [newCompType, setNewCompType] = useState<CompetitionType>("hackathon");
  const [newCompetitionId, setNewCompetitionId] = useState(
    validInitialComp ?? ""
  );
  const [newPillar, setNewPillar] = useState<RolePillar>("tech");
  const [newRoleTitle, setNewRoleTitle] = useState("");
  const [newSkills, setNewSkills] = useState("");

  const activeCompetitions = useMemo(
    () => competitionCatalog.filter((competition) => competition.status !== "ended"),
    [competitionCatalog]
  );
  const endedCompetitionIds = useMemo(
    () =>
      new Set(
        competitionCatalog
          .filter((competition) => competition.status === "ended")
          .map((competition) => competition.id)
      ),
    [competitionCatalog]
  );
  const [newTribe, setNewTribe] = useState<TribeId>("ferno");

  // Hydrate sent join requests (localStorage) & solo profile (sessionStorage)
  useEffect(() => {
    try {
      const rawSent = window.localStorage.getItem(MY_JOIN_REQUESTS_STORAGE_KEY);
      if (rawSent) {
        const parsed: unknown = JSON.parse(rawSent);
        if (Array.isArray(parsed)) {
          const normalized: SentJoinRequestRecord[] = [];
          for (const item of parsed) {
            if (!item || typeof item !== "object") continue;
            const entry = item as Partial<
              Record<keyof SentJoinRequestRecord, unknown>
            >;
            if (
              typeof entry.id === "string" &&
              entry.id.trim() &&
              typeof entry.teamId === "string" &&
              entry.teamId.trim() &&
              typeof entry.teamName === "string" &&
              entry.teamName.trim()
            ) {
              normalized.push({
                id: entry.id,
                teamId: entry.teamId,
                teamName: entry.teamName,
                leaderName:
                  typeof entry.leaderName === "string" &&
                  entry.leaderName.trim()
                    ? entry.leaderName
                    : "Trưởng nhóm",
                competitionTitle:
                  typeof entry.competitionTitle === "string"
                    ? entry.competitionTitle
                    : "",
                createdAt:
                  typeof entry.createdAt === "string" ? entry.createdAt : "",
              });
            }
          }
          setMySentRequests(normalized);
        }
      }
    } catch {
      // Ignore storage access errors
    }

    try {
      const rawProfile = window.sessionStorage.getItem(
        SOLO_PROFILE_STORAGE_KEY
      );
      if (rawProfile) {
        const parsed = JSON.parse(
          rawProfile
        ) as Partial<SoloApplicantStoredProfile>;
        const rawUni =
          typeof parsed.university === "string" ? parsed.university.trim() : "";
        const rawCustomUni =
          typeof parsed.customUniversity === "string"
            ? parsed.customUniversity.trim()
            : "";
        const resolvedUniPair = rawUni
          ? UNIVERSITIES_LIST.includes(rawUni)
            ? { university: rawUni, customUniversity: rawCustomUni }
            : {
                university: OTHER_UNIVERSITY_LABEL,
                customUniversity: rawCustomUni || rawUni,
              }
          : null;
        setSavedApplicant((prev) => ({
          name: typeof parsed.name === "string" ? parsed.name : prev.name,
          email: typeof parsed.email === "string" ? parsed.email : prev.email,
          university: resolvedUniPair
            ? resolvedUniPair.university
            : prev.university,
          customUniversity: resolvedUniPair
            ? resolvedUniPair.customUniversity
            : rawCustomUni || prev.customUniversity,
          rolePillar:
            parsed.rolePillar && PILLARS.includes(parsed.rolePillar)
              ? parsed.rolePillar
              : prev.rolePillar,
          roleTitle:
            typeof parsed.roleTitle === "string"
              ? parsed.roleTitle
              : prev.roleTitle,
          skills:
            typeof parsed.skills === "string" ? parsed.skills : prev.skills,
          tribe:
            parsed.tribe && TRIBE_ORDER.includes(parsed.tribe)
              ? parsed.tribe
              : prev.tribe,
        }));
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const persistApplicantProfile = useCallback(
    (profile: SoloApplicantStoredProfile) => {
      setSavedApplicant(profile);
      try {
        window.sessionStorage.setItem(
          SOLO_PROFILE_STORAGE_KEY,
          JSON.stringify(profile)
        );
      } catch {
        // Ignore storage errors
      }
    },
    []
  );

  const persistSentRequests = useCallback((next: SentJoinRequestRecord[]) => {
    setMySentRequests(next);
    try {
      window.localStorage.setItem(
        MY_JOIN_REQUESTS_STORAGE_KEY,
        JSON.stringify(next.slice(0, 25))
      );
    } catch {
      // Ignore storage errors
    }
  }, []);

  const refreshTeamsBundle = useCallback(async () => {
    const res = await fetch("/api/teams", { cache: "no-store" });
    if (!res.ok) return;
    const data = (await res.json()) as {
      teams: Team[];
      candidates: Candidate[];
      joinRequests?: JoinRequest[];
    };
    setTeams(data.teams ?? []);
    setCandidates(data.candidates ?? []);
    setJoinRequests(data.joinRequests ?? []);
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/public/competitions", { cache: "no-store" })
      .then((response) =>
        response.ok
          ? (response.json() as Promise<{ competitions: Competition[] }>)
          : null
      )
      .then((data) => {
        if (!active || !data?.competitions) return;
        const publishedSlugs = new Set(
          data.competitions.map((competition) => competition.slug)
        );
        const catalog = [
          ...data.competitions,
          ...INITIAL_COMPETITIONS.filter(
            (competition) => !publishedSlugs.has(competition.slug)
          ),
        ];
        setCompetitionCatalog(catalog);
        if (
          initialCompParam &&
          catalog.some(
            (competition) =>
              competition.id === initialCompParam &&
              competition.status !== "ended"
          )
        ) {
          setTeamsCompFilter(initialCompParam);
          setAiPreferredCompId(initialCompParam);
          setNewCompetitionId(initialCompParam);
        }
      })
      .catch(() => {
        // Keep static competitions available when the managed catalog is unavailable.
      });
    return () => {
      active = false;
    };
  }, [initialCompParam]);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/teams", { cache: "no-store" }).then((res) => res.json()),
      fetch("/api/auth/participant", { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : { participant: null }))
        .catch(() => ({ participant: null })),
    ])
      .then(
        ([teamsData, authData]: [
          {
            teams: Team[];
            candidates: Candidate[];
            joinRequests?: JoinRequest[];
          },
          { participant: ParticipantSession | null },
        ]) => {
          if (!active) return;
          const loadedTeams = teamsData.teams ?? [];
          const loadedParticipant = authData.participant ?? null;
          setTeams(loadedTeams);
          setCandidates(teamsData.candidates ?? []);
          setJoinRequests(teamsData.joinRequests ?? []);
          setParticipant(loadedParticipant);

          const hasMatchedTeamParam = Boolean(
            initialTeamParam &&
              loadedTeams.some((t) => t.id === initialTeamParam)
          );
          const hasActiveLeaderSession = Boolean(
            loadedParticipant &&
              loadedTeams.some((t) => t.id === loadedParticipant.teamId)
          );

          if (hasMatchedTeamParam && initialTeamParam) {
            setTeamId(initialTeamParam);
            if (!explicitInitialTab) setMode("leader");
          } else if (hasActiveLeaderSession && loadedParticipant) {
            setTeamId(loadedParticipant.teamId);
            if (!explicitInitialTab && !validInitialComp) {
              setMode("leader");
            }
          } else if (loadedTeams[0]) {
            setTeamId(loadedTeams[0].id);
          }
        }
      )
      .catch(() => {
        if (active) {
          setToast({
            kind: "err",
            text: "Không tải được danh sách đội và ứng viên.",
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [initialTeamParam, validInitialComp, explicitInitialTab]);

  // Unified Escape handler for all 3 modals
  useEffect(() => {
    if (!showCreateTeam && !applyModal && !showSoloProfileModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (applyModal) {
        setApplyModal(null);
        setApplyError(null);
      } else if (showSoloProfileModal) {
        setShowSoloProfileModal(false);
        setSoloError(null);
      } else if (showCreateTeam) {
        setShowCreateTeam(false);
        setCreateError(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showCreateTeam, applyModal, showSoloProfileModal]);

  const team = teams.find((t) => t.id === teamId) ?? teams[0] ?? null;
  const compType: CompetitionType =
    compOverride ?? team?.competitionType ?? "hackathon";
  const blueprint = COMPETITION_BLUEPRINTS[compType];

  const canManageTeam = Boolean(
    team && (isOrganizer || participant?.teamId === team.id)
  );

  const analysis = useMemo(
    () => analyzeMembers(team ? team.members : [], compType),
    [team, compType]
  );

  const allRanked = useMemo(() => {
    if (!team) return [];
    return rankCandidatesForTeam(team, candidates, compType, teams);
  }, [team, candidates, compType, teams]);

  const ranked = useMemo(() => {
    return onlyGaps
      ? allRanked.filter((i) => i.fillsCriticalGap || i.fillsSecondaryGap)
      : allRanked;
  }, [allRanked, onlyGaps]);

  const gapFillerCount = useMemo(
    () =>
      allRanked.filter(
        (i) =>
          (i.fillsCriticalGap || i.fillsSecondaryGap) &&
          !i.alreadyInOtherTeamName &&
          !i.offBlueprint
      ).length,
    [allRanked]
  );

  const distinctTribesCount = useMemo(
    () => TRIBE_ORDER.filter((t) => analysis.tribeCounts[t] > 0).length,
    [analysis.tribeCounts]
  );

  const teamPendingRequests = useMemo(() => {
    if (!team) return [];
    return joinRequests.filter(
      (jr) => jr.teamId === team.id && jr.status === "pending"
    );
  }, [joinRequests, team]);

  // Pending count badge on "Quản lý đội của tôi" tab for logged-in leader (or organizer)
  const leaderPendingBadgeCount = useMemo(() => {
    if (participant) {
      return joinRequests.filter(
        (jr) => jr.teamId === participant.teamId && jr.status === "pending"
      ).length;
    }
    if (isOrganizer) {
      return joinRequests.filter((jr) => jr.status === "pending").length;
    }
    return 0;
  }, [joinRequests, participant, isOrganizer]);

  // Active non-ended open recruiting teams ONLY
  const activeOpenTeams = useMemo(
    () =>
      teams.filter(
        (t) =>
          t.members.length < t.maxSize &&
          !endedCompetitionIds.has(t.competitionId)
      ),
    [teams, endedCompetitionIds]
  );

  const openTeamsCountByComp = useMemo(() => {
    const map: Record<string, number> = {};
    for (const c of activeCompetitions) {
      map[c.id] = 0;
    }
    for (const t of activeOpenTeams) {
      map[t.competitionId] = (map[t.competitionId] ?? 0) + 1;
    }
    return map;
  }, [activeCompetitions, activeOpenTeams]);

  const filteredRecruitingTeams = useMemo(() => {
    return activeOpenTeams.filter((t) => {
      if (teamsCompFilter !== "all" && t.competitionId !== teamsCompFilter) {
        return false;
      }
      if (teamsRoleFilter !== "all") {
        const tAnalysis = analyzeMembers(t.members, t.competitionType);
        return (
          tAnalysis.criticalGaps.includes(teamsRoleFilter) ||
          tAnalysis.secondaryGaps.includes(teamsRoleFilter)
        );
      }
      return true;
    });
  }, [activeOpenTeams, teamsCompFilter, teamsRoleFilter]);

  const liveSentRequests = useMemo(() => {
    if (loading) return mySentRequests;
    const liveIds = new Set(joinRequests.map((jr) => jr.id));
    return mySentRequests.filter((rec) => liveIds.has(rec.id));
  }, [loading, mySentRequests, joinRequests]);

  const sentRequestByTeamId = useMemo(() => {
    const map = new Map<
      string,
      { record: SentJoinRequestRecord; liveStatus: JoinRequest["status"] }
    >();
    for (const rec of liveSentRequests) {
      const live = joinRequests.find((jr) => jr.id === rec.id);
      const liveStatus: JoinRequest["status"] = live?.status ?? "pending";
      if (!map.has(rec.teamId)) {
        map.set(rec.teamId, { record: rec, liveStatus });
      }
    }
    return map;
  }, [liveSentRequests, joinRequests]);

  const isFull = team ? team.members.length >= team.maxSize : false;

  // Open Shared Apply Modal
  const openApplyModal = (
    targetTeam: Team,
    aiPrefill?: ApplyModalTarget["aiPrefill"]
  ) => {
    const comp = competitionCatalog.find(
      (c) => c.id === targetTeam.competitionId
    );
    const tAnalysis = analyzeMembers(
      targetTeam.members,
      targetTeam.competitionType
    );
    const chosenPillar =
      aiPrefill?.rolePillar ??
      (savedApplicant.name.trim()
        ? savedApplicant.rolePillar
        : tAnalysis.criticalGaps[0] ?? tAnalysis.secondaryGaps[0] ?? "design");

    const uniResolved = aiPrefill?.university
      ? resolveUniversityField(aiPrefill.university)
      : {
          university: savedApplicant.university,
          customUniversity: savedApplicant.customUniversity,
        };

    const skillsText =
      aiPrefill?.skills && aiPrefill.skills.length > 0
        ? aiPrefill.skills.join(", ")
        : savedApplicant.skills;

    setApplyName(savedApplicant.name || participant?.fullName || "");
    setApplyEmail(savedApplicant.email || participant?.email || "");
    setApplyUni(uniResolved.university);
    setApplyCustomUni(uniResolved.customUniversity);
    setApplyPillar(chosenPillar);
    const useSavedRoleTitle =
      savedApplicant.roleTitle &&
      (!aiPrefill?.rolePillar ||
        aiPrefill.rolePillar === savedApplicant.rolePillar);
    setApplyRoleTitle(
      useSavedRoleTitle
        ? savedApplicant.roleTitle
        : ROLE_PILLAR_META[chosenPillar].labelVi
    );
    setApplySkills(skillsText);
    setApplyTribe(
      aiPrefill?.rolePillar
        ? defaultTribeForPillar(chosenPillar)
        : savedApplicant.name.trim()
          ? savedApplicant.tribe
          : defaultTribeForPillar(chosenPillar)
    );
    setApplyNote("");
    setApplyError(null);
    setApplyModal({
      team: targetTeam,
      leaderName: getLeaderName(targetTeam),
      competitionTitle: comp?.title ?? targetTeam.competitionId,
      aiPrefill,
    });
  };

  const openApplyModalFromAiCard = (
    recTeam: AiRecommendedTeam,
    detectedProfile?: AiMatchResponse["detectedProfile"]
  ) => {
    const found = teams.find((t) => t.id === recTeam.teamId);
    if (!found) {
      setToast({
        kind: "err",
        text: `Không tìm thấy đội ${recTeam.teamName} (có thể đội đã đủ thành viên).`,
      });
      return;
    }
    openApplyModal(found, {
      rolePillar: detectedProfile?.rolePillars?.[0],
      skills: detectedProfile?.skills,
      university: detectedProfile?.university,
    });
  };

  const openSoloProfileModal = () => {
    setSoloName(savedApplicant.name || participant?.fullName || "");
    setSoloEmail(savedApplicant.email || participant?.email || "");
    setSoloUni(savedApplicant.university);
    setSoloCustomUni(savedApplicant.customUniversity);
    setSoloPillar(savedApplicant.rolePillar);
    setSoloRoleTitle(savedApplicant.roleTitle);
    setSoloSkills(savedApplicant.skills);
    setSoloTribe(savedApplicant.tribe);
    setSoloError(null);
    setShowSoloProfileModal(true);
  };

  const handleClearApplyProfile = () => {
    setApplyName("");
    setApplyEmail("");
    setApplyUni(UNIVERSITIES_LIST[0]);
    setApplyCustomUni("");
    setApplyRoleTitle("");
    setApplySkills("");
    setApplyNote("");
    setApplyError(null);
    setSavedApplicant({
      name: "",
      email: "",
      university: UNIVERSITIES_LIST[0],
      customUniversity: "",
      rolePillar: "design",
      roleTitle: "",
      skills: "",
      tribe: "jade",
    });
    try {
      window.sessionStorage.removeItem(SOLO_PROFILE_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  // Send AI Matchmaker chat message
  const sendAiMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (trimmed.length < 2 || aiSending) return;

    const userBubble: AiChatBubble = {
      id: `user-${Date.now()}`,
      role: "user",
      content: trimmed,
    };

    const historyPayload = aiMessages
      .filter((m) => m.id !== "ai-welcome")
      .slice(-6)
      .map((m) => ({ role: m.role, content: m.content }));

    setAiMessages((prev) => [...prev, userBubble]);
    setAiInput("");
    setAiSending(true);
    setAiError(null);

    setTimeout(() => {
      aiEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }, 30);

    try {
      const res = await fetch("/api/ai/match-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          ...(aiPreferredCompId
            ? { preferredCompetitionId: aiPreferredCompId }
            : {}),
          history: historyPayload,
        }),
      });
      const data = (await res.json()) as Partial<AiMatchResponse> & {
        error?: string;
      };
      if (!res.ok || !data.replyVi) {
        setAiError(data.error ?? "Không thể nhận gợi ý lúc này.");
      } else {
        const assistantBubble: AiChatBubble = {
          id: `ai-${Date.now()}`,
          role: "assistant",
          content: data.replyVi,
          data: data as AiMatchResponse,
        };
        setAiMessages((prev) => [...prev, assistantBubble]);
        setTimeout(() => {
          aiEndRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "nearest",
          });
        }, 50);
      }
    } catch {
      setAiError("Lỗi kết nối máy chủ AI gợi ý.");
    } finally {
      setAiSending(false);
    }
  };

  const handleAiFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendAiMessage(aiInput);
  };

  // Submit Shared Apply Modal
  const handleSubmitApplyModal = async (e: FormEvent) => {
    e.preventDefault();
    if (!applyModal) return;
    setApplyBusy(true);
    setApplyError(null);

    const resolvedUni =
      applyUni === OTHER_UNIVERSITY_LABEL && applyCustomUni.trim()
        ? applyCustomUni.trim()
        : applyUni;

    persistApplicantProfile({
      name: applyName.trim(),
      email: applyEmail.trim(),
      university: applyUni,
      customUniversity: applyCustomUni.trim(),
      rolePillar: applyPillar,
      roleTitle: applyRoleTitle.trim(),
      skills: applySkills.trim(),
      tribe: applyTribe,
    });

    try {
      const res = await fetch("/api/teams/join-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          teamId: applyModal.team.id,
          name: applyName.trim(),
          email: applyEmail.trim(),
          university: resolvedUni,
          rolePillar: applyPillar,
          roleTitle: applyRoleTitle.trim() || undefined,
          skills: applySkills.trim() || undefined,
          tribe: applyTribe,
          noteVi: applyNote.trim() || undefined,
        }),
      });
      const data = (await res.json()) as {
        request?: JoinRequest;
        leaderName?: string;
        error?: string;
      };
      if (!res.ok || !data.request) {
        setApplyError(data.error ?? "Không thể gửi đơn xin gia nhập.");
      } else {
        const resolvedLeader = data.leaderName ?? applyModal.leaderName;
        const sentRecord: SentJoinRequestRecord = {
          id: data.request.id,
          teamId: applyModal.team.id,
          teamName: applyModal.team.name,
          leaderName: resolvedLeader,
          competitionTitle: applyModal.competitionTitle,
          createdAt: data.request.createdAt,
        };
        persistSentRequests([
          sentRecord,
          ...mySentRequests.filter((r) => r.id !== sentRecord.id),
        ]);
        setJoinRequests((prev) => [data.request as JoinRequest, ...prev]);
        const targetName = applyModal.team.name;
        setApplyModal(null);
        setToast({
          kind: "ok",
          text: `Đã gửi đơn xin gia nhập đội ${targetName} — đang chờ trưởng nhóm ${resolvedLeader} duyệt.`,
        });
      }
    } catch {
      setApplyError("Lỗi kết nối máy chủ khi gửi đơn.");
    } finally {
      setApplyBusy(false);
    }
  };

  // Submit Candidate Profile Modal
  const handleSoloRegister = async (e: FormEvent) => {
    e.preventDefault();
    setSoloBusy(true);
    setSoloError(null);
    const resolvedUni =
      soloUni === OTHER_UNIVERSITY_LABEL && soloCustomUni.trim()
        ? soloCustomUni.trim()
        : soloUni;

    persistApplicantProfile({
      name: soloName.trim(),
      email: soloEmail.trim(),
      university: soloUni,
      customUniversity: soloCustomUni.trim(),
      rolePillar: soloPillar,
      roleTitle: soloRoleTitle.trim(),
      skills: soloSkills.trim(),
      tribe: soloTribe,
    });

    try {
      const res = await fetch("/api/candidates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: soloName.trim(),
          email: soloEmail.trim(),
          university: resolvedUni,
          rolePillar: soloPillar,
          roleTitle: soloRoleTitle.trim() || undefined,
          skills: soloSkills.trim() || undefined,
          tribe: soloTribe,
          bioVi: soloBio.trim() || undefined,
          pastCompetitions: Number(soloPast || 0),
        }),
      });
      const data = (await res.json()) as {
        candidate?: Candidate;
        candidates?: Candidate[];
        error?: string;
      };
      if (!res.ok || !data.candidates || !data.candidate) {
        setSoloError(data.error ?? "Không thể lưu hồ sơ tìm đội.");
      } else {
        setCandidates(data.candidates);
        setShowSoloProfileModal(false);
        setToast({
          kind: "ok",
          text: `Đã đăng hồ sơ của ${data.candidate.name}! Các trưởng nhóm sẽ nhìn thấy bạn trong danh sách đề xuất.`,
        });
      }
    } catch {
      setSoloError("Lỗi kết nối máy chủ.");
    } finally {
      setSoloBusy(false);
    }
  };

  // Leader auth & roster handlers
  const signInParticipant = async (
    email: string,
    targetTeamId?: string,
    targetCompetitionId?: string
  ) => {
    setAuthBusy(true);
    setToast(null);
    try {
      const res = await fetch("/api/auth/participant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          teamId: targetTeamId,
          competitionId: targetCompetitionId,
        }),
      });
      const data = (await res.json()) as {
        participant?: ParticipantSession;
        error?: string;
      };
      if (!res.ok || !data.participant) {
        setToast({
          kind: "err",
          text: data.error ?? "Không thể đăng nhập phiên trưởng nhóm.",
        });
      } else {
        setParticipant(data.participant);
        setAuthEmail("");
        if (data.participant.teamId) {
          setTeamId(data.participant.teamId);
          setCompOverride(null);
        }
        await refreshTeamsBundle();
        setToast({
          kind: "ok",
          text: `Đã đăng nhập phiên trưởng nhóm ${data.participant.fullName} (Đội ${data.participant.teamName}).`,
        });
      }
    } catch {
      setToast({ kind: "err", text: "Lỗi kết nối máy chủ xác thực." });
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLeaderFormSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = authEmail.trim();
    if (!trimmed) return;
    await signInParticipant(trimmed);
  };

  const handleParticipantLogout = async () => {
    setAuthBusy(true);
    setToast(null);
    try {
      await fetch("/api/auth/participant", { method: "DELETE" });
      setParticipant(null);
      await refreshTeamsBundle();
      setToast({ kind: "ok", text: "Đã đăng xuất phiên trưởng nhóm." });
    } catch {
      setToast({ kind: "err", text: "Không thể đăng xuất phiên hiện tại." });
    } finally {
      setAuthBusy(false);
    }
  };

  const handleInvite = async (candidate: Candidate) => {
    if (!team || !canManageTeam) return;
    setBusyId(candidate.id);
    setToast(null);
    try {
      const res = await fetch("/api/teams/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ teamId: team.id, candidateId: candidate.id }),
      });
      const data = (await res.json()) as {
        teams?: Team[];
        candidates?: Candidate[];
        error?: string;
      };
      if (!res.ok || !data.teams) {
        setToast({
          kind: "err",
          text: data.error ?? "Không thể mời ứng viên vào đội.",
        });
      } else {
        setTeams(data.teams);
        if (data.candidates) setCandidates(data.candidates);
        await refreshTeamsBundle();
        setToast({
          kind: "ok",
          text: `Đã mời ${candidate.name} vào đội ${team.name}.`,
        });
      }
    } catch {
      setToast({ kind: "err", text: "Lỗi kết nối máy chủ." });
    } finally {
      setBusyId(null);
    }
  };

  const handleRemove = async (memberId: string, memberName: string) => {
    if (!team || !canManageTeam) return;
    setBusyId(memberId);
    setToast(null);
    try {
      const res = await fetch("/api/teams/remove", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ teamId: team.id, memberId }),
      });
      const data = (await res.json()) as {
        teams?: Team[];
        error?: string;
      };
      if (!res.ok || !data.teams) {
        setToast({
          kind: "err",
          text: data.error ?? "Không thể gỡ thành viên.",
        });
      } else {
        setTeams(data.teams);
        await refreshTeamsBundle();
        setToast({
          kind: "ok",
          text: `Đã gỡ ${memberName} khỏi đội ${team.name}.`,
        });
      }
    } catch {
      setToast({ kind: "err", text: "Lỗi kết nối máy chủ." });
    } finally {
      setBusyId(null);
    }
  };

  const handleJoinRequestDecision = async (
    requestId: string,
    applicantName: string,
    action: "accept" | "reject"
  ) => {
    if (!canManageTeam) return;
    setBusyId(requestId);
    setToast(null);
    try {
      const res = await fetch(
        `/api/teams/join-requests/${encodeURIComponent(requestId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action }),
        }
      );
      const data = (await res.json()) as {
        teams?: Team[];
        joinRequests?: JoinRequest[];
        error?: string;
      };
      if (!res.ok || !data.teams || !data.joinRequests) {
        setToast({
          kind: "err",
          text: data.error ?? "Không thể xử lý đơn xin gia nhập.",
        });
      } else {
        setTeams(data.teams);
        setJoinRequests(data.joinRequests);
        await refreshTeamsBundle();
        setToast({
          kind: "ok",
          text:
            action === "accept"
              ? `Đã duyệt ${applicantName} vào đội ${team?.name ?? ""}.`
              : `Đã từ chối đơn xin gia nhập của ${applicantName}.`,
        });
      }
    } catch {
      setToast({ kind: "err", text: "Lỗi kết nối máy chủ." });
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateTeam = async (e: FormEvent) => {
    e.preventDefault();
    if (newUni === OTHER_UNIVERSITY_LABEL && !newCustomUni.trim()) {
      setCreateError("Vui lòng nhập tên trường hoặc đơn vị của bạn.");
      return;
    }
    setCreateBusy(true);
    setCreateError(null);
    const resolvedUni =
      newUni === OTHER_UNIVERSITY_LABEL && newCustomUni.trim()
        ? newCustomUni.trim()
        : newUni;

    try {
      const res = await fetch("/api/teams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          teamName: newTeamName.trim(),
          leaderName: newLeaderName.trim(),
          leaderEmail: newLeaderEmail.trim(),
          university: resolvedUni,
          competitionType: newCompType,
          competitionId: newCompetitionId || undefined,
          rolePillar: newPillar,
          roleTitle: newRoleTitle.trim() || undefined,
          skills: newSkills.trim() || undefined,
          tribe: newTribe,
        }),
      });
      const data = (await res.json()) as {
        team?: Team;
        participant?: ParticipantSession;
        teams?: Team[];
        candidates?: Candidate[];
        joinRequests?: JoinRequest[];
        error?: string;
      };
      if (!res.ok || !data.team || !data.teams) {
        setCreateError(data.error ?? "Không thể tạo đội mới.");
      } else {
        setTeams(data.teams);
        if (data.candidates) setCandidates(data.candidates);
        if (data.joinRequests) setJoinRequests(data.joinRequests);
        if (data.participant) setParticipant(data.participant);
        setTeamId(data.team.id);
        setCompOverride(null);
        setMode("leader");
        setShowCreateTeam(false);
        setNewTeamName("");
        setNewLeaderName("");
        setNewLeaderEmail("");
        setNewCustomUni("");
        setNewRoleTitle("");
        setNewSkills("");
        setToast({
          kind: "ok",
          text: `Đã tạo đội ${data.team.name} và tự động đăng nhập phiên trưởng nhóm.`,
        });
      }
    } catch {
      setCreateError("Lỗi kết nối máy chủ khi tạo đội.");
    } finally {
      setCreateBusy(false);
    }
  };

  return (
    <div
      className="dark-surface min-h-full bg-[#14161A] text-white"
      style={{
        backgroundImage:
          "radial-gradient(ellipse 80% 340px at 50% 0%, rgba(28, 63, 148, 0.36), rgba(45, 29, 98, 0.16) 45%, transparent 75%)",
        backgroundRepeat: "no-repeat",
      }}
    >
      <div className="mx-auto max-w-[1200px] px-4 py-7 sm:px-6 sm:py-9">
        {/* Studio Header & 3-Tab Switcher */}
        <header className="space-y-5">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-[12px] font-medium tracking-[0.04em] text-[#C6D2FF]">
                <svg
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.75}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-3.5 w-3.5 text-[#93B4FF]"
                  aria-hidden="true"
                >
                  <path d="M8 1.5l1.6 4.1 4.1 1.6-4.1 1.6L8 12.9 6.4 8.8 2.3 7.2l4.1-1.6L8 1.5z" />
                </svg>
                <span>AI GHÉP ĐỘI THÔNG MINH · HUSTLY TRIBES</span>
              </div>
              <h1 className="mt-3 text-[30px] font-bold tracking-tight text-white sm:text-[36px]">
                Ghép đội thi đấu
              </h1>
              <p className="mt-1.5 max-w-2xl text-[15px] leading-relaxed text-[#A8B0C4]">
                Nhờ Hustly AI lọc đội khớp đúng kỹ năng của bạn, xem danh sách
                đội đang mở tuyển hoặc quản lý đội hình &amp; duyệt đơn gia
                nhập.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setCreateError(null);
                setShowCreateTeam(true);
              }}
              className="dark-btn-outline shrink-0 self-start py-2 text-[13px] lg:self-auto"
            >
              + Tạo đội mới
            </button>
          </div>

          {/* 3-Tab Navigation Bar */}
          <div
            role="tablist"
            aria-label="Chế độ ghép đội"
            className="grid grid-cols-1 gap-1.5 rounded-2xl border border-[#2A2E3A] bg-[#1B1E26] p-1.5 sm:inline-grid sm:grid-cols-3"
          >
            <button
              id="matching-mode-ai"
              type="button"
              role="tab"
              aria-selected={mode === "ai"}
              aria-controls="matching-panel-ai"
              onClick={() => {
                setMode("ai");
                setToast(null);
              }}
              className={
                mode === "ai"
                  ? "inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-[14px] font-semibold text-[#0B0F1C] shadow-sm transition-all"
                  : "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-[14px] font-medium text-[#C6CCE0] transition-colors hover:bg-white/[0.06] hover:text-white"
              }
            >
              <svg
                viewBox="0 0 18 18"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-4 w-4 shrink-0"
                aria-hidden="true"
              >
                <path d="M9 2l1.7 4.4L15 8.1l-4.3 1.7L9 14.2l-1.7-4.4L3 8.1l4.3-1.7L9 2z" />
              </svg>
              <span>AI Gợi ý ghép đội</span>
            </button>

            <button
              id="matching-mode-teams"
              type="button"
              role="tab"
              aria-selected={mode === "teams"}
              aria-controls="matching-panel-teams"
              onClick={() => {
                setMode("teams");
                setToast(null);
              }}
              className={
                mode === "teams"
                  ? "inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-[14px] font-semibold text-[#0B0F1C] shadow-sm transition-all"
                  : "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-[14px] font-medium text-[#C6CCE0] transition-colors hover:bg-white/[0.06] hover:text-white"
              }
            >
              <svg
                viewBox="0 0 18 18"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-4 w-4 shrink-0"
                aria-hidden="true"
              >
                <circle cx="6.5" cy="6" r="2.5" />
                <circle cx="12.5" cy="6.5" r="2" />
                <path d="M2.2 14.5a4.3 4.3 0 0 1 8.6 0" />
                <path d="M10.8 14.5a3.5 3.5 0 0 1 5 0" />
              </svg>
              <span>Đội đang tuyển</span>
              <span
                className={
                  mode === "teams"
                    ? "rounded-full bg-[#EEF2FF] px-2 py-0.5 font-mono text-[11px] font-bold text-[#3350C8]"
                    : "rounded-full bg-[#252935] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#C6CCE0]"
                }
              >
                {activeOpenTeams.length}
              </span>
            </button>

            <button
              id="matching-mode-leader"
              type="button"
              role="tab"
              aria-selected={mode === "leader"}
              aria-controls="matching-panel-leader"
              onClick={() => {
                setMode("leader");
                setToast(null);
              }}
              className={
                mode === "leader"
                  ? "inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-[14px] font-semibold text-[#0B0F1C] shadow-sm transition-all"
                  : "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-[14px] font-medium text-[#C6CCE0] transition-colors hover:bg-white/[0.06] hover:text-white"
              }
            >
              <svg
                viewBox="0 0 18 18"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-4 w-4 shrink-0"
                aria-hidden="true"
              >
                <path d="M9 2.2l5.5 2.2v4.1c0 3.4-2.3 6.2-5.5 7.3-3.2-1.1-5.5-3.9-5.5-7.3V4.4L9 2.2z" />
              </svg>
              <span>Quản lý đội của tôi</span>
              {leaderPendingBadgeCount > 0 && (
                <span
                  className={
                    mode === "leader"
                      ? "rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800"
                      : "rounded-full border border-amber-500/35 bg-amber-500/20 px-2 py-0.5 text-[11px] font-semibold text-amber-200"
                  }
                >
                  {leaderPendingBadgeCount} đơn chờ duyệt
                </span>
              )}
            </button>
          </div>
        </header>

        {/* Global Toast */}
        {toast && (
          <div
            role={toast.kind === "err" ? "alert" : "status"}
            className={
              toast.kind === "ok"
                ? "mt-6 flex items-center justify-between gap-4 rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-4 py-3 text-[14px] text-emerald-200"
                : "mt-6 flex items-center justify-between gap-4 rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-[14px] text-rose-200"
            }
          >
            <div className="flex items-center gap-2.5">
              {toast.kind === "ok" ? (
                <svg
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-4 w-4 shrink-0 text-emerald-300"
                  aria-hidden="true"
                >
                  <circle cx="10" cy="10" r="8" />
                  <polyline points="6.5 10.2 9 12.6 13.8 7.5" />
                </svg>
              ) : (
                <svg
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-4 w-4 shrink-0 text-rose-300"
                  aria-hidden="true"
                >
                  <circle cx="10" cy="10" r="8" />
                  <line x1="10" y1="6.5" x2="10" y2="10.5" />
                  <circle cx="10" cy="13.5" r="0.6" fill="currentColor" />
                </svg>
              )}
              <span className="font-medium">{toast.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="shrink-0 rounded px-2 py-0.5 text-[13px] font-semibold underline underline-offset-2 hover:opacity-80"
            >
              Đóng
            </button>
          </div>
        )}

        {loading ? (
          <div className="dark-card mt-7 flex flex-col items-center justify-center gap-3 p-14 text-center">
            <div
              className="h-7 w-7 animate-spin rounded-full border-2 border-[#2A2E3A] border-t-[#6C86FF]"
              aria-hidden="true"
            />
            <p className="text-[15px] font-medium text-[#A8B0C4]">
              Đang tải dữ liệu đội hình và AI ghép đội...
            </p>
          </div>
        ) : mode === "ai" ? (
          /* ================= TAB 1: AI MATCHMAKER CHAT ================= */
          <div
            id="matching-panel-ai"
            role="tabpanel"
            aria-labelledby="matching-mode-ai"
            className="mt-6 grid items-start gap-6 lg:grid-cols-12"
          >
            {/* LEFT/MAIN (8 cols): Interactive AI Matchmaker Chat */}
            <section className="lg:col-span-8">
              <div className="dark-card overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#262A36] bg-[#171A22] px-5 py-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#6C86FF]/40 bg-[#3350C8]/25 text-[#C6D2FF]">
                      <svg
                        viewBox="0 0 20 20"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={1.8}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="h-5 w-5"
                        aria-hidden="true"
                      >
                        <path d="M10 2.5l1.9 4.8 4.8 1.9-4.8 1.9-1.9 4.8-1.9-4.8-4.8-1.9 4.8-1.9L10 2.5z" />
                      </svg>
                    </span>
                    <div>
                      <h2 className="text-[16px] font-bold text-white">
                        Hustly AI Matchmaker
                      </h2>
                      <p className="text-[12px] text-[#9BA3B8]">
                        Phân tích hồ sơ &amp; chấm điểm độ khớp trực tiếp với{" "}
                        {activeOpenTeams.length} đội đang mở tuyển
                      </p>
                    </div>
                  </div>

                  {aiMessages.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        setAiMessages(INITIAL_AI_MESSAGES);
                        setAiError(null);
                      }}
                      className="dark-btn-outline px-3 py-1.5 text-[12px]"
                    >
                      Bắt đầu lại
                    </button>
                  )}
                </div>

                {/* Chat Thread */}
                <div className="max-h-[580px] min-h-[340px] space-y-4 overflow-y-auto bg-[#14161A]/60 p-4 sm:p-5">
                  {aiMessages.map((msg, idx) => {
                    const isLatestAi =
                      msg.role === "assistant" && idx === aiMessages.length - 1;
                    if (msg.role === "user") {
                      return (
                        <div key={msg.id} className="flex justify-end">
                          <div className="max-w-[85%] rounded-2xl rounded-tr-sm border border-[#6C86FF]/45 bg-[#3350C8]/30 px-4 py-3 text-[14px] leading-relaxed text-white">
                            {msg.content}
                          </div>
                        </div>
                      );
                    }

                    const payload = msg.data;
                    return (
                      <div key={msg.id} className="flex items-start gap-3">
                        <span
                          className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#6C86FF]/40 bg-[#3350C8]/25 text-[11px] font-bold text-[#C6D2FF]"
                          aria-hidden="true"
                        >
                          AI
                        </span>

                        <div className="min-w-0 flex-1 space-y-3.5 rounded-2xl rounded-tl-sm border border-[#2A2E3A] bg-[#1B1E26] p-4">
                          <p className="whitespace-pre-wrap text-[14px] leading-relaxed text-[#E2E8F0]">
                            {msg.content}
                          </p>

                          {/* Detected Profile Tags */}
                          {payload &&
                            (payload.detectedProfile.rolePillars.length > 0 ||
                              payload.detectedProfile.skills.length > 0 ||
                              payload.detectedProfile.university ||
                              payload.detectedProfile.isHighSchool) && (
                              <div className="flex flex-wrap items-center gap-1.5 border-t border-[#262A36] pt-3 text-[11px]">
                                <span className="font-semibold text-[#8E96AB]">
                                  AI nhận diện:
                                </span>
                                {payload.detectedProfile.rolePillars.map((p) => (
                                  <span
                                    key={p}
                                    className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-semibold ${PILLAR_ICON_DARK[p]}`}
                                  >
                                    <PillarIcon
                                      pillar={p}
                                      className="h-3 w-3"
                                    />
                                    {ROLE_PILLAR_META[p].short}
                                  </span>
                                ))}
                                {payload.detectedProfile.skills.map((sk) => (
                                  <span
                                    key={sk}
                                    className="rounded-md bg-[#252935] px-2 py-0.5 font-medium text-[#D1D6E4]"
                                  >
                                    {sk}
                                  </span>
                                ))}
                                {(() => {
                                  const uni =
                                    payload.detectedProfile.university?.trim() ??
                                    "";
                                  const uniIsThpt =
                                    /thpt|trung học phổ thông|cấp 3/i.test(uni);
                                  return (
                                    <>
                                      {uni && !uniIsThpt && (
                                        <span className="rounded-md border border-[#323746] bg-[#14161A] px-2 py-0.5 font-medium text-[#C6CCE0]">
                                          {uni}
                                        </span>
                                      )}
                                      {(payload.detectedProfile.isHighSchool ||
                                        uniIsThpt) && (
                                        <span className="rounded-md border border-sky-400/35 bg-sky-500/15 px-2 py-0.5 font-semibold text-sky-200">
                                          {uniIsThpt ? uni : "Học sinh THPT"}
                                        </span>
                                      )}
                                    </>
                                  );
                                })()}
                              </div>
                            )}

                          {/* Recommended Teams Cards */}
                          {payload && payload.recommendedTeams.length > 0 && (
                            <div className="space-y-2.5">
                              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#8E96AB]">
                                Đội đang tuyển phù hợp nhất
                              </div>
                              {payload.recommendedTeams.map((rt) => {
                                const statusMeta =
                                  STATUS_BADGE_MAP[rt.competitionStatus];
                                const existingSent = sentRequestByTeamId.get(
                                  rt.teamId
                                );
                                return (
                                  <div
                                    key={rt.teamId}
                                    className="rounded-xl border border-[#2E3446] bg-[#14161A] p-3.5 transition-colors hover:border-[#4B556F]"
                                  >
                                    <div className="flex flex-wrap items-start justify-between gap-2">
                                      <div className="min-w-0">
                                        <div className="flex flex-wrap items-center gap-2">
                                          <span className="text-[15px] font-bold text-white">
                                            Đội {rt.teamName}
                                          </span>
                                          <span className="rounded-full border border-emerald-500/35 bg-emerald-500/15 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-300">
                                            {rt.matchScore}% phù hợp
                                          </span>
                                          <span
                                            className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${statusMeta.className}`}
                                          >
                                            {statusMeta.label}
                                          </span>
                                        </div>
                                        <div className="mt-1 text-[12px] text-[#9BA3B8]">
                                          {rt.competitionTitle} ·{" "}
                                          {rt.currentMembersCount}/{rt.maxSize}{" "}
                                          thành viên
                                        </div>
                                      </div>

                                      <div className="flex items-center gap-1.5 font-mono text-[12px]">
                                        <span className="rounded-md bg-[#1B1E26] px-2 py-0.5 text-[#C6CCE0]">
                                          {rt.currentBalance}% →{" "}
                                          <strong className="text-white">
                                            {rt.projectedBalance}%
                                          </strong>
                                        </span>
                                        {rt.balanceDelta > 0 && (
                                          <span className="rounded-full border border-emerald-500/35 bg-emerald-500/15 px-2 py-0.5 font-semibold text-emerald-300">
                                            +{rt.balanceDelta}%
                                          </span>
                                        )}
                                      </div>
                                    </div>

                                    {rt.missingRoles.length > 0 && (
                                      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
                                        <span className="font-semibold text-rose-300">
                                          Đang thiếu:
                                        </span>
                                        {rt.missingRoles.map((r) => (
                                          <span
                                            key={r}
                                            className="rounded-full border border-rose-500/35 bg-rose-500/15 px-2 py-0.5 font-medium text-rose-200"
                                          >
                                            {ROLE_PILLAR_META[r].short}
                                          </span>
                                        ))}
                                      </div>
                                    )}

                                    <p className="mt-2 text-[13px] leading-relaxed text-[#C6CCE0]">
                                      {rt.reasonVi}
                                    </p>

                                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#262A36] pt-2.5">
                                      <span className="text-[12px] text-[#9BA3B8]">
                                        Trưởng nhóm duyệt:{" "}
                                        <strong className="font-semibold text-white">
                                          {rt.leaderName}
                                        </strong>
                                      </span>

                                      <div className="flex flex-wrap items-center gap-2">
                                        {existingSent ? (
                                          <span
                                            className={
                                              existingSent.liveStatus ===
                                              "accepted"
                                                ? "rounded-lg border border-emerald-500/35 bg-emerald-500/15 px-3 py-1.5 text-[12px] font-semibold text-emerald-200"
                                                : existingSent.liveStatus ===
                                                    "rejected"
                                                  ? "rounded-lg border border-rose-500/35 bg-rose-500/15 px-3 py-1.5 text-[12px] font-semibold text-rose-200"
                                                  : "rounded-lg border border-amber-500/35 bg-amber-500/15 px-3 py-1.5 text-[12px] font-semibold text-amber-200"
                                            }
                                          >
                                            {existingSent.liveStatus ===
                                            "accepted"
                                              ? "Đã vào đội!"
                                              : existingSent.liveStatus ===
                                                  "rejected"
                                                ? "Đã bị từ chối"
                                                : "Đã gửi đơn"}
                                          </span>
                                        ) : (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              openApplyModalFromAiCard(
                                                rt,
                                                payload.detectedProfile
                                              )
                                            }
                                            className="dark-btn-primary px-3.5 py-1.5 text-[12px]"
                                          >
                                            Xin gia nhập ngay
                                          </button>
                                        )}
                                        <Link
                                          href={`/competitions/${rt.competitionSlug}`}
                                          className="dark-btn-outline px-3 py-1.5 text-[12px]"
                                        >
                                          Xem cuộc thi →
                                        </Link>
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {/* Recommended Candidates (for Team Leaders) */}
                          {payload &&
                            payload.recommendedCandidates.length > 0 && (
                              <div className="space-y-2.5">
                                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#8E96AB]">
                                  Ứng viên phù hợp cho đội bạn
                                </div>
                                {payload.recommendedCandidates.map((rc) => {
                                  const tStyle = TRIBE_DARK_STYLE[rc.tribe];
                                  return (
                                    <div
                                      key={rc.id}
                                      className="rounded-xl border border-[#2E3446] bg-[#14161A] p-3.5"
                                    >
                                      <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div className="flex items-center gap-2.5">
                                          <span
                                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-[12px] font-bold ${tStyle.avatarBg} ${tStyle.avatarText} ${tStyle.border}`}
                                            aria-hidden="true"
                                          >
                                            {rc.initials}
                                          </span>
                                          <div>
                                            <div className="flex flex-wrap items-center gap-2">
                                              <span className="text-[14px] font-bold text-white">
                                                {rc.name}
                                              </span>
                                              <span className="rounded-full border border-emerald-500/35 bg-emerald-500/15 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-300">
                                                {rc.matchScore}% phù hợp
                                              </span>
                                              <span
                                                className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${tStyle.pill}`}
                                              >
                                                {TRIBES[rc.tribe].name}
                                              </span>
                                            </div>
                                            <div className="text-[12px] text-[#9BA3B8]">
                                              {rc.roleTitle} · {rc.university}
                                            </div>
                                          </div>
                                        </div>
                                      </div>
                                      <div className="mt-2 flex flex-wrap gap-1.5">
                                        {rc.skills.map((sk) => (
                                          <span
                                            key={sk}
                                            className="rounded bg-[#252935] px-2 py-0.5 text-[11px] text-[#D1D6E4]"
                                          >
                                            {sk}
                                          </span>
                                        ))}
                                      </div>
                                      <p className="mt-2 text-[13px] text-[#C6CCE0]">
                                        {rc.reasonVi}
                                      </p>
                                      <div className="mt-2.5 flex justify-end">
                                        <button
                                          type="button"
                                          onClick={() => setMode("leader")}
                                          className="dark-btn-primary px-3 py-1.5 text-[12px]"
                                        >
                                          Mở Quản lý đội để mời →
                                        </button>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}

                          {/* Recommended Active Competitions */}
                          {payload &&
                            payload.recommendedCompetitions.length > 0 && (
                              <div className="space-y-2">
                                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#8E96AB]">
                                  Cuộc thi đang mở phù hợp
                                </div>
                                <div className="grid gap-2.5 sm:grid-cols-2">
                                  {payload.recommendedCompetitions.map((rc) => {
                                    const sMeta = STATUS_BADGE_MAP[rc.status];
                                    return (
                                      <Link
                                        key={rc.id}
                                        href={`/competitions/${rc.slug}`}
                                        className="block rounded-xl border border-[#2E3446] bg-[#14161A] p-3 transition-colors hover:border-[#6C86FF]/60"
                                      >
                                        <div className="flex items-start justify-between gap-2">
                                          <span className="text-[13px] font-semibold text-white">
                                            {rc.title}
                                          </span>
                                          <span
                                            className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${sMeta.className}`}
                                          >
                                            {sMeta.label}
                                          </span>
                                        </div>
                                        <div className="mt-1 text-[11px] text-[#9BA3B8]">
                                          {rc.prizePool} · Hạn {rc.deadline}
                                        </div>
                                        <p className="mt-1.5 text-[12px] text-[#C6CCE0]">
                                          {rc.reasonVi}
                                        </p>
                                      </Link>
                                    );
                                  })}
                                </div>
                              </div>
                            )}

                          {/* Clickable Follow-up Suggestions */}
                          {isLatestAi &&
                            payload &&
                            payload.followUpSuggestions.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 border-t border-[#262A36] pt-3">
                                {payload.followUpSuggestions.map((sug) => (
                                  <button
                                    key={sug}
                                    type="button"
                                    disabled={aiSending}
                                    onClick={() => void sendAiMessage(sug)}
                                    className="rounded-full border border-[#323746] bg-[#14161A] px-3 py-1 text-[12px] text-[#C6D2FF] transition-colors hover:border-[#6C86FF] hover:text-white disabled:opacity-50"
                                  >
                                    {sug}
                                  </button>
                                ))}
                              </div>
                            )}
                        </div>
                      </div>
                    );
                  })}

                  {aiSending && (
                    <div
                      role="status"
                      className="flex items-center gap-3 text-[13px] text-[#9BA3B8]"
                    >
                      <span
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-[#6C86FF]/40 bg-[#3350C8]/25 text-[11px] font-bold text-[#C6D2FF]"
                        aria-hidden="true"
                      >
                        AI
                      </span>
                      <div className="inline-flex items-center gap-2 rounded-xl border border-[#2A2E3A] bg-[#1B1E26] px-4 py-2.5">
                        <span
                          className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-[#2A2E3A] border-t-[#6C86FF]"
                          aria-hidden="true"
                        />
                        <span>Đang phân tích hồ sơ &amp; tìm đội phù hợp...</span>
                      </div>
                    </div>
                  )}

                  <div ref={aiEndRef} />
                </div>

                {/* Starter Chips + Input Composer */}
                <div className="space-y-3 border-t border-[#262A36] bg-[#171A22] p-4">
                  <div className="flex flex-wrap gap-1.5">
                    {AI_STARTER_PROMPTS.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        disabled={aiSending}
                        onClick={() => void sendAiMessage(prompt)}
                        className="rounded-full border border-[#2E3446] bg-[#14161A] px-3 py-1.5 text-left text-[12px] text-[#C6CCE0] transition-colors hover:border-[#6C86FF]/70 hover:text-white disabled:opacity-50"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>

                  {aiError && (
                    <div
                      role="alert"
                      className="rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-[13px] text-rose-200"
                    >
                      {aiError}
                    </div>
                  )}

                  <form
                    onSubmit={handleAiFormSubmit}
                    className="flex flex-col gap-2 sm:flex-row"
                  >
                    <label htmlFor="ai-match-input" className="sr-only">
                      Mô tả kỹ năng hoặc nhu cầu tìm đội cho Hustly AI
                    </label>
                    <input
                      id="ai-match-input"
                      type="text"
                      maxLength={600}
                      value={aiInput}
                      onChange={(e) => setAiInput(e.target.value)}
                      placeholder="VD: Mình làm UI/UX Figma ở FPT, muốn tìm đội thi Hackathon..."
                      className="dark-input h-[44px] flex-1"
                    />
                    <button
                      type="submit"
                      disabled={aiSending || aiInput.trim().length < 2}
                      className="dark-btn-primary h-[44px] shrink-0 px-5"
                    >
                      {aiSending ? "Đang tìm..." : "Hỏi AI"}
                    </button>
                  </form>
                </div>
              </div>
            </section>

            {/* RIGHT SIDEBAR (4 cols): Scope Filter, Sent Applications Tracker & Solo Profile */}
            <aside className="space-y-4 lg:col-span-4">
              {/* Preferred Competition Scope */}
              <div className="dark-card p-4">
                <label
                  htmlFor="ai-comp-scope"
                  className="block text-[12px] font-semibold uppercase tracking-wider text-[#8E96AB]"
                >
                  Ưu tiên theo cuộc thi
                </label>
                <div className="relative mt-2">
                  <select
                    id="ai-comp-scope"
                    value={aiPreferredCompId}
                    onChange={(e) => setAiPreferredCompId(e.target.value)}
                    style={CLEAN_SELECT_STYLE}
                    className="dark-input appearance-none pr-9 text-[13px]"
                  >
                    <option value="" className="bg-[#12141A] text-white">
                      Tất cả cuộc thi đang mở ({activeCompetitions.length})
                    </option>
                    {activeCompetitions.map((c) => (
                      <option
                        key={c.id}
                        value={c.id}
                        className="bg-[#12141A] text-white"
                      >
                        {c.title}
                      </option>
                    ))}
                  </select>
                  <svg
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.8}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9BA3B8]"
                    aria-hidden="true"
                  >
                    <polyline points="4 6 8 10 12 6" />
                  </svg>
                </div>
                <p className="mt-2 text-[12px] text-[#8E96AB]">
                  AI chỉ gợi ý các cuộc thi đang mở hoặc sắp diễn ra (tự động
                  loại các cuộc thi đã kết thúc).
                </p>
              </div>

              {/* My Sent Join Requests Status Tracker */}
              <div className="dark-card p-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[15px] font-bold text-white">
                    Đơn xin gia nhập bạn đã gửi
                  </h2>
                  <button
                    type="button"
                    onClick={() => void refreshTeamsBundle()}
                    className="text-[12px] font-medium text-[#93B4FF] hover:text-white"
                  >
                    Cập nhật
                  </button>
                </div>

                {liveSentRequests.length === 0 ? (
                  <p className="mt-2.5 text-[13px] leading-relaxed text-[#9BA3B8]">
                    Bạn chưa gửi đơn nào. Khi bạn bấm{" "}
                    <strong className="text-white">Xin gia nhập</strong>, trạng
                    thái duyệt từ Trưởng nhóm sẽ hiện trực tiếp tại đây.
                  </p>
                ) : (
                  <div className="mt-3 space-y-2.5">
                    {liveSentRequests.map((rec) => {
                      const live = joinRequests.find((jr) => jr.id === rec.id);
                      const status = live?.status ?? "pending";
                      const resolvedCreatedAt =
                        rec.createdAt || live?.createdAt || "";
                      const resolvedCompTitle =
                        rec.competitionTitle ||
                        competitionCatalog.find(
                          (c) => c.id === live?.competitionId
                        )?.title ||
                        "";
                      return (
                        <div
                          key={rec.id}
                          className="rounded-xl border border-[#262A36] bg-[#14161A] p-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[13px] font-semibold text-white">
                              Đội {rec.teamName}
                            </span>
                            {resolvedCreatedAt && (
                              <span className="font-mono text-[11px] text-[#8E96AB]">
                                {formatShortTime(resolvedCreatedAt)}
                              </span>
                            )}
                          </div>
                          {resolvedCompTitle && (
                            <div className="mt-0.5 text-[11px] text-[#9BA3B8]">
                              {resolvedCompTitle}
                            </div>
                          )}
                          <div className="mt-2">
                            {status === "accepted" ? (
                              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200">
                                Đã được nhận vào đội!
                              </span>
                            ) : status === "rejected" ? (
                              <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/35 bg-rose-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-rose-200">
                                Đã từ chối
                              </span>
                            ) : status === "revoked" ? (
                              <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/35 bg-rose-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-rose-200">
                                Đã rời đội
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/35 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200">
                                Đang chờ {rec.leaderName} duyệt
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Solo Candidate Profile Card (Opens Modal) */}
              <div className="dark-card p-4">
                <h2 className="text-[15px] font-bold text-white">
                  Hồ sơ ứng viên tự do
                </h2>
                <p className="mt-1.5 text-[13px] leading-relaxed text-[#9BA3B8]">
                  Muốn các trưởng nhóm tự tìm thấy và chủ động mời bạn? Đăng hồ
                  sơ ngắn trong 30 giây (email không hiển thị công khai).
                </p>
                <button
                  type="button"
                  onClick={openSoloProfileModal}
                  className="dark-btn-outline mt-3.5 w-full py-2 text-[13px]"
                >
                  Đăng hồ sơ tìm đội
                </button>
              </div>
            </aside>
          </div>
        ) : mode === "teams" ? (
          /* ================= TAB 2: OPEN RECRUITING TEAMS GRID ================= */
          <div
            id="matching-panel-teams"
            role="tabpanel"
            aria-labelledby="matching-mode-teams"
            className="mt-6 space-y-5"
          >
            {/* Filter Bar: Active Competitions + Role Needed */}
            <div className="dark-card space-y-3.5 p-4 sm:p-5">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#8E96AB]">
                  Cuộc thi đang mở tuyển
                </div>
                <div
                  className="mt-2 flex flex-wrap gap-2"
                  role="group"
                  aria-label="Lọc đội theo cuộc thi đang mở"
                >
                  <button
                    type="button"
                    aria-pressed={teamsCompFilter === "all"}
                    onClick={() => setTeamsCompFilter("all")}
                    className={
                      teamsCompFilter === "all"
                        ? "rounded-xl bg-white px-3 py-1.5 text-[13px] font-semibold text-[#0B0F1C]"
                        : "rounded-xl border border-[#2D3240] bg-[#14161A] px-3 py-1.5 text-[13px] font-medium text-[#C6CCE0] hover:border-[#4B556F] hover:text-white"
                    }
                  >
                    Tất cả ({activeOpenTeams.length})
                  </button>
                  {activeCompetitions.map((c) => {
                    const active = teamsCompFilter === c.id;
                    const count = openTeamsCountByComp[c.id] ?? 0;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setTeamsCompFilter(c.id)}
                        className={
                          active
                            ? "rounded-xl bg-white px-3 py-1.5 text-[13px] font-semibold text-[#0B0F1C]"
                            : "rounded-xl border border-[#2D3240] bg-[#14161A] px-3 py-1.5 text-[13px] font-medium text-[#C6CCE0] hover:border-[#4B556F] hover:text-white"
                        }
                      >
                        {shortCompetitionLabel(c.title)} ({count})
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-[#262A36] pt-3.5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div
                    className="flex flex-wrap items-center gap-1.5"
                    role="group"
                    aria-label="Lọc đội theo mảng kỹ năng đang thiếu"
                  >
                    <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-[#8E96AB]">
                      Vai trò cần bù:
                    </span>
                    <button
                      type="button"
                      aria-pressed={teamsRoleFilter === "all"}
                      onClick={() => setTeamsRoleFilter("all")}
                      className={
                        teamsRoleFilter === "all"
                          ? "rounded-full border border-[#6C86FF]/60 bg-[#3350C8]/30 px-3 py-1 text-[12px] font-semibold text-white"
                          : "rounded-full border border-[#2D3240] bg-[#14161A] px-3 py-1 text-[12px] text-[#A8B0C4] hover:text-white"
                      }
                    >
                      Tất cả
                    </button>
                    {PILLARS.map((p) => (
                      <button
                        key={p}
                        type="button"
                        aria-pressed={teamsRoleFilter === p}
                        onClick={() => setTeamsRoleFilter(p)}
                        className={
                          teamsRoleFilter === p
                            ? "inline-flex items-center gap-1 rounded-full border border-[#6C86FF]/60 bg-[#3350C8]/30 px-3 py-1 text-[12px] font-semibold text-white"
                            : "inline-flex items-center gap-1 rounded-full border border-[#2D3240] bg-[#14161A] px-3 py-1 text-[12px] text-[#A8B0C4] hover:text-white"
                        }
                      >
                        <PillarIcon pillar={p} className="h-3 w-3" />
                        <span>Cần {ROLE_PILLAR_META[p].short}</span>
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={openSoloProfileModal}
                    className="dark-btn-outline px-3 py-1.5 text-[12px]"
                  >
                    Đăng hồ sơ tìm đội
                  </button>
                </div>
              </div>
            </div>

            {/* Breathable 2-Column Recruiting Teams Grid */}
            {filteredRecruitingTeams.length === 0 ? (
              <div className="dark-card p-12 text-center">
                <p className="text-[16px] font-semibold text-white">
                  Không có đội nào khớp bộ lọc hiện tại
                </p>
                <p className="mt-1 text-[14px] text-[#9BA3B8]">
                  Bạn có thể xóa bộ lọc, hỏi Hustly AI hoặc tự tạo đội mới để
                  tuyển đồng đội.
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setTeamsCompFilter("all");
                      setTeamsRoleFilter("all");
                    }}
                    className="dark-btn-outline text-[13px]"
                  >
                    Xem tất cả đội đang tuyển
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode("ai")}
                    className="dark-btn-primary text-[13px]"
                  >
                    Hỏi AI Gợi ý ghép đội
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {filteredRecruitingTeams.map((t) => {
                  const comp = competitionCatalog.find(
                    (c) => c.id === t.competitionId
                  );
                  const tAnalysis = analyzeMembers(
                    t.members,
                    t.competitionType
                  );
                  const leaderName = getLeaderName(t);
                  const statusMeta = comp
                    ? STATUS_BADGE_MAP[comp.status]
                    : STATUS_BADGE_MAP.open;
                  const sentInfo = sentRequestByTeamId.get(t.id);

                  return (
                    <article
                      key={t.id}
                      className="dark-card-hover flex flex-col justify-between gap-4 p-5"
                    >
                      <div className="space-y-3">
                        {/* Competition Pill & Status */}
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          {comp ? (
                            <Link
                              href={`/competitions/${comp.slug}`}
                              className="truncate rounded-full border border-[#323746] bg-[#14161A] px-2.5 py-0.5 text-[11px] font-medium text-[#C6D2FF] transition-colors hover:border-[#6C86FF] hover:text-white"
                            >
                              {comp.title}
                            </Link>
                          ) : (
                            <span className="rounded-full border border-[#323746] bg-[#14161A] px-2.5 py-0.5 text-[11px] text-[#C6CCE0]">
                              {t.competitionId}
                            </span>
                          )}
                          <span
                            className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${statusMeta.className}`}
                          >
                            {statusMeta.label}
                          </span>
                        </div>

                        {/* Team Identity & Balance */}
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <span
                              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#3350C8]/30 text-[12px] font-bold text-[#C6D2FF] ring-1 ring-[#6C86FF]/35"
                              aria-hidden="true"
                            >
                              {getMonogram(t.name)}
                            </span>
                            <div>
                              <h3 className="text-[17px] font-bold text-white">
                                Đội {t.name}
                              </h3>
                              <div className="text-[12px] text-[#9BA3B8]">
                                {COMPETITION_BLUEPRINTS[t.competitionType]
                                  .labelVi}{" "}
                                · {t.members.length}/{t.maxSize} thành viên
                              </div>
                            </div>
                          </div>

                          <span
                            className={
                              tAnalysis.status === "balanced"
                                ? "rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[12px] font-semibold text-emerald-300"
                                : tAnalysis.status === "warning"
                                  ? "rounded-full bg-amber-500/15 px-2.5 py-0.5 font-mono text-[12px] font-semibold text-amber-300"
                                  : "rounded-full bg-rose-500/15 px-2.5 py-0.5 font-mono text-[12px] font-semibold text-rose-300"
                            }
                          >
                            {tAnalysis.balanceScore}% cân bằng
                          </span>
                        </div>

                        {/* Missing Roles */}
                        <div className="flex flex-wrap items-center gap-1.5 text-[12px]">
                          {tAnalysis.criticalGaps.length > 0 ? (
                            <>
                              <span className="font-semibold text-rose-300">
                                Đang thiếu:
                              </span>
                              {tAnalysis.criticalGaps.map((gap) => (
                                <span
                                  key={gap}
                                  className="inline-flex items-center gap-1 rounded-full border border-rose-500/35 bg-rose-500/15 px-2.5 py-0.5 font-semibold text-rose-200"
                                >
                                  <PillarIcon
                                    pillar={gap}
                                    className="h-3 w-3"
                                  />
                                  {ROLE_PILLAR_META[gap].short}
                                </span>
                              ))}
                            </>
                          ) : tAnalysis.secondaryGaps.length > 0 ? (
                            <>
                              <span className="font-semibold text-amber-300">
                                Cần bổ sung:
                              </span>
                              {tAnalysis.secondaryGaps.map((gap) => (
                                <span
                                  key={gap}
                                  className="inline-flex items-center gap-1 rounded-full border border-amber-500/35 bg-amber-500/15 px-2.5 py-0.5 font-semibold text-amber-200"
                                >
                                  <PillarIcon
                                    pillar={gap}
                                    className="h-3 w-3"
                                  />
                                  {ROLE_PILLAR_META[gap].short}
                                </span>
                              ))}
                            </>
                          ) : (
                            <span className="text-emerald-300">
                              Đã đủ các mảng chính · còn chỗ trống
                            </span>
                          )}
                        </div>

                        {/* Current Member Chips */}
                        <div className="flex flex-wrap gap-1.5">
                          {t.members.map((m) => (
                            <span
                              key={m.id}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-[#2A2E3A] bg-[#14161A] px-2.5 py-1 text-[12px] text-[#C6CCE0]"
                            >
                              <span className="font-semibold text-white">
                                {m.name}
                              </span>
                              <span className="text-[#8E96AB]">
                                ({ROLE_PILLAR_META[m.rolePillar].short})
                              </span>
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Transparent Leader Approval & Actions Footer */}
                      <div className="space-y-3 border-t border-[#262A36] pt-3.5">
                        <div className="text-[12px] text-[#9BA3B8]">
                          Trưởng nhóm duyệt:{" "}
                          <strong className="font-semibold text-white">
                            {leaderName}
                          </strong>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {sentInfo ? (
                            <span
                              className={
                                sentInfo.liveStatus === "accepted"
                                  ? "inline-flex items-center gap-1.5 rounded-[10px] border border-emerald-500/35 bg-emerald-500/15 px-3.5 py-2 text-[13px] font-semibold text-emerald-200"
                                  : sentInfo.liveStatus === "rejected"
                                    ? "inline-flex items-center gap-1.5 rounded-[10px] border border-rose-500/35 bg-rose-500/15 px-3.5 py-2 text-[13px] font-semibold text-rose-200"
                                    : "inline-flex items-center gap-1.5 rounded-[10px] border border-amber-500/35 bg-amber-500/15 px-3.5 py-2 text-[13px] font-semibold text-amber-200"
                              }
                            >
                              {sentInfo.liveStatus === "accepted"
                                ? "Đã được nhận vào đội!"
                                : sentInfo.liveStatus === "rejected"
                                  ? "Đã bị từ chối"
                                  : "Đã gửi đơn"}
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openApplyModal(t)}
                              className="dark-btn-primary py-2 text-[13px]"
                            >
                              Xin gia nhập đội
                            </button>
                          )}

                          {comp && (
                            <Link
                              href={`/competitions/${comp.slug}?tab=community`}
                              className="dark-btn-outline py-2 text-[13px]"
                            >
                              Chat tổng cuộc thi
                            </Link>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          /* ================= TAB 3: TEAM LEADER STUDIO ================= */
          <div
            id="matching-panel-leader"
            role="tabpanel"
            aria-labelledby="matching-mode-leader"
            className="mt-6 space-y-5"
          >
            {/* Team Switcher + Create Team + Competition Type Pills */}
            <div className="dark-card p-4 sm:p-5">
              <div className="flex flex-col justify-between gap-3.5 md:flex-row md:items-center">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[12px] font-semibold uppercase tracking-wider text-[#8E96AB]">
                    Đội đang xem:
                  </span>
                  <div
                    className="flex flex-wrap items-center gap-2"
                    role="group"
                    aria-label="Chuyển đổi đội thi"
                  >
                    {teams.map((t) => {
                      const activeTeamId = team?.id ?? "";
                      const active = Boolean(activeTeamId) && t.id === activeTeamId;
                      const pendingForT = joinRequests.filter(
                        (jr) => jr.teamId === t.id && jr.status === "pending"
                      ).length;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => {
                            setTeamId(t.id);
                            setCompOverride(null);
                            setToast(null);
                          }}
                          className={
                            active
                              ? "inline-flex items-center gap-2 rounded-xl border border-white bg-white px-3 py-1.5 text-[13px] font-semibold text-[#0B0F1C] shadow-sm transition-all"
                              : "inline-flex items-center gap-2 rounded-xl border border-[#2D3240] bg-[#14161A] px-3 py-1.5 text-[13px] font-medium text-[#C6CCE0] transition-colors hover:border-[#4B556F] hover:text-white"
                          }
                        >
                          <span
                            className={
                              active
                                ? "flex h-6 w-6 items-center justify-center rounded-full bg-[#3350C8] text-[10px] font-bold text-white"
                                : "flex h-6 w-6 items-center justify-center rounded-full bg-[#252935] text-[10px] font-semibold text-[#D1D6E4]"
                            }
                            aria-hidden="true"
                          >
                            {getMonogram(t.name)}
                          </span>
                          <span>{t.name}</span>
                          <span
                            className={
                              active
                                ? "rounded-full bg-[#EEF2FF] px-1.5 py-0.5 font-mono text-[11px] font-bold text-[#3350C8]"
                                : "rounded-full bg-[#252935] px-1.5 py-0.5 font-mono text-[11px] text-[#9BA3B8]"
                            }
                          >
                            {t.members.length}/{t.maxSize}
                          </span>
                          {pendingForT > 0 && (
                            <span
                              className="h-2 w-2 rounded-full bg-amber-400"
                              title={`${pendingForT} đơn xin gia nhập đang chờ duyệt`}
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setCreateError(null);
                    setShowCreateTeam(true);
                  }}
                  className="inline-flex shrink-0 items-center justify-center self-start rounded-[10px] border border-[#6C86FF]/45 bg-[#3350C8]/25 px-3.5 py-2 text-[13px] font-semibold text-[#D8E1FF] transition-colors hover:border-[#6C86FF] hover:bg-[#3350C8]/40 hover:text-white md:self-auto"
                >
                  + Tạo đội mới
                </button>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#262A36] pt-3.5">
                <span className="text-[12px] font-semibold uppercase tracking-wider text-[#8E96AB]">
                  Khung thể loại:
                </span>
                <div
                  className="flex flex-wrap gap-1.5"
                  role="group"
                  aria-label="Chọn thể loại cuộc thi"
                >
                  {COMP_TYPES.map((ct) => {
                    const active = compType === ct.id;
                    return (
                      <button
                        key={ct.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setCompOverride(ct.id)}
                        className={
                          active
                            ? "rounded-full border border-[#6C86FF]/60 bg-[#3350C8]/30 px-3 py-1 text-[12px] font-semibold text-white"
                            : "rounded-full border border-[#2D3240] bg-[#14161A] px-3 py-1 text-[12px] font-medium text-[#A8B0C4] transition-colors hover:border-[#4B556F] hover:text-white"
                        }
                      >
                        {ct.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Clean Leader Session Bar */}
            <div className="dark-card px-5 py-3.5">
              {participant ? (
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div className="flex flex-wrap items-center gap-2.5 text-[13px]">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/15 px-2.5 py-0.5 font-semibold text-emerald-300">
                      <span
                        className="h-1.5 w-1.5 rounded-full bg-emerald-400"
                        aria-hidden="true"
                      />
                      Phiên trưởng nhóm
                    </span>
                    <span className="font-semibold text-white">
                      {participant.fullName}
                    </span>
                    <span className="break-all font-mono text-[12px] text-[#9BA3B8]">
                      ({participant.email})
                    </span>
                    <span className="rounded-md border border-[#6C86FF]/35 bg-[#3350C8]/25 px-2 py-0.5 text-[12px] font-semibold text-[#C6D2FF]">
                      Đội {participant.teamName}
                    </span>
                    {team && participant.teamId !== team.id && !isOrganizer && (
                      <span className="rounded-md border border-amber-500/35 bg-amber-500/15 px-2 py-0.5 text-[12px] font-medium text-amber-200">
                        Đang xem đội {team.name} — cần phiên đúng đội để chỉnh
                        sửa
                      </span>
                    )}
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {isDemoMode &&
                      team &&
                      participant.teamId !== team.id &&
                      DEMO_LEADER_PRESETS[team.id] && (
                        <button
                          type="button"
                          disabled={authBusy}
                          onClick={() =>
                            void signInParticipant(
                              DEMO_LEADER_PRESETS[team.id].email,
                              team.id,
                              DEMO_LEADER_PRESETS[team.id].competitionId
                            )
                          }
                          className="rounded-lg border border-[#6C86FF]/40 bg-[#3350C8]/25 px-3 py-1.5 text-[12px] font-semibold text-[#C6D2FF] transition-colors hover:border-[#6C86FF] hover:text-white disabled:opacity-50"
                        >
                          Chuyển sang {DEMO_LEADER_PRESETS[team.id].label}
                        </button>
                      )}
                    <button
                      type="button"
                      disabled={authBusy}
                      onClick={() => void handleParticipantLogout()}
                      className="dark-btn-outline px-3 py-1.5 text-[12px]"
                    >
                      Đăng xuất phiên
                    </button>
                  </div>
                </div>
              ) : isOrganizer ? (
                <div className="flex items-center gap-2.5 text-[13px] text-emerald-200">
                  <span
                    className="h-2 w-2 rounded-full bg-emerald-400"
                    aria-hidden="true"
                  />
                  <span>
                    Đang truy cập bằng phiên Ban tổ chức — có toàn quyền mời, gỡ
                    thành viên và duyệt đơn gia nhập.
                  </span>
                </div>
              ) : (
                <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
                  <div className="flex items-start gap-2.5 text-[13px] text-[#A8B0C4]">
                    <svg
                      viewBox="0 0 20 20"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={1.75}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#93B4FF]"
                      aria-hidden="true"
                    >
                      <path d="M10 2.5l6 2.4v4.6c0 3.7-2.5 6.8-6 8-3.5-1.2-6-4.3-6-8V4.9l6-2.4z" />
                      <rect x="7.5" y="9" width="5" height="4" rx="0.8" />
                      <path d="M8.7 9V7.8a1.3 1.3 0 0 1 2.6 0V9" />
                    </svg>
                    <span>
                      Đăng nhập bằng email trưởng nhóm đã đăng ký để mời ứng
                      viên hoặc duyệt đơn xin vào đội.
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <form
                      onSubmit={handleLeaderFormSubmit}
                      className="flex flex-1 items-center gap-2 sm:flex-initial"
                    >
                      <label htmlFor="matching-leader-email" className="sr-only">
                        Email trưởng nhóm đã đăng ký
                      </label>
                      <input
                        id="matching-leader-email"
                        type="email"
                        value={authEmail}
                        onChange={(e) => setAuthEmail(e.target.value)}
                        placeholder="Email trưởng nhóm..."
                        required
                        className="dark-input h-[38px] min-w-[190px] py-1 text-[13px] sm:w-[220px]"
                      />
                      <button
                        type="submit"
                        disabled={authBusy}
                        className="dark-btn-primary h-[38px] shrink-0 px-4 py-0 text-[13px]"
                      >
                        {authBusy ? "Đang vào..." : "Đăng nhập"}
                      </button>
                    </form>

                    {isDemoMode && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          disabled={authBusy}
                          onClick={() =>
                            void signInParticipant(
                              DEMO_LEADER_PRESETS["team-orbit-zero"].email,
                              "team-orbit-zero",
                              DEMO_LEADER_PRESETS["team-orbit-zero"]
                                .competitionId
                            )
                          }
                          className="rounded-lg border border-[#6C86FF]/40 bg-[#3350C8]/25 px-2.5 py-1.5 text-[12px] font-semibold text-[#C6D2FF] transition-colors hover:border-[#6C86FF] hover:text-white disabled:opacity-50"
                        >
                          Demo OrbitZero
                        </button>
                        <button
                          type="button"
                          disabled={authBusy}
                          onClick={() =>
                            void signInParticipant(
                              DEMO_LEADER_PRESETS["team-nova-biz"].email,
                              "team-nova-biz",
                              DEMO_LEADER_PRESETS["team-nova-biz"].competitionId
                            )
                          }
                          className="rounded-lg border border-[#6C86FF]/40 bg-[#3350C8]/25 px-2.5 py-1.5 text-[12px] font-semibold text-[#C6D2FF] transition-colors hover:border-[#6C86FF] hover:text-white disabled:opacity-50"
                        >
                          Demo NovaCase
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {!team ? (
              <div className="dark-card p-12 text-center text-[15px] text-[#A8B0C4]">
                Chưa có đội nào khả dụng. Hãy nhấn &ldquo;Tạo đội mới&rdquo; để
                bắt đầu.
              </div>
            ) : (
              <div className="grid gap-6 lg:grid-cols-12">
                {/* LEFT: Team Health, Roster & Join Requests */}
                <section className="space-y-5 lg:col-span-5">
                  {/* Hero Team Diagnostic Card */}
                  <div className="dark-card p-6">
                    <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
                      <BalanceRingGauge
                        score={analysis.balanceScore}
                        status={analysis.status}
                      />

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-md border border-[#6C86FF]/35 bg-[#3350C8]/25 px-2.5 py-0.5 text-[12px] font-semibold text-[#C6D2FF]">
                            {blueprint.labelVi}
                          </span>
                          <span className="rounded-full border border-[#2E3342] bg-[#14161A] px-2.5 py-0.5 font-mono text-[12px] font-medium text-[#C6CCE0]">
                            {team.members.length}/{team.maxSize} người
                          </span>
                        </div>

                        <h2 className="mt-2 truncate text-[22px] font-bold tracking-tight text-white">
                          Đội {team.name}
                        </h2>

                        <div className="mt-1.5 flex items-center gap-1.5 text-[13px] font-medium">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{
                              backgroundColor:
                                analysis.status === "balanced"
                                  ? "#10B981"
                                  : analysis.status === "warning"
                                    ? "#F59E0B"
                                    : "#F43F5E",
                            }}
                            aria-hidden="true"
                          />
                          <span
                            className={
                              analysis.status === "balanced"
                                ? "text-emerald-300"
                                : analysis.status === "warning"
                                  ? "text-amber-300"
                                  : "text-rose-300"
                            }
                          >
                            {analysis.status === "balanced"
                              ? "Sẵn sàng thi đấu"
                              : analysis.status === "warning"
                                ? "Gần hoàn thiện khung vai trò"
                                : "Thiếu vai trò cốt lõi"}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Hustly Tribes Coverage + Quick Guide */}
                    <div className="mt-5 rounded-xl border border-[#262A36] bg-[#14161A] p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[#D1D6E4]">
                            Độ phủ Hustly Tribes
                          </span>
                          <span className="font-mono font-semibold text-[#9BA3B8]">
                            {distinctTribesCount}/4
                          </span>
                        </div>
                        <button
                          type="button"
                          aria-expanded={showTribesGuide}
                          aria-controls="tribes-guide-panel"
                          onClick={() => setShowTribesGuide((prev) => !prev)}
                          className="inline-flex items-center gap-1 text-[12px] font-medium text-[#93B4FF] underline underline-offset-2 hover:text-white"
                        >
                          <span>4 Hustly Tribes là gì?</span>
                        </button>
                      </div>

                      <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                        {TRIBE_ORDER.map((tId) => {
                          const tribe = TRIBES[tId];
                          const count = analysis.tribeCounts[tId];
                          const active = count > 0;
                          const style = TRIBE_DARK_STYLE[tId];
                          return (
                            <div
                              key={tId}
                              title={`${tribe.name} — ${tribe.titleVi}: ${active ? `${count} thành viên` : "Chưa có"}`}
                              className={
                                active
                                  ? `flex items-center justify-between gap-1.5 rounded-lg border px-2.5 py-1.5 text-[12px] font-semibold ${style.pill}`
                                  : "flex items-center justify-between gap-1.5 rounded-lg border border-dashed border-[#323746] bg-[#1B1E26] px-2.5 py-1.5 text-[12px] font-medium text-[#8E96AB]"
                              }
                            >
                              <span className="flex items-center gap-1.5 truncate">
                                <span
                                  className="h-2 w-2 shrink-0 rounded-full"
                                  style={{
                                    backgroundColor: active
                                      ? style.dot
                                      : "transparent",
                                    border: active
                                      ? "none"
                                      : "1.5px solid #6B7280",
                                  }}
                                  aria-hidden="true"
                                />
                                <span className="truncate">{tribe.name}</span>
                              </span>
                              <span className="font-mono text-[11px]">
                                {active ? count : "0"}
                              </span>
                            </div>
                          );
                        })}
                      </div>

                      {showTribesGuide && (
                        <div
                          id="tribes-guide-panel"
                          className="mt-3 space-y-2 border-t border-[#262A36] pt-3 text-[12px]"
                        >
                          {TRIBE_ORDER.map((tId) => {
                            const tribe = TRIBES[tId];
                            const style = TRIBE_DARK_STYLE[tId];
                            return (
                              <div
                                key={tId}
                                className="flex items-start gap-2.5 text-[#A8B0C4]"
                              >
                                <span
                                  className={`mt-0.5 shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${style.pill}`}
                                >
                                  {tribe.name} · {tribe.titleVi}
                                </span>
                                <span className="leading-relaxed">
                                  {tribe.descriptionVi}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Diagnostic Status Banner */}
                    <div
                      role="status"
                      className={
                        analysis.status === "balanced"
                          ? "mt-5 flex gap-3 rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-4 text-[14px] text-emerald-200"
                          : analysis.status === "warning"
                            ? "mt-5 flex gap-3 rounded-xl border border-amber-500/35 bg-amber-500/10 p-4 text-[14px] text-amber-200"
                            : "mt-5 flex gap-3 rounded-xl border border-rose-500/35 bg-rose-500/10 p-4 text-[14px] text-rose-200"
                      }
                    >
                      <div className="mt-0.5 shrink-0" aria-hidden="true">
                        {analysis.status === "balanced" ? (
                          <svg
                            viewBox="0 0 20 20"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={1.9}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="h-5 w-5 text-emerald-300"
                          >
                            <path d="M10 2.5l6 2.5v4.5c0 3.7-2.5 6.8-6 8-3.5-1.2-6-4.3-6-8V5l6-2.5z" />
                            <polyline points="7.3 10.2 9.2 12.1 13 8.2" />
                          </svg>
                        ) : (
                          <svg
                            viewBox="0 0 20 20"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={1.9}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className={
                              analysis.status === "warning"
                                ? "h-5 w-5 text-amber-300"
                                : "h-5 w-5 text-rose-300"
                            }
                          >
                            <path d="M10 3L2.6 16.2a1 1 0 0 0 .86 1.5h13.08a1 1 0 0 0 .86-1.5L10 3z" />
                            <line x1="10" y1="8.2" x2="10" y2="12" />
                            <circle
                              cx="10"
                              cy="14.5"
                              r="0.6"
                              fill="currentColor"
                            />
                          </svg>
                        )}
                      </div>
                      <div>
                        <div className="font-semibold leading-snug text-white">
                          {analysis.headlineVi}
                        </div>
                        <p className="mt-1 text-[13px] leading-relaxed">
                          {analysis.detailVi}
                        </p>
                      </div>
                    </div>

                    {/* 4-Pillar Progress Bars */}
                    <div className="mt-6">
                      <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#8E96AB]">
                        <span>4 Trụ cột kỹ năng</span>
                        <span>Hiện có / Mục tiêu</span>
                      </div>

                      <div className="mt-3.5 space-y-4">
                        {PILLARS.map((p) => {
                          const meta = ROLE_PILLAR_META[p];
                          const cur = analysis.counts[p];
                          const target = blueprint.target[p];
                          const missing = analysis.criticalGaps.includes(p);
                          const secondaryGap =
                            analysis.secondaryGaps.includes(p);
                          const satisfied = target > 0 && cur >= target;
                          const pct =
                            target === 0
                              ? cur > 0
                                ? 100
                                : 0
                              : Math.min(100, Math.round((cur / target) * 100));

                          const fillColor = missing
                            ? "#F43F5E"
                            : target === 0
                              ? "#64748B"
                              : satisfied
                                ? "#10B981"
                                : "#6C86FF";

                          return (
                            <div key={p}>
                              <div className="flex items-center justify-between gap-2 text-[14px]">
                                <div className="flex min-w-0 items-center gap-2.5">
                                  <span
                                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${PILLAR_ICON_DARK[p]}`}
                                  >
                                    <PillarIcon
                                      pillar={p}
                                      className="h-3.5 w-3.5"
                                    />
                                  </span>
                                  <span className="truncate font-medium text-white">
                                    {meta.labelVi}
                                  </span>
                                  {missing && (
                                    <span className="shrink-0 rounded-full bg-rose-500/20 px-2 py-0.5 text-[11px] font-semibold text-rose-300">
                                      Thiếu
                                    </span>
                                  )}
                                  {!missing && secondaryGap && (
                                    <span className="shrink-0 rounded-full bg-amber-500/20 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                                      Bổ sung
                                    </span>
                                  )}
                                  {!missing && satisfied && (
                                    <span className="shrink-0 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                                      Đủ
                                    </span>
                                  )}
                                </div>
                                <span
                                  className={
                                    target === 0
                                      ? "shrink-0 whitespace-nowrap text-[12px] font-medium text-[#9BA3B8]"
                                      : "shrink-0 font-mono text-[13px] font-semibold text-[#C6CCE0] tabular-nums"
                                  }
                                >
                                  {target === 0
                                    ? cur > 0
                                      ? `Ngoài khung (có ${cur})`
                                      : "Ngoài khung"
                                    : `${cur}/${target}`}
                                </span>
                              </div>

                              <div
                                role="progressbar"
                                aria-label={`Độ phủ mảng ${meta.labelVi}`}
                                aria-valuenow={pct}
                                aria-valuemin={0}
                                aria-valuemax={100}
                                className={`mt-2 h-2 overflow-hidden rounded-full ${
                                  missing ? "bg-rose-500/20" : "bg-[#262B38]"
                                }`}
                              >
                                <div
                                  className="h-full rounded-full transition-all duration-300"
                                  style={{
                                    width: `${pct}%`,
                                    backgroundColor: fillColor,
                                  }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Current Team Roster Card */}
                  <div className="dark-card p-6">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <h2 className="text-[17px] font-semibold text-white">
                          Thành viên hiện tại
                        </h2>
                        <p className="mt-0.5 text-[13px] text-[#9BA3B8]">
                          Còn trống{" "}
                          {Math.max(0, team.maxSize - team.members.length)} vị
                          trí trong đội hình
                        </p>
                      </div>

                      <div
                        role="img"
                        className="flex items-center gap-1.5"
                        aria-label={`Đã có ${team.members.length} trên ${team.maxSize} thành viên`}
                      >
                        {Array.from({ length: team.maxSize }).map((_, idx) => (
                          <span
                            key={idx}
                            className={
                              idx < team.members.length
                                ? "h-2.5 w-2.5 rounded-full bg-[#6C86FF]"
                                : "h-2.5 w-2.5 rounded-full border border-dashed border-[#525A70] bg-[#14161A]"
                            }
                            aria-hidden="true"
                          />
                        ))}
                      </div>
                    </div>

                    <div className="mt-5 divide-y divide-[#262A36]">
                      {team.members.map((m) => {
                        const tStyle = TRIBE_DARK_STYLE[m.tribe];
                        const initials = m.initials || getMonogram(m.name);
                        return (
                          <div
                            key={m.id}
                            className="flex items-start justify-between gap-3 py-3.5 first:pt-0 last:pb-0"
                          >
                            <div className="flex min-w-0 flex-1 items-start gap-3.5">
                              <div
                                className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[13px] font-bold ring-2 ring-offset-2 ring-offset-[#1B1E26] ${tStyle.avatarBg} ${tStyle.avatarText} ${tStyle.avatarRing}`}
                                aria-hidden="true"
                              >
                                {initials}
                              </div>

                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-[15px] font-semibold text-white">
                                    {m.name}
                                  </span>
                                  {m.isLeader && (
                                    <span className="inline-flex items-center gap-1 rounded-full border border-[#6C86FF]/35 bg-[#3350C8]/25 px-2 py-0.5 text-[11px] font-semibold text-[#C6D2FF]">
                                      Trưởng nhóm
                                    </span>
                                  )}
                                  <span
                                    className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${tStyle.pill}`}
                                  >
                                    {TRIBES[m.tribe].name}
                                  </span>
                                </div>
                                <div className="mt-0.5 text-[13px] font-medium leading-snug text-[#D1D6E4]">
                                  {m.roleTitle}
                                </div>
                                <div className="text-[12px] leading-snug text-[#9BA3B8]">
                                  {m.university}
                                </div>
                              </div>
                            </div>

                            {canManageTeam && !m.isLeader && (
                              <button
                                type="button"
                                disabled={busyId === m.id}
                                aria-label={`Gỡ ${m.name} khỏi đội ${team.name}`}
                                onClick={() => void handleRemove(m.id, m.name)}
                                className="mt-1 inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#323746] bg-[#14161A] px-2.5 py-1.5 text-[12px] font-medium text-[#C6CCE0] transition-colors hover:border-rose-500/60 hover:bg-rose-500/15 hover:text-rose-200 disabled:opacity-50"
                              >
                                Gỡ
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Pending Join Requests Card */}
                  <div className="dark-card p-6">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-[17px] font-semibold text-white">
                        Đơn xin gia nhập
                      </h2>
                      {teamPendingRequests.length > 0 && (
                        <span className="rounded-full border border-amber-500/35 bg-amber-500/15 px-2.5 py-0.5 font-mono text-[12px] font-semibold text-amber-300">
                          {teamPendingRequests.length} chờ duyệt
                        </span>
                      )}
                    </div>

                    <p className="mt-2 rounded-xl border border-[#262A36] bg-[#14161A] px-3.5 py-2.5 text-[12px] leading-relaxed text-[#A8B0C4]">
                      Quy trình duyệt thành viên: Trưởng nhóm (Leader) của đội
                      là người trực tiếp xem xét và bấm{" "}
                      <strong className="text-white">Chấp nhận</strong> hoặc{" "}
                      <strong className="text-white">Từ chối</strong> đơn xin
                      gia nhập.
                    </p>

                    {teamPendingRequests.length === 0 ? (
                      <p className="mt-3 text-[13px] text-[#9BA3B8]">
                        Chưa có đơn xin gia nhập nào đang chờ cho đội{" "}
                        {team.name}.
                      </p>
                    ) : !canManageTeam ? (
                      <div
                        role="status"
                        className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-[13px] text-amber-200"
                      >
                        Có{" "}
                        <strong>
                          {teamPendingRequests.length} đơn xin gia nhập
                        </strong>{" "}
                        đang chờ trưởng nhóm{" "}
                        <strong>{getLeaderName(team)}</strong> đăng nhập duyệt.
                      </div>
                    ) : (
                      <div className="mt-4 space-y-3">
                        {teamPendingRequests.map((jr) => {
                          const tStyle = TRIBE_DARK_STYLE[jr.tribe];
                          return (
                            <div
                              key={jr.id}
                              className="rounded-xl border border-[#2D3240] bg-[#14161A] p-4"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-[14px] font-semibold text-white">
                                    {jr.applicantName}
                                  </span>
                                  <span
                                    className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${tStyle.pill}`}
                                  >
                                    {TRIBES[jr.tribe].name}
                                  </span>
                                </div>
                                <span className="font-mono text-[11px] text-[#8E96AB]">
                                  {formatShortTime(jr.createdAt)}
                                </span>
                              </div>

                              <div className="mt-1 text-[12px] text-[#C6CCE0]">
                                {jr.roleTitle} · {jr.university}
                              </div>
                              {jr.applicantEmail && (
                                <div className="mt-0.5 break-all font-mono text-[12px] text-[#9BA3B8]">
                                  {jr.applicantEmail}
                                </div>
                              )}

                              <div className="mt-2 flex flex-wrap gap-1.5">
                                {jr.skills.map((sk) => (
                                  <span
                                    key={sk}
                                    className="rounded-md bg-[#252935] px-2 py-0.5 text-[11px] font-medium text-[#D1D6E4]"
                                  >
                                    {sk}
                                  </span>
                                ))}
                              </div>

                              <p className="mt-2.5 text-[13px] leading-relaxed text-[#A8B0C4]">
                                &ldquo;{jr.noteVi}&rdquo;
                              </p>

                              <div className="mt-3 flex flex-wrap gap-2">
                                <button
                                  type="button"
                                  disabled={busyId === jr.id || isFull}
                                  onClick={() =>
                                    void handleJoinRequestDecision(
                                      jr.id,
                                      jr.applicantName,
                                      "accept"
                                    )
                                  }
                                  className="dark-btn-primary px-3.5 py-1.5 text-[12px]"
                                >
                                  {isFull ? "Đội đã đầy" : "Chấp nhận"}
                                </button>
                                <button
                                  type="button"
                                  disabled={busyId === jr.id}
                                  onClick={() =>
                                    void handleJoinRequestDecision(
                                      jr.id,
                                      jr.applicantName,
                                      "reject"
                                    )
                                  }
                                  className="dark-btn-outline px-3.5 py-1.5 text-[12px]"
                                >
                                  Từ chối
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </section>

                {/* RIGHT: Candidate Suggestions */}
                <section className="lg:col-span-7">
                  <div className="dark-card flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                    <div>
                      <div className="flex items-center gap-2.5">
                        <h2 className="text-[18px] font-semibold text-white">
                          Đề xuất đồng đội
                        </h2>
                        <span className="rounded-full border border-[#6C86FF]/35 bg-[#3350C8]/25 px-2.5 py-0.5 font-mono text-[12px] font-semibold text-[#C6D2FF]">
                          {ranked.length}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[13px] text-[#9BA3B8]">
                        {gapFillerCount > 0
                          ? `${gapFillerCount} ứng viên khả dụng bù trực tiếp mảng đội đang thiếu.`
                          : "Đội đã phủ các mảng trọng yếu cho khung thể loại này."}
                      </p>
                    </div>

                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#323746] bg-[#14161A] px-3.5 py-1.5 text-[13px] font-medium text-[#D1D6E4] transition-colors hover:border-[#6C86FF]/60">
                      <input
                        type="checkbox"
                        checked={onlyGaps}
                        onChange={(e) => setOnlyGaps(e.target.checked)}
                        className="h-4 w-4 rounded accent-[#3B82F6]"
                      />
                      <span>Chỉ hiện người bù lỗ hổng</span>
                    </label>
                  </div>

                  {ranked.length === 0 ? (
                    <div className="dark-card mt-4 flex flex-col items-center p-12 text-center">
                      <p className="text-[16px] font-semibold text-white">
                        Đội đã đủ tất cả vai trò cần bù
                      </p>
                      <p className="mt-1 max-w-md text-[14px] text-[#9BA3B8]">
                        Không còn ứng viên nào thuộc lỗ hổng trống ở khung{" "}
                        {blueprint.labelVi}.
                      </p>
                      {onlyGaps && (
                        <button
                          type="button"
                          onClick={() => setOnlyGaps(false)}
                          className="dark-btn-outline mt-5"
                        >
                          Hiện tất cả ứng viên
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="mt-4 space-y-4">
                      {ranked.map((item) => {
                        const c = item.candidate;
                        const tStyle = TRIBE_DARK_STYLE[c.tribe];
                        const initials = c.initials || getMonogram(c.name);
                        const isRecommended =
                          !item.offBlueprint &&
                          (item.fillsCriticalGap || item.fillsSecondaryGap);
                        const blockedByOtherTeam = Boolean(
                          item.alreadyInOtherTeamName
                        );
                        const isHighlightCard =
                          isRecommended && !blockedByOtherTeam;
                        const disabled =
                          isFull ||
                          blockedByOtherTeam ||
                          !canManageTeam ||
                          busyId === c.id;

                        return (
                          <article
                            key={c.id}
                            className={
                              blockedByOtherTeam
                                ? "rounded-2xl border border-[#262A36] bg-[#171A21] p-5 opacity-80 sm:p-6"
                                : isHighlightCard
                                  ? "rounded-2xl border border-[#6C86FF]/45 bg-gradient-to-br from-[#1B1E26] via-[#1B1E26] to-[#1C2238] p-5 transition-colors hover:border-[#6C86FF]/75 sm:p-6"
                                  : "dark-card-hover p-5 sm:p-6"
                            }
                          >
                            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
                              <div className="flex min-w-0 flex-1 items-start gap-4">
                                <div
                                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 text-[14px] font-bold ${tStyle.avatarBg} ${tStyle.avatarText} ${tStyle.border}`}
                                  aria-hidden="true"
                                >
                                  {initials}
                                </div>

                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <h3 className="text-[17px] font-semibold text-white">
                                      {c.name}
                                    </h3>
                                    <span
                                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${tStyle.pill}`}
                                    >
                                      {TRIBES[c.tribe].name} ·{" "}
                                      {TRIBES[c.tribe].titleVi}
                                    </span>
                                    {item.fillsCriticalGap &&
                                      !item.offBlueprint &&
                                      !blockedByOtherTeam && (
                                        <span className="inline-flex items-center gap-1 rounded-full border border-[#6C86FF]/40 bg-[#3350C8]/25 px-2.5 py-0.5 text-[11px] font-semibold text-[#C6D2FF]">
                                          Bù mảng cốt lõi
                                        </span>
                                      )}
                                    {item.offBlueprint && (
                                      <span className="rounded-full border border-[#323746] bg-[#252935] px-2.5 py-0.5 text-[11px] font-medium text-[#9BA3B8]">
                                        Ngoài khung thể loại
                                      </span>
                                    )}
                                  </div>

                                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-[#9BA3B8]">
                                    <span className="inline-flex items-center gap-1.5 font-medium text-[#D1D6E4]">
                                      <PillarIcon
                                        pillar={c.rolePillar}
                                        className="h-3.5 w-3.5 shrink-0 text-[#93B4FF]"
                                      />
                                      {c.roleTitle}
                                    </span>
                                    <span>{c.university}</span>
                                    <span className="whitespace-nowrap rounded bg-[#252935] px-2 py-0.5 text-[12px] font-medium text-[#C6CCE0]">
                                      {c.pastCompetitions} cuộc thi
                                    </span>
                                  </div>

                                  <p className="mt-2.5 text-[14px] leading-relaxed text-[#C6CCE0]">
                                    {c.bioVi}
                                  </p>

                                  <div className="mt-3 flex flex-wrap gap-1.5">
                                    {c.skills.map((skill) => (
                                      <span
                                        key={skill}
                                        className="rounded-md border border-[#2E3342] bg-[#252935] px-2.5 py-0.5 text-[12px] font-medium text-[#D1D6E4]"
                                      >
                                        {skill}
                                      </span>
                                    ))}
                                  </div>

                                  <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-[#262A36] pt-3 text-[13px]">
                                    <span
                                      className={
                                        isHighlightCard
                                          ? "font-medium text-white"
                                          : "text-[#9BA3B8]"
                                      }
                                    >
                                      {item.reasonVi}
                                    </span>

                                    {!item.offBlueprint &&
                                      item.balanceDelta > 0 &&
                                      !blockedByOtherTeam && (
                                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/15 px-2.5 py-0.5 text-[12px] font-semibold text-emerald-300">
                                          +{item.balanceDelta}% cân bằng
                                        </span>
                                      )}

                                    {item.alreadyInOtherTeamName && (
                                      <span className="rounded-full border border-[#323746] bg-[#252935] px-2.5 py-0.5 text-[12px] font-medium text-[#A8B0C4]">
                                        Đã thuộc đội{" "}
                                        {item.alreadyInOtherTeamName}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>

                              <div className="flex shrink-0 sm:flex-col sm:items-end">
                                <button
                                  type="button"
                                  disabled={disabled}
                                  aria-label={`Mời ${c.name} vào đội ${team.name}`}
                                  onClick={() => void handleInvite(c)}
                                  className={
                                    disabled
                                      ? "inline-flex w-full cursor-not-allowed items-center justify-center gap-1.5 rounded-[10px] border border-[#2D3240] bg-[#14161A] px-4 py-2.5 text-[13px] font-medium text-[#8E96AB] sm:w-auto"
                                      : item.offBlueprint
                                        ? "dark-btn-outline w-full text-[#9BA3B8] sm:w-auto"
                                        : isRecommended
                                          ? "dark-btn-primary w-full sm:w-auto"
                                          : "dark-btn-outline w-full sm:w-auto"
                                  }
                                >
                                  <span>
                                    {blockedByOtherTeam
                                      ? "Đã có đội"
                                      : isFull
                                        ? "Đội đã đầy"
                                        : !canManageTeam
                                          ? "Cần phiên trưởng nhóm"
                                          : busyId === c.id
                                            ? "Đang thêm..."
                                            : item.offBlueprint
                                              ? "Ngoài khung"
                                              : isRecommended
                                                ? "Mời vào đội"
                                                : "Mời thêm"}
                                  </span>
                                </button>
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </section>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ================= SHARED CENTERED APPLY MODAL ================= */}
      {applyModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setApplyModal(null);
              setApplyError(null);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="apply-modal-title"
            className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#2E3446] bg-[#1B1E26] p-6 text-white shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#262A36] pb-4">
              <div>
                <h2
                  id="apply-modal-title"
                  className="text-[19px] font-bold text-white"
                >
                  Xin gia nhập đội {applyModal.team.name}
                </h2>
                <p className="mt-0.5 text-[12px] text-[#9BA3B8]">
                  {applyModal.competitionTitle}
                </p>
              </div>
              <button
                type="button"
                aria-label="Đóng hộp thoại xin gia nhập"
                onClick={() => {
                  setApplyModal(null);
                  setApplyError(null);
                }}
                className="rounded-lg p-1.5 text-[#9BA3B8] hover:bg-white/10 hover:text-white"
              >
                <svg
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  className="h-5 w-5"
                  aria-hidden="true"
                >
                  <line x1="5" y1="5" x2="15" y2="15" />
                  <line x1="15" y1="5" x2="5" y2="15" />
                </svg>
              </button>
            </div>

            {/* Transparent Leader Approval Notice */}
            <div className="mt-4 rounded-xl border border-[#6C86FF]/35 bg-[#3350C8]/15 px-3.5 py-2.5 text-[13px] text-[#D8E1FF]">
              <div>
                Người duyệt đơn:{" "}
                <strong className="font-semibold text-white">
                  {applyModal.leaderName}
                </strong>
              </div>
              <p className="mt-0.5 text-[12px] text-[#B8C5EE]">
                Đơn của bạn sẽ được gửi thẳng đến hộp thư của trưởng nhóm để
                duyệt.
              </p>
              {applyModal.aiPrefill &&
                (applyModal.aiPrefill.rolePillar ||
                  (applyModal.aiPrefill.skills &&
                    applyModal.aiPrefill.skills.length > 0) ||
                  applyModal.aiPrefill.university) && (
                  <p className="mt-1.5 border-t border-[#6C86FF]/25 pt-1.5 text-[11px] font-medium text-emerald-200">
                    Đã tự động điền vai trò &amp; kỹ năng từ hồ sơ bạn vừa chia
                    sẻ với Hustly AI.
                  </p>
                )}
            </div>

            <form
              onSubmit={(e) => void handleSubmitApplyModal(e)}
              className="mt-4 space-y-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8E96AB]">
                  Thông tin ứng viên
                </span>
                <button
                  type="button"
                  onClick={handleClearApplyProfile}
                  className="text-[12px] font-medium text-[#93B4FF] underline-offset-2 transition-colors hover:text-white hover:underline"
                >
                  Xóa nhanh / Nhập người mới
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="apply-name"
                    className="block text-[12px] font-semibold text-[#C6CCE0]"
                  >
                    Họ tên *
                  </label>
                  <input
                    id="apply-name"
                    type="text"
                    required
                    value={applyName}
                    onChange={(e) => setApplyName(e.target.value)}
                    placeholder="VD: Nguyễn Thảo Linh"
                    className="dark-input mt-1"
                  />
                </div>
                <div>
                  <label
                    htmlFor="apply-email"
                    className="block text-[12px] font-semibold text-[#C6CCE0]"
                  >
                    Email liên hệ *
                  </label>
                  <input
                    id="apply-email"
                    type="email"
                    required
                    value={applyEmail}
                    onChange={(e) => setApplyEmail(e.target.value)}
                    placeholder="ban@gmail.com"
                    className="dark-input mt-1"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="apply-uni"
                    className="block text-[12px] font-semibold text-[#C6CCE0]"
                  >
                    Trường học / Đơn vị
                  </label>
                  <div className="relative mt-1">
                    <select
                      id="apply-uni"
                      value={applyUni}
                      onChange={(e) => setApplyUni(e.target.value)}
                      style={CLEAN_SELECT_STYLE}
                      className="dark-input appearance-none pr-9"
                    >
                      {UNIVERSITIES_LIST.map((u) => (
                        <option
                          key={u}
                          value={u}
                          className="bg-[#12141A] text-white"
                        >
                          {u}
                        </option>
                      ))}
                    </select>
                    <svg
                      viewBox="0 0 16 16"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={1.8}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9BA3B8]"
                      aria-hidden="true"
                    >
                      <polyline points="4 6 8 10 12 6" />
                    </svg>
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="apply-role-title"
                    className="block text-[12px] font-semibold text-[#C6CCE0]"
                  >
                    Vai trò cụ thể
                  </label>
                  <input
                    id="apply-role-title"
                    type="text"
                    value={applyRoleTitle}
                    onChange={(e) => setApplyRoleTitle(e.target.value)}
                    placeholder="VD: UI/UX & Pitch Deck"
                    className="dark-input mt-1"
                  />
                </div>
              </div>

              {applyUni === OTHER_UNIVERSITY_LABEL && (
                <input
                  type="text"
                  value={applyCustomUni}
                  onChange={(e) => setApplyCustomUni(e.target.value)}
                  placeholder="Nhập tên trường hoặc đơn vị của bạn..."
                  aria-label="Tên trường hoặc đơn vị khác"
                  className="dark-input"
                />
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <span className="block text-[12px] font-semibold text-[#C6CCE0]">
                    Mảng kỹ năng
                  </span>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {PILLARS.map((p) => (
                      <button
                        key={p}
                        type="button"
                        aria-pressed={applyPillar === p}
                        onClick={() => {
                          setApplyPillar(p);
                          setApplyTribe(defaultTribeForPillar(p));
                        }}
                        className={
                          applyPillar === p
                            ? "rounded-lg border border-[#6C86FF] bg-[#3350C8]/30 px-2.5 py-1 text-[12px] font-semibold text-white"
                            : "rounded-lg border border-[#2D3240] bg-[#14161A] px-2.5 py-1 text-[12px] text-[#A8B0C4]"
                        }
                      >
                        {ROLE_PILLAR_META[p].short}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-[12px] font-semibold text-[#C6CCE0]">
                    Hustly Tribe
                  </span>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {TRIBE_ORDER.map((tId) => (
                      <button
                        key={tId}
                        type="button"
                        aria-pressed={applyTribe === tId}
                        onClick={() => setApplyTribe(tId)}
                        className={
                          applyTribe === tId
                            ? `rounded-lg border px-2.5 py-1 text-[12px] font-semibold ${TRIBE_DARK_STYLE[tId].pill}`
                            : "rounded-lg border border-[#2D3240] bg-[#14161A] px-2.5 py-1 text-[12px] text-[#A8B0C4]"
                        }
                      >
                        {TRIBES[tId].name}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label
                  htmlFor="apply-skills"
                  className="block text-[12px] font-semibold text-[#C6CCE0]"
                >
                  Kỹ năng chính
                </label>
                <input
                  id="apply-skills"
                  type="text"
                  value={applySkills}
                  onChange={(e) => setApplySkills(e.target.value)}
                  placeholder="VD: Figma, Prototyping, Slide Deck"
                  className="dark-input mt-1"
                />
              </div>

              <div>
                <label
                  htmlFor="apply-note"
                  className="block text-[12px] font-semibold text-[#C6CCE0]"
                >
                  Lời nhắn ngắn cho trưởng nhóm
                </label>
                <textarea
                  id="apply-note"
                  rows={2}
                  value={applyNote}
                  onChange={(e) => setApplyNote(e.target.value)}
                  placeholder="Chia sẻ ngắn kinh nghiệm hoặc phần việc bạn muốn đảm nhiệm..."
                  className="dark-input mt-1 resize-none"
                />
              </div>

              {applyError && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2.5 text-[13px] text-rose-200"
                >
                  {applyError}
                </div>
              )}

              <div className="flex flex-wrap justify-end gap-2.5 border-t border-[#262A36] pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setApplyModal(null);
                    setApplyError(null);
                  }}
                  className="dark-btn-outline"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={applyBusy}
                  className="dark-btn-primary"
                >
                  {applyBusy ? "Đang gửi đơn..." : "Gửi đơn xin gia nhập"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= CANDIDATE PROFILE MODAL ================= */}
      {showSoloProfileModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setShowSoloProfileModal(false);
              setSoloError(null);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="solo-profile-modal-title"
            className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#2E3446] bg-[#1B1E26] p-6 text-white shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#262A36] pb-4">
              <div>
                <h2
                  id="solo-profile-modal-title"
                  className="text-[19px] font-bold text-white"
                >
                  Đăng hồ sơ tìm đội
                </h2>
                <p className="mt-1 text-[13px] text-[#9BA3B8]">
                  Hiển thị trong danh sách gợi ý để các trưởng nhóm chủ động mời
                  bạn (email chỉ xác thực, không công khai).
                </p>
              </div>
              <button
                type="button"
                aria-label="Đóng hộp thoại đăng hồ sơ"
                onClick={() => {
                  setShowSoloProfileModal(false);
                  setSoloError(null);
                }}
                className="rounded-lg p-1.5 text-[#9BA3B8] hover:bg-white/10 hover:text-white"
              >
                <svg
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  className="h-5 w-5"
                  aria-hidden="true"
                >
                  <line x1="5" y1="5" x2="15" y2="15" />
                  <line x1="15" y1="5" x2="5" y2="15" />
                </svg>
              </button>
            </div>

            <form
              onSubmit={(e) => void handleSoloRegister(e)}
              className="mt-4 space-y-3.5"
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="solo-name"
                    className="block text-[12px] font-semibold text-[#C6CCE0]"
                  >
                    Họ tên *
                  </label>
                  <input
                    id="solo-name"
                    type="text"
                    required
                    value={soloName}
                    onChange={(e) => setSoloName(e.target.value)}
                    placeholder="VD: Nguyễn Thảo Linh"
                    className="dark-input mt-1"
                  />
                </div>
                <div>
                  <label
                    htmlFor="solo-email"
                    className="block text-[12px] font-semibold text-[#C6CCE0]"
                  >
                    Email liên hệ *
                  </label>
                  <input
                    id="solo-email"
                    type="email"
                    required
                    value={soloEmail}
                    onChange={(e) => setSoloEmail(e.target.value)}
                    placeholder="ban@gmail.com"
                    className="dark-input mt-1"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="solo-uni"
                    className="block text-[12px] font-semibold text-[#C6CCE0]"
                  >
                    Trường học / Đơn vị
                  </label>
                  <div className="relative mt-1">
                    <select
                      id="solo-uni"
                      value={soloUni}
                      onChange={(e) => setSoloUni(e.target.value)}
                      style={CLEAN_SELECT_STYLE}
                      className="dark-input appearance-none pr-9"
                    >
                      {UNIVERSITIES_LIST.map((u) => (
                        <option
                          key={u}
                          value={u}
                          className="bg-[#12141A] text-white"
                        >
                          {u}
                        </option>
                      ))}
                    </select>
                    <svg
                      viewBox="0 0 16 16"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={1.8}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9BA3B8]"
                      aria-hidden="true"
                    >
                      <polyline points="4 6 8 10 12 6" />
                    </svg>
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="solo-role-title"
                    className="block text-[12px] font-semibold text-[#C6CCE0]"
                  >
                    Vai trò cụ thể
                  </label>
                  <input
                    id="solo-role-title"
                    type="text"
                    value={soloRoleTitle}
                    onChange={(e) => setSoloRoleTitle(e.target.value)}
                    placeholder="VD: UI/UX & Pitch Deck"
                    className="dark-input mt-1"
                  />
                </div>
              </div>

              {soloUni === OTHER_UNIVERSITY_LABEL && (
                <input
                  type="text"
                  value={soloCustomUni}
                  onChange={(e) => setSoloCustomUni(e.target.value)}
                  placeholder="Nhập tên trường hoặc đơn vị của bạn..."
                  aria-label="Tên trường hoặc đơn vị khác"
                  className="dark-input"
                />
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <span className="block text-[12px] font-semibold text-[#C6CCE0]">
                    Mảng kỹ năng chính
                  </span>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {PILLARS.map((p) => (
                      <button
                        key={p}
                        type="button"
                        aria-pressed={soloPillar === p}
                        onClick={() => {
                          setSoloPillar(p);
                          setSoloTribe(defaultTribeForPillar(p));
                        }}
                        className={
                          soloPillar === p
                            ? "rounded-lg border border-[#6C86FF] bg-[#3350C8]/30 px-2.5 py-1 text-[12px] font-semibold text-white"
                            : "rounded-lg border border-[#2D3240] bg-[#14161A] px-2.5 py-1 text-[12px] text-[#A8B0C4]"
                        }
                      >
                        {ROLE_PILLAR_META[p].short}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-[12px] font-semibold text-[#C6CCE0]">
                    Hustly Tribe phù hợp
                  </span>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {TRIBE_ORDER.map((tId) => (
                      <button
                        key={tId}
                        type="button"
                        aria-pressed={soloTribe === tId}
                        onClick={() => setSoloTribe(tId)}
                        className={
                          soloTribe === tId
                            ? `rounded-lg border px-2.5 py-1 text-[12px] font-semibold ${TRIBE_DARK_STYLE[tId].pill}`
                            : "rounded-lg border border-[#2D3240] bg-[#14161A] px-2.5 py-1 text-[12px] text-[#A8B0C4]"
                        }
                      >
                        {TRIBES[tId].name} · {TRIBES[tId].titleVi}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="solo-skills"
                    className="block text-[12px] font-semibold text-[#C6CCE0]"
                  >
                    Kỹ năng chính (phân tách bằng dấu phẩy)
                  </label>
                  <input
                    id="solo-skills"
                    type="text"
                    value={soloSkills}
                    onChange={(e) => setSoloSkills(e.target.value)}
                    placeholder="Figma, Slide Deck, Nghiên cứu người dùng"
                    className="dark-input mt-1"
                  />
                </div>
                <div>
                  <label
                    htmlFor="solo-past"
                    className="block text-[12px] font-semibold text-[#C6CCE0]"
                  >
                    Số cuộc thi đã thi
                  </label>
                  <input
                    id="solo-past"
                    type="number"
                    min={0}
                    max={50}
                    value={soloPast}
                    onChange={(e) => setSoloPast(e.target.value)}
                    className="dark-input mt-1"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="solo-bio"
                  className="block text-[12px] font-semibold text-[#C6CCE0]"
                >
                  Giới thiệu ngắn
                </label>
                <textarea
                  id="solo-bio"
                  rows={2}
                  value={soloBio}
                  onChange={(e) => setSoloBio(e.target.value)}
                  placeholder="Điểm mạnh của bạn khi chạy deadline 48–72 giờ hoặc giải case..."
                  className="dark-input mt-1 resize-none"
                />
              </div>

              {soloError && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2.5 text-[13px] text-rose-200"
                >
                  {soloError}
                </div>
              )}

              <div className="flex flex-wrap justify-end gap-2.5 border-t border-[#262A36] pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowSoloProfileModal(false);
                    setSoloError(null);
                  }}
                  className="dark-btn-outline"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={soloBusy}
                  className="dark-btn-primary"
                >
                  {soloBusy ? "Đang lưu..." : "Đăng hồ sơ tìm đội"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= CREATE NEW TEAM MODAL ================= */}
      {showCreateTeam && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setShowCreateTeam(false);
              setCreateError(null);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-team-title"
            className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#2E3446] bg-[#1B1E26] p-6 text-white shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#262A36] pb-4">
              <div>
                <h2
                  id="create-team-title"
                  className="text-[20px] font-bold text-white"
                >
                  Tạo đội thi mới
                </h2>
                <p className="mt-1 text-[13px] text-[#9BA3B8]">
                  Tạo đội ngay trên hustly.space để nhận gợi ý đồng đội và nhận
                  đơn xin gia nhập từ thí sinh khác.
                </p>
              </div>
              <button
                type="button"
                aria-label="Đóng hộp thoại tạo đội"
                onClick={() => {
                  setShowCreateTeam(false);
                  setCreateError(null);
                }}
                className="rounded-lg p-1.5 text-[#9BA3B8] hover:bg-white/10 hover:text-white"
              >
                <svg
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  className="h-5 w-5"
                  aria-hidden="true"
                >
                  <line x1="5" y1="5" x2="15" y2="15" />
                  <line x1="15" y1="5" x2="5" y2="15" />
                </svg>
              </button>
            </div>

            <form
              onSubmit={(e) => void handleCreateTeam(e)}
              className="mt-5 space-y-4"
            >
              <div className="grid gap-3.5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="new-team-name"
                    className="block text-[12px] font-semibold text-[#C6CCE0]"
                  >
                    Tên đội *
                  </label>
                  <input
                    id="new-team-name"
                    type="text"
                    required
                    value={newTeamName}
                    onChange={(e) => setNewTeamName(e.target.value)}
                    placeholder="VD: SparkLab VN"
                    className="dark-input mt-1"
                  />
                </div>
                <div>
                  <label
                    htmlFor="new-leader-name"
                    className="block text-[12px] font-semibold text-[#C6CCE0]"
                  >
                    Họ tên trưởng nhóm *
                  </label>
                  <input
                    id="new-leader-name"
                    type="text"
                    required
                    value={newLeaderName}
                    onChange={(e) => setNewLeaderName(e.target.value)}
                    placeholder="VD: Lê Minh Đức"
                    className="dark-input mt-1"
                  />
                </div>
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="new-leader-email"
                    className="block text-[12px] font-semibold text-[#C6CCE0]"
                  >
                    Email trưởng nhóm *
                  </label>
                  <input
                    id="new-leader-email"
                    type="email"
                    required
                    value={newLeaderEmail}
                    onChange={(e) => setNewLeaderEmail(e.target.value)}
                    placeholder="truongnhom@gmail.com"
                    className="dark-input mt-1"
                  />
                </div>
                <div>
                  <label
                    htmlFor="new-team-uni"
                    className="block text-[12px] font-semibold text-[#C6CCE0]"
                  >
                    Trường học / Đơn vị
                  </label>
                  <div className="relative mt-1">
                    <select
                      id="new-team-uni"
                      value={newUni}
                      onChange={(e) => setNewUni(e.target.value)}
                      style={CLEAN_SELECT_STYLE}
                      className="dark-input appearance-none pr-9"
                    >
                      {UNIVERSITIES_LIST.map((u) => (
                        <option
                          key={u}
                          value={u}
                          className="bg-[#12141A] text-white"
                        >
                          {u}
                        </option>
                      ))}
                    </select>
                    <svg
                      viewBox="0 0 16 16"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={1.8}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9BA3B8]"
                      aria-hidden="true"
                    >
                      <polyline points="4 6 8 10 12 6" />
                    </svg>
                  </div>
                </div>
              </div>

              {newUni === OTHER_UNIVERSITY_LABEL && (
                <div>
                  <label
                    htmlFor="new-team-custom-uni"
                    className="block text-[12px] font-semibold text-[#C6CCE0]"
                  >
                    Tên trường / đơn vị của bạn
                  </label>
                  <input
                    id="new-team-custom-uni"
                    type="text"
                    required
                    value={newCustomUni}
                    onChange={(e) => setNewCustomUni(e.target.value)}
                    placeholder="Nhập tên trường hoặc câu lạc bộ..."
                    className="dark-input mt-1"
                  />
                </div>
              )}

              <div>
                <label
                  className="block text-[12px] font-semibold text-[#C6CCE0]"
                  htmlFor="new-team-competition"
                >
                  Cuộc thi
                </label>
                <select
                  className="dark-input mt-1"
                  id="new-team-competition"
                  onChange={(event) => {
                    setNewCompetitionId(event.target.value);
                    const selected = activeCompetitions.find(
                      (competition) => competition.id === event.target.value
                    );
                    if (selected) setNewCompType(selected.type);
                  }}
                  value={newCompetitionId}
                >
                  <option className="bg-[#12141A] text-white" value="">
                    Tự chọn theo thể loại
                  </option>
                  {activeCompetitions.map((competition) => (
                    <option
                      className="bg-[#12141A] text-white"
                      key={competition.id}
                      value={competition.id}
                    >
                      {competition.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <span className="block text-[12px] font-semibold text-[#C6CCE0]">
                  Thể loại cuộc thi
                </span>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {COMP_TYPES.map((ct) => (
                    <button
                      key={ct.id}
                      type="button"
                      aria-pressed={newCompType === ct.id}
                      onClick={() => setNewCompType(ct.id)}
                      className={
                        newCompType === ct.id
                          ? "rounded-lg border border-[#6C86FF] bg-[#3350C8]/30 px-3 py-1.5 text-[12px] font-semibold text-white"
                          : "rounded-lg border border-[#2D3240] bg-[#14161A] px-3 py-1.5 text-[12px] text-[#A8B0C4]"
                      }
                    >
                      {ct.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <div>
                  <span className="block text-[12px] font-semibold text-[#C6CCE0]">
                    Mảng kỹ năng của bạn
                  </span>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {PILLARS.map((p) => (
                      <button
                        key={p}
                        type="button"
                        aria-pressed={newPillar === p}
                        onClick={() => {
                          setNewPillar(p);
                          setNewTribe(defaultTribeForPillar(p));
                        }}
                        className={
                          newPillar === p
                            ? "rounded-lg border border-[#6C86FF] bg-[#3350C8]/30 px-2.5 py-1 text-[12px] font-semibold text-white"
                            : "rounded-lg border border-[#2D3240] bg-[#14161A] px-2.5 py-1 text-[12px] text-[#A8B0C4]"
                        }
                      >
                        {ROLE_PILLAR_META[p].short}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-[12px] font-semibold text-[#C6CCE0]">
                    Hustly Tribe của bạn
                  </span>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {TRIBE_ORDER.map((tId) => (
                      <button
                        key={tId}
                        type="button"
                        aria-pressed={newTribe === tId}
                        onClick={() => setNewTribe(tId)}
                        className={
                          newTribe === tId
                            ? `rounded-lg border px-2.5 py-1 text-[12px] font-semibold ${TRIBE_DARK_STYLE[tId].pill}`
                            : "rounded-lg border border-[#2D3240] bg-[#14161A] px-2.5 py-1 text-[12px] text-[#A8B0C4]"
                        }
                      >
                        {TRIBES[tId].name}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="new-role-title"
                    className="block text-[12px] font-semibold text-[#C6CCE0]"
                  >
                    Vai trò cụ thể
                  </label>
                  <input
                    id="new-role-title"
                    type="text"
                    value={newRoleTitle}
                    onChange={(e) => setNewRoleTitle(e.target.value)}
                    placeholder="VD: Fullstack Lead"
                    className="dark-input mt-1"
                  />
                </div>
                <div>
                  <label
                    htmlFor="new-skills"
                    className="block text-[12px] font-semibold text-[#C6CCE0]"
                  >
                    Kỹ năng chính
                  </label>
                  <input
                    id="new-skills"
                    type="text"
                    value={newSkills}
                    onChange={(e) => setNewSkills(e.target.value)}
                    placeholder="Next.js, Python, Pitch"
                    className="dark-input mt-1"
                  />
                </div>
              </div>

              {createError && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2.5 text-[13px] text-rose-200"
                >
                  {createError}
                </div>
              )}

              <div className="flex flex-wrap justify-end gap-2.5 border-t border-[#262A36] pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateTeam(false);
                    setCreateError(null);
                  }}
                  className="dark-btn-outline"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={createBusy}
                  className="dark-btn-primary"
                >
                  {createBusy ? "Đang tạo đội..." : "Tạo đội & tìm đồng đội"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function SmartMatchingPage() {
  return (
    <Suspense
      fallback={
        <div className="dark-surface min-h-full bg-[#14161A] px-6 py-24 text-center">
          <div className="dark-card mx-auto flex max-w-md flex-col items-center gap-3 p-10">
            <div
              className="h-7 w-7 animate-spin rounded-full border-2 border-[#2A2E3A] border-t-[#6C86FF]"
              aria-hidden="true"
            />
            <p className="text-[15px] font-medium text-[#A8B0C4]">
              Đang mở không gian ghép đội...
            </p>
          </div>
        </div>
      }
    >
      <SmartMatchingContent />
    </Suspense>
  );
}
