"use client";

import {
  FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CompetitionPoster } from "@/components/CompetitionPoster";
import {
  HACK_TRACKS,
  TRACK_MAP,
  UNIVERSITIES_LIST,
} from "@/lib/mock-data";
import { analyzeMembers, ROLE_PILLAR_META } from "@/lib/smart-matching";
import { useOrganizerSummary } from "@/lib/store";
import {
  ChatIntent,
  CloneDecision,
  Competition,
  CompetitionChatMessage,
  CompetitionStatus,
  CompetitionType,
  JoinRequest,
  PublicJudgeSummary,
  RolePillar,
  Team,
  TrackId,
  TrackSubmission,
} from "@/lib/types";

type ScenarioTone = "rose" | "amber" | "emerald";
type DetailTab = "overview" | "community" | "register" | "submit";

const OTHER_UNIVERSITY_OPTION = "Trường đại học / đơn vị khác";
const CHAT_PROFILE_STORAGE_KEY = "hustly_chat_profile";
const APPLICANT_PROFILE_STORAGE_KEY = "hustly_solo_applicant_profile";
const MY_JOIN_REQUESTS_STORAGE_KEY = "hustly_my_join_requests";

type TeamPoolFilter = "all" | "recruiting" | "full";

const DEMO_TEAM_POOL: Omit<Team, "competitionId">[] = [
  {
    id: "demo-team-little-knights",
    name: "little Knights",
    competitionType: "hackathon",
    maxSize: 5,
    members: [
      {
        id: "demo-knights-1",
        name: "Minh Anh",
        initials: "MA",
        universityId: "demo-university",
        university: "Đại học Mô phỏng",
        rolePillar: "product",
        roleTitle: "Trưởng nhóm · Product",
        skills: ["Nghiên cứu người dùng", "Product"],
        tribe: "aura",
        isLeader: true,
      },
      {
        id: "demo-knights-2",
        name: "Quốc Bảo",
        initials: "QB",
        universityId: "demo-university",
        university: "Đại học Mô phỏng",
        rolePillar: "tech",
        roleTitle: "Kỹ thuật",
        skills: ["AI", "Prototype"],
        tribe: "ocea",
      },
      {
        id: "demo-knights-3",
        name: "Thu Hà",
        initials: "TH",
        universityId: "demo-university",
        university: "Đại học Mô phỏng",
        rolePillar: "design",
        roleTitle: "Thiết kế",
        skills: ["UI/UX", "Figma"],
        tribe: "jade",
      },
    ],
  },
  {
    id: "demo-team-cosmic-raiders",
    name: "Cosmic Raiders",
    competitionType: "hackathon",
    maxSize: 5,
    members: [
      {
        id: "demo-raiders-1",
        name: "Gia Huy",
        initials: "GH",
        universityId: "demo-university",
        university: "Đại học Mô phỏng",
        rolePillar: "tech",
        roleTitle: "Trưởng nhóm · Kỹ thuật",
        skills: ["Full-stack", "AI"],
        tribe: "ocea",
        isLeader: true,
      },
      {
        id: "demo-raiders-2",
        name: "Bảo Ngọc",
        initials: "BN",
        universityId: "demo-university",
        university: "Đại học Mô phỏng",
        rolePillar: "business",
        roleTitle: "Kinh doanh",
        skills: ["Phân tích thị trường", "Pitching"],
        tribe: "ferno",
      },
    ],
  },
  {
    id: "demo-team-cosmic-writers",
    name: "Cosmic Writers",
    competitionType: "hackathon",
    maxSize: 4,
    members: [
      {
        id: "demo-writers-1",
        name: "Khánh Linh",
        initials: "KL",
        universityId: "demo-university",
        university: "Đại học Mô phỏng",
        rolePillar: "business",
        roleTitle: "Trưởng nhóm · Chiến lược",
        skills: ["Nghiên cứu", "Viết nội dung"],
        tribe: "ferno",
        isLeader: true,
      },
      {
        id: "demo-writers-2",
        name: "Hoàng Nam",
        initials: "HN",
        universityId: "demo-university",
        university: "Đại học Mô phỏng",
        rolePillar: "product",
        roleTitle: "Sản phẩm",
        skills: ["Phân tích dữ liệu", "Product"],
        tribe: "aura",
      },
    ],
  },
  {
    id: "demo-team-north-pole",
    name: "North Pole",
    competitionType: "hackathon",
    maxSize: 4,
    members: [
      {
        id: "demo-pole-1",
        name: "Tú Anh",
        initials: "TA",
        universityId: "demo-university",
        university: "Đại học Mô phỏng",
        rolePillar: "product",
        roleTitle: "Trưởng nhóm · Product",
        skills: ["Product"],
        tribe: "aura",
        isLeader: true,
      },
      {
        id: "demo-pole-2",
        name: "Đức Minh",
        initials: "ĐM",
        universityId: "demo-university",
        university: "Đại học Mô phỏng",
        rolePillar: "tech",
        roleTitle: "Kỹ thuật",
        skills: ["Phát triển ứng dụng"],
        tribe: "ocea",
      },
      {
        id: "demo-pole-3",
        name: "Hà My",
        initials: "HM",
        universityId: "demo-university",
        university: "Đại học Mô phỏng",
        rolePillar: "design",
        roleTitle: "Thiết kế",
        skills: ["UI/UX"],
        tribe: "jade",
      },
      {
        id: "demo-pole-4",
        name: "Anh Khoa",
        initials: "AK",
        universityId: "demo-university",
        university: "Đại học Mô phỏng",
        rolePillar: "business",
        roleTitle: "Kinh doanh",
        skills: ["Pitching"],
        tribe: "ferno",
      },
    ],
  },
];

const SELECT_NO_NATIVE_ARROW_STYLE = {
  appearance: "none" as const,
  WebkitAppearance: "none" as const,
  MozAppearance: "none" as const,
  backgroundImage: "none",
} as const;

const ROLE_PILLAR_ORDER: readonly RolePillar[] = [
  "tech",
  "design",
  "business",
  "product",
];

const TYPE_LABELS: Record<CompetitionType, string> = {
  hackathon: "Hackathon",
  case: "Thi giải tình huống",
  pitch: "Pitch / Khởi nghiệp",
  research: "Nghiên cứu / Bài viết",
};

const CHAT_INTENT_META: Record<
  ChatIntent,
  { label: string; badge: string; badgeClass: string }
> = {
  "looking-for-team": {
    label: "Đi 1 mình · Tìm đội",
    badge: "Tìm đội",
    badgeClass: "border-sky-500/35 bg-sky-500/15 text-sky-200",
  },
  recruiting: {
    label: "Đội đang tuyển",
    badge: "Đang tuyển",
    badgeClass: "border-purple-400/35 bg-purple-500/20 text-purple-200",
  },
  general: {
    label: "Thảo luận",
    badge: "Thảo luận",
    badgeClass: "border-[#3A4154] bg-[#252935] text-[#C6CCE0]",
  },
};

interface IpTestProfile {
  id: string;
  label: string;
  badgeVi: string;
  shortMeta: string;
  tone: ScenarioTone;
  fullName: string;
  email: string;
  teamName: string;
  ipPreview: string;
}

const IP_TEST_PROFILES: readonly IpTestProfile[] = [
  {
    id: "same-ip-device",
    label: "Trùng IP + Thiết bị",
    badgeVi: "Chặn cứng",
    shortMeta: "Cùng mạng riêng & cùng trình duyệt",
    tone: "rose",
    fullName: "Minh An Alt",
    email: "an.clone2@outlook.com",
    teamName: "HyperPrompt",
    ipPreview: "113.190.42.18 · VNPT Hà Nội · Windows 11 / Chrome",
  },
  {
    id: "shared-wifi",
    label: "Chung Wi-Fi KTX (Khác máy)",
    badgeVi: "Chờ BTC duyệt",
    shortMeta: "Cùng Wi-Fi KTX · Thiết bị khác nhau",
    tone: "amber",
    fullName: "Phạm Đức Anh",
    email: "ducanh.ktx@gmail.com",
    teamName: "CampusFlow",
    ipPreview: "14.232.164.91 · Wi-Fi KTX Bách khoa · Windows 11 / Edge",
  },
  {
    id: "gmail-alias",
    label: "Trùng Gmail +alias",
    badgeVi: "Chặn cứng",
    shortMeta: "Trùng địa chỉ Gmail gốc đã đăng ký",
    tone: "rose",
    fullName: "Minh An (+alias)",
    email: "m.i.n.h.a.n.dev+team2@gmail.com",
    teamName: "PromptX",
    ipPreview: "42.114.90.12 · 4G Viettel · iOS / Safari",
  },
  {
    id: "clean-new",
    label: "Thí sinh mới hợp lệ",
    badgeVi: "Hợp lệ",
    shortMeta: "Thông tin & thiết bị hoàn toàn mới",
    tone: "emerald",
    fullName: "Nguyễn Thu Trang",
    email: "thutrang.ftu@gmail.com",
    teamName: "EcoLink",
    ipPreview: "118.70.128.44 · FPT Telecom · macOS / Safari",
  },
] as const;

const TONE_DOT_CLASS: Record<ScenarioTone, string> = {
  rose: "bg-rose-500",
  amber: "bg-amber-400",
  emerald: "bg-emerald-400",
};

const TONE_BADGE_CLASS: Record<ScenarioTone, string> = {
  rose: "border-rose-500/35 bg-rose-500/15 text-rose-200",
  amber: "border-amber-500/35 bg-amber-500/15 text-amber-200",
  emerald: "border-emerald-500/35 bg-emerald-500/15 text-emerald-200",
};

interface ParticipantSessionInfo {
  email: string;
  fullName: string;
  teamId: string;
  teamName: string;
  competitionId: string;
}

interface RegistrationApiResponse {
  decision?: CloneDecision;
  signalCode?: string;
  headlineVi?: string;
  detailVi?: string;
  alertId?: string;
  attemptsCount?: number;
  teamId?: string;
  teamName?: string;
  effectiveIp?: string;
  effectiveNetwork?: string;
  effectiveDeviceLabel?: string;
  participant?: ParticipantSessionInfo;
  error?: string;
}

interface RegistrationFeedback {
  decision: CloneDecision;
  headlineVi: string;
  detailVi: string;
  alertId?: string;
  attemptsCount?: number;
  teamId?: string;
  teamName?: string;
  effectiveIp?: string;
  effectiveNetwork?: string;
  effectiveDeviceLabel?: string;
}

interface SubmissionResponse {
  submission?: TrackSubmission;
  assignedJudges?: PublicJudgeSummary[];
  error?: string;
}

interface CompetitionChatGetResponse {
  competitionId: string;
  competitionTitle: string;
  messages: CompetitionChatMessage[];
  recruitingTeams: Team[];
  totalMessages: number;
  error?: string;
}

interface CompetitionChatPostResponse {
  message?: CompetitionChatMessage;
  messages?: CompetitionChatMessage[];
  error?: string;
}

interface JoinRequestPostResponse {
  request?: JoinRequest;
  leaderName?: string;
  error?: string;
}

interface StoredChatProfile {
  senderName?: string;
  rolePillar?: RolePillar;
  university?: string;
}

interface StoredApplicantProfile {
  name?: string;
  email?: string;
  university?: string;
  customUniversity?: string;
  rolePillar?: RolePillar;
  roleTitle?: string;
  skills?: string;
  tribe?: string;
}

interface StoredJoinRequestRef {
  id: string;
  teamId: string;
  teamName: string;
  leaderName: string;
  competitionTitle: string;
  createdAt: string;
}

interface IconProps {
  className?: string;
}

function IconArrowLeft({ className = "h-4 w-4" }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M19 12H5" />
      <path d="m11 18-6-6 6-6" />
    </svg>
  );
}

function IconArrowRight({ className = "h-4 w-4" }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  );
}

function IconArrowUpRight({ className = "h-4 w-4" }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M7 17 17 7" />
      <path d="M8 7h9v9" />
    </svg>
  );
}

function IconX({ className = "h-4 w-4" }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </svg>
  );
}

function IconSearch({ className = "h-4 w-4" }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.75}
      viewBox="0 0 24 24"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

function IconUsers({ className = "h-4 w-4" }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

function IconCalendar({ className = "h-4 w-4" }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4" />
      <path d="M8 2v4" />
      <path d="M3 10h18" />
    </svg>
  );
}

function IconMapPin({ className = "h-4 w-4" }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M12 21s-6-5.33-6-10a6 6 0 1 1 12 0c0 4.67-6 10-6 10Z" />
      <circle cx="12" cy="11" r="2.25" />
    </svg>
  );
}

function IconTrophy({ className = "h-4 w-4" }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
      <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
      <path d="M4 22h16" />
      <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
      <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
      <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
    </svg>
  );
}

function IconShieldCheck({ className = "h-4 w-4" }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

function IconShieldAlert({ className = "h-4 w-4" }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
      <path d="M12 8v4" />
      <path d="M12 16h.01" />
    </svg>
  );
}

function IconAlertTriangle({ className = "h-4 w-4" }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="m10.29 3.86-8.48 14.7A2 2 0 0 0 3.53 21.5h16.94a2 2 0 0 0 1.72-2.94l-8.48-14.7a2 2 0 0 0-3.42 0Z" />
      <path d="M12 9v4" />
      <path d="M12 17h.01" />
    </svg>
  );
}

function IconCheckCircle({ className = "h-4 w-4" }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <circle cx="12" cy="12" r="9" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

function IconUpload({ className = "h-4 w-4" }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <path d="m17 8-5-5-5 5" />
      <path d="M12 3v12" />
    </svg>
  );
}

function IconServer({ className = "h-4 w-4" }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <rect x="3" y="4" width="18" height="6" rx="1.5" />
      <rect x="3" y="14" width="18" height="6" rx="1.5" />
      <path d="M7 7h.01" />
      <path d="M7 17h.01" />
    </svg>
  );
}

function IconGlobe({ className = "h-4 w-4" }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18" />
      <path d="M12 3a14.5 14.5 0 0 1 0 18 14.5 14.5 0 0 1 0-18Z" />
    </svg>
  );
}

function IconChevronDown({ className = "h-4 w-4" }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function IconBookOpen({ className = "h-4 w-4" }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M2 5.5A2.5 2.5 0 0 1 4.5 3H11v17H4.5A2.5 2.5 0 0 0 2 22.5V5.5Z" />
      <path d="M22 5.5A2.5 2.5 0 0 0 19.5 3H13v17h6.5a2.5 2.5 0 0 1 2.5 2.5V5.5Z" />
    </svg>
  );
}

function IconMessageSquare({ className = "h-4 w-4" }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  );
}

function IconRefresh({ className = "h-4 w-4" }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M21 12a9 9 0 1 1-2.64-6.36" />
      <path d="M21 3v6h-6" />
    </svg>
  );
}

function IconSend({ className = "h-4 w-4" }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="m22 2-7 20-4-9-9-4Z" />
      <path d="M22 2 11 13" />
    </svg>
  );
}

function IconSparkles({ className = "h-4 w-4" }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z" />
      <path d="M19 3v4" />
      <path d="M21 5h-4" />
    </svg>
  );
}

function getDaysUntilDeadline(deadlineStr: string): number {
  const parts = deadlineStr.split("/").map((p) => Number.parseInt(p, 10));
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return 0;
  const [day, month, year] = parts;
  const vnTodayStr = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  const todayParts = vnTodayStr.split("-").map((p) => Number.parseInt(p, 10));
  if (todayParts.length !== 3 || todayParts.some((n) => Number.isNaN(n))) {
    return 0;
  }
  const [todayYear, todayMonth, todayDay] = todayParts;
  const deadlineUtc = Date.UTC(year, month - 1, day);
  const todayUtc = Date.UTC(todayYear, todayMonth - 1, todayDay);
  return Math.round((deadlineUtc - todayUtc) / 86_400_000);
}

function formatCountdownShort(daysLeft: number): string {
  if (daysLeft === 0) return "Đóng hôm nay";
  if (daysLeft < 0) return "Đã quá hạn";
  return `Còn ${daysLeft} ngày`;
}

function formatChatTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  const mo = String(date.getMonth() + 1).padStart(2, "0");
  return `${hh}:${mm} · ${dd}/${mo}`;
}

function getInitials(name: string): string {
  const tokens = name
    .trim()
    .split(/\s+/)
    .filter((token) => token.length > 0 && !token.endsWith("."));
  if (tokens.length === 0) return "GK";
  if (tokens.length === 1) return tokens[0].slice(0, 2).toUpperCase();
  return `${tokens[tokens.length - 2][0]}${tokens[tokens.length - 1][0]}`.toUpperCase();
}

function getTeamLeaderName(team: Team): string {
  return (
    team.members.find((m) => m.isLeader)?.name ??
    team.members[0]?.name ??
    "Trưởng nhóm"
  );
}

function toggleArrayItem<T>(list: T[], value: T): T[] {
  return list.includes(value)
    ? list.filter((item) => item !== value)
    : [...list, value];
}

function resolveTabFromParam(
  rawTab: string | null,
  isHostedActive: boolean
): DetailTab {
  if (rawTab === "community") return "community";
  if (rawTab === "register" && isHostedActive) return "register";
  if (rawTab === "submit" && isHostedActive) return "submit";
  return "overview";
}

function renderStatusBadge(status: CompetitionStatus) {
  if (status === "ongoing") {
    return (
      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/20 px-3 py-1 text-[12px] font-semibold text-emerald-200">
        <span
          aria-hidden="true"
          className="h-2 w-2 rounded-full bg-emerald-400"
        />
        <span>Đang diễn ra</span>
      </span>
    );
  }
  if (status === "open") {
    return (
      <span className="shrink-0 rounded-full bg-[#16A34A] px-3 py-1 text-[12px] font-semibold text-white">
        Đang mở đăng ký
      </span>
    );
  }
  if (status === "upcoming") {
    return (
      <span className="shrink-0 rounded-full bg-[#D97706] px-3 py-1 text-[12px] font-semibold text-white">
        Sắp mở
      </span>
    );
  }
  return (
    <span className="shrink-0 rounded-full border border-[#3C4357] bg-[#2B303E] px-3 py-1 text-[12px] font-semibold text-[#C6CCE0]">
      Đã kết thúc
    </span>
  );
}

export function CompetitionDetailClient({
  competition,
}: {
  competition: Competition;
}) {
  const searchParams = useSearchParams();
  const isDemoMode = searchParams.get("demo") === "1";
  const rawTabParam = searchParams.get("tab");
  const { refreshSummary } = useOrganizerSummary();

  const isHosted = competition.hostMode === "hosted";
  const isEnded = competition.status === "ended";
  const isHostedActive =
    isHosted &&
    (competition.status === "open" || competition.status === "ongoing");

  const competitionTracks = competition.tracks ?? HACK_TRACKS;
  const defaultTrackId: TrackId = competitionTracks[0]?.id ?? "ai-tech";
  const daysLeft = useMemo(
    () => getDaysUntilDeadline(competition.deadline),
    [competition.deadline]
  );

  // Active tab state
  const [activeTab, setActiveTab] = useState<DetailTab>(() =>
    resolveTabFromParam(rawTabParam, isHostedActive)
  );

  useEffect(() => {
    setActiveTab(resolveTabFromParam(rawTabParam, isHostedActive));
  }, [rawTabParam, isHostedActive, competition.id]);

  // Community state (Recruiting Teams + Chat tổng)
  const [communityLoading, setCommunityLoading] = useState(false);
  const [communityError, setCommunityError] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<CompetitionChatMessage[]>(
    []
  );
  const [recruitingTeams, setRecruitingTeams] = useState<Team[]>([]);
  const [teamPool, setTeamPool] = useState<Team[]>([]);
  const [teamPoolQuery, setTeamPoolQuery] = useState("");
  const [teamPoolFilter, setTeamPoolFilter] =
    useState<TeamPoolFilter>("all");
  const [chatIntentFilter, setChatIntentFilter] = useState<"all" | ChatIntent>(
    "all"
  );

  const communityFetchSeqRef = useRef(0);
  const activeCompIdRef = useRef(competition.id);
  activeCompIdRef.current = competition.id;
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // Chat composer state (persisted safely in sessionStorage)
  const [chatSenderName, setChatSenderName] = useState("");
  const [chatRolePillar, setChatRolePillar] = useState<RolePillar>("tech");
  const [chatUni, setChatUni] = useState<string>(UNIVERSITIES_LIST[0]);
  const [chatIntent, setChatIntent] = useState<ChatIntent>("looking-for-team");
  const [chatTaggedTeamId, setChatTaggedTeamId] = useState("");
  const [chatLookingFor, setChatLookingFor] = useState<RolePillar[]>([]);
  const [chatContent, setChatContent] = useState("");
  const [chatSending, setChatSending] = useState(false);
  const [chatSendError, setChatSendError] = useState<string | null>(null);

  // Centered WAI-ARIA Join-Team Apply Modal state
  const [applyModalTeam, setApplyModalTeam] = useState<Team | null>(null);
  const applyModalRef = useRef<HTMLDivElement | null>(null);
  const applyOpenerRef = useRef<HTMLElement | null>(null);

  const [applyName, setApplyName] = useState("");
  const [applyEmail, setApplyEmail] = useState("");
  const [applyUni, setApplyUni] = useState<string>(UNIVERSITIES_LIST[0]);
  const [applyUniCustom, setApplyUniCustom] = useState("");
  const [applyRolePillar, setApplyRolePillar] = useState<RolePillar>("tech");
  const [applySkills, setApplySkills] = useState("");
  const [applyNote, setApplyNote] = useState("");
  const [applyPending, setApplyPending] = useState(false);
  const [applyError, setApplyError] = useState<string | null>(null);
  const [applyNotice, setApplyNotice] = useState<string | null>(null);
  const [appliedTeamIds, setAppliedTeamIds] = useState<Record<string, string>>(
    {}
  );

  // Registration form (defaults to real server IP; demoScenarioId strictly opt-in under ?demo=1)
  const [scenarioId, setScenarioId] = useState<string>("");
  const [showDemoPresets, setShowDemoPresets] = useState<boolean>(false);
  const [regName, setRegName] = useState<string>("");
  const [regEmail, setRegEmail] = useState<string>("");
  const [regTeam, setRegTeam] = useState<string>("");
  const [regUni, setRegUni] = useState<string>(UNIVERSITIES_LIST[0]);
  const [regUniCustom, setRegUniCustom] = useState<string>("");
  const [regRolePillar, setRegRolePillar] = useState<RolePillar>("tech");
  const [regPending, setRegPending] = useState(false);
  const [ipResult, setIpResult] = useState<RegistrationFeedback | null>(null);

  // Track submit form (ZERO pre-filled dummy values)
  const [subTeam, setSubTeam] = useState("");
  const [subUni, setSubUni] = useState(UNIVERSITIES_LIST[0]);
  const [subUniCustom, setSubUniCustom] = useState("");
  const [subTrack, setSubTrack] = useState<TrackId>(
    competitionTracks[0]?.id ?? "ai-tech"
  );
  const [subTitle, setSubTitle] = useState("");
  const [subDeck, setSubDeck] = useState("");
  const [subDemo, setSubDemo] = useState("");
  const [subPending, setSubPending] = useState(false);
  const [subError, setSubError] = useState<string | null>(null);
  const [subNeedsRegister, setSubNeedsRegister] = useState(false);
  const [subReceipt, setSubReceipt] = useState<{
    submission: TrackSubmission;
    assignedJudges: PublicJudgeSummary[];
  } | null>(null);
  const receiptRef = useRef<HTMLDivElement | null>(null);

  // Keep default subTrack valid and clear stale per-competition UI state if competition changes
  useEffect(() => {
    setSubTrack(defaultTrackId);
    setChatMessages([]);
    setRecruitingTeams([]);
    setTeamPool([]);
    setChatTaggedTeamId("");
    setApplyModalTeam(null);
    setApplyNotice(null);
    setIpResult(null);
    setSubReceipt(null);
    setSubError(null);
    setSubNeedsRegister(false);
  }, [competition.id, defaultTrackId]);

  // Restore saved chat & applicant profiles + sent join requests safely on mount
  useEffect(() => {
    try {
      const rawChat = window.sessionStorage.getItem(CHAT_PROFILE_STORAGE_KEY);
      if (rawChat) {
        const parsed = JSON.parse(rawChat) as StoredChatProfile;
        if (typeof parsed.senderName === "string" && parsed.senderName.trim()) {
          setChatSenderName(parsed.senderName);
          setApplyName((prev) => prev || parsed.senderName || "");
        }
        if (
          parsed.rolePillar &&
          ROLE_PILLAR_ORDER.includes(parsed.rolePillar)
        ) {
          setChatRolePillar(parsed.rolePillar);
          setApplyRolePillar(parsed.rolePillar);
        }
        if (
          typeof parsed.university === "string" &&
          UNIVERSITIES_LIST.includes(parsed.university)
        ) {
          setChatUni(parsed.university);
          setApplyUni(parsed.university);
        }
      }

      const rawApplicant = window.sessionStorage.getItem(
        APPLICANT_PROFILE_STORAGE_KEY
      );
      if (rawApplicant) {
        const parsed = JSON.parse(rawApplicant) as StoredApplicantProfile;
        if (typeof parsed.name === "string" && parsed.name.trim()) {
          setApplyName(parsed.name);
        }
        if (typeof parsed.email === "string" && parsed.email.trim()) {
          setApplyEmail(parsed.email);
        }
        if (
          typeof parsed.university === "string" &&
          UNIVERSITIES_LIST.includes(parsed.university)
        ) {
          setApplyUni(parsed.university);
        }
        if (
          typeof parsed.customUniversity === "string" &&
          parsed.customUniversity.trim()
        ) {
          setApplyUniCustom(parsed.customUniversity);
        }
        if (
          parsed.rolePillar &&
          ROLE_PILLAR_ORDER.includes(parsed.rolePillar)
        ) {
          setApplyRolePillar(parsed.rolePillar);
        }
        if (typeof parsed.skills === "string" && parsed.skills.trim()) {
          setApplySkills(parsed.skills);
        }
      }

      const rawSent = window.localStorage.getItem(MY_JOIN_REQUESTS_STORAGE_KEY);
      if (rawSent) {
        const parsed = JSON.parse(rawSent) as unknown;
        if (Array.isArray(parsed)) {
          const map: Record<string, string> = {};
          for (const item of parsed) {
            if (
              item &&
              typeof item === "object" &&
              "teamId" in item &&
              "id" in item &&
              typeof item.teamId === "string" &&
              typeof item.id === "string"
            ) {
              map[item.teamId] = item.id;
            }
          }
          if (Object.keys(map).length > 0) {
            setAppliedTeamIds((prev) => ({ ...map, ...prev }));
          }
        }
      }
    } catch {
      // Ignore storage access errors in private browsing
    }
  }, []);

  // Fetch active participant session on mount (prefills subTeam only if already signed in for THIS competition)
  useEffect(() => {
    if (competition.isDemo) return;
    let active = true;
    fetch("/api/auth/participant")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { participant?: ParticipantSessionInfo | null } | null) => {
        if (!active || !data?.participant) return;
        const p = data.participant;
        if (p.competitionId === competition.id) {
          setSubTeam((prev) => prev || p.teamName);
          setChatSenderName((prev) => prev || p.fullName);
          setApplyName((prev) => prev || p.fullName);
          setApplyEmail((prev) => prev || p.email);
        }
      })
      .catch(() => {
        // Non-blocking
      });
    return () => {
      active = false;
    };
  }, [competition.id, competition.isDemo]);

  // Keep scenarioId strictly empty whenever not in ?demo=1 mode
  useEffect(() => {
    if (!isDemoMode && scenarioId) {
      setScenarioId("");
    }
  }, [isDemoMode, scenarioId]);

  // Fetch community (recruiting teams + chat messages) and reconcile stale localStorage join requests against live server
  const loadCommunity = useCallback(async (compId: string) => {
    const seq = ++communityFetchSeqRef.current;
    setCommunityLoading(true);
    setCommunityError(null);
    try {
      const [chatRes, teamsRes] = await Promise.all([
        fetch(`/api/competitions/${encodeURIComponent(compId)}/chat`),
        fetch("/api/teams").catch(() => null),
      ]);
      const data = (await chatRes.json()) as CompetitionChatGetResponse;
      if (
        seq !== communityFetchSeqRef.current ||
        activeCompIdRef.current !== compId
      ) {
        return;
      }
      if (!chatRes.ok) {
        setCommunityError(
          data.error ?? "Không thể tải phòng Chat tổng lúc này."
        );
        return;
      }
      setChatMessages(data.messages ?? []);
      setRecruitingTeams(data.recruitingTeams ?? []);

      if (teamsRes && teamsRes.ok) {
        try {
          const teamsData = (await teamsRes.json()) as {
            teams?: Team[];
            joinRequests?: JoinRequest[];
          };
          if (Array.isArray(teamsData.teams)) {
            setTeamPool(
              teamsData.teams.filter((team) => team.competitionId === compId)
            );
          }
          if (
            seq === communityFetchSeqRef.current &&
            activeCompIdRef.current === compId &&
            Array.isArray(teamsData.joinRequests)
          ) {
            const liveIds = new Set(teamsData.joinRequests.map((jr) => jr.id));
            const rawSent = window.localStorage.getItem(
              MY_JOIN_REQUESTS_STORAGE_KEY
            );
            if (rawSent) {
              const parsed = JSON.parse(rawSent) as unknown;
              if (Array.isArray(parsed)) {
                const pruned = parsed.filter(
                  (item): item is StoredJoinRequestRef =>
                    Boolean(item) &&
                    typeof item === "object" &&
                    "id" in item &&
                    "teamId" in item &&
                    typeof item.id === "string" &&
                    typeof item.teamId === "string" &&
                    liveIds.has(item.id)
                );
                window.localStorage.setItem(
                  MY_JOIN_REQUESTS_STORAGE_KEY,
                  JSON.stringify(pruned)
                );
                const nextApplied: Record<string, string> = {};
                for (const item of pruned) {
                  nextApplied[item.teamId] = item.id;
                }
                setAppliedTeamIds(nextApplied);
              }
            }
          }
        } catch {
          // Non-blocking storage/JSON fallback
        }
      }
    } catch {
      if (
        seq !== communityFetchSeqRef.current ||
        activeCompIdRef.current !== compId
      ) {
        return;
      }
      setCommunityError("Lỗi kết nối máy chủ khi tải Chat tổng.");
    } finally {
      if (
        seq === communityFetchSeqRef.current &&
        activeCompIdRef.current === compId
      ) {
        setCommunityLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (competition.isDemo) {
      setCommunityError(null);
      const demoTeams = DEMO_TEAM_POOL.map((team) => ({
        ...team,
        competitionId: competition.id,
        competitionType: competition.type,
      }));
      setTeamPool(demoTeams);
      setRecruitingTeams(
        demoTeams.filter((team) => team.members.length < team.maxSize)
      );
      setChatMessages([
        {
          id: "demo-chat-1",
          competitionId: competition.id,
          senderName: "Minh Anh",
          senderInitials: "MA",
          university: "Đại học Mô phỏng",
          rolePillar: "design",
          intent: "general",
          content: "Mình đang tìm hiểu cách nhóm có thể kiểm chứng ý tưởng AI với người dùng thật.",
          createdAt: "2026-12-17T09:00:00.000Z",
        },
        {
          id: "demo-chat-2",
          competitionId: competition.id,
          senderName: "Quốc Bảo",
          senderInitials: "QB",
          university: "Đại học Mô phỏng",
          rolePillar: "tech",
          intent: "looking-for-team",
          content: "Mình có thể phụ trách prototype. Có bạn nào muốn cùng phát triển track EdTech không?",
          createdAt: "2026-12-17T10:30:00.000Z",
        },
      ]);
      setCommunityLoading(false);
      return;
    }
    void loadCommunity(competition.id);
  }, [competition.id, competition.isDemo, competition.type, loadCommunity]);

  // Smoothly bring visual receipt card into view after submission
  useEffect(() => {
    if (subReceipt && receiptRef.current) {
      receiptRef.current.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
    }
  }, [subReceipt]);

  // Centered Apply Modal close + WAI-ARIA focus trap & Escape handler
  const closeApplyModal = useCallback(() => {
    setApplyModalTeam(null);
    setApplyError(null);
    const opener = applyOpenerRef.current;
    applyOpenerRef.current = null;
    if (opener) {
      window.requestAnimationFrame(() => opener.focus());
    }
  }, []);

  const openApplyModal = useCallback(
    (team: Team, opener?: HTMLElement | null) => {
      applyOpenerRef.current = opener ?? null;
      setApplyModalTeam(team);
      setApplyError(null);
      setApplyName((prev) => prev || chatSenderName);
    },
    [chatSenderName]
  );

  useEffect(() => {
    if (!applyModalTeam) return;
    const modalEl = applyModalRef.current;
    if (!modalEl) return;

    const getFocusable = () =>
      Array.from(
        modalEl.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      );

    const firstFocusable = getFocusable()[0];
    if (firstFocusable) {
      window.requestAnimationFrame(() => firstFocusable.focus());
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeApplyModal();
        return;
      }
      if (e.key === "Tab") {
        const focusable = getFocusable();
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey) {
          if (document.activeElement === first) {
            e.preventDefault();
            last.focus();
          }
        } else if (document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [applyModalTeam, closeApplyModal]);

  const persistChatProfile = (profile: StoredChatProfile) => {
    try {
      window.sessionStorage.setItem(
        CHAT_PROFILE_STORAGE_KEY,
        JSON.stringify(profile)
      );
    } catch {
      // Ignore storage errors
    }
  };

  const persistApplicantProfile = (profile: StoredApplicantProfile) => {
    try {
      const rawExisting = window.sessionStorage.getItem(
        APPLICANT_PROFILE_STORAGE_KEY
      );
      const parsedExisting = rawExisting
        ? (JSON.parse(rawExisting) as unknown)
        : null;
      const existing: StoredApplicantProfile =
        parsedExisting && typeof parsedExisting === "object"
          ? (parsedExisting as StoredApplicantProfile)
          : {};
      window.sessionStorage.setItem(
        APPLICANT_PROFILE_STORAGE_KEY,
        JSON.stringify({ ...existing, ...profile })
      );
    } catch {
      // Ignore storage errors
    }
  };

  const recordSentJoinRequest = (entry: StoredJoinRequestRef) => {
    try {
      const raw = window.localStorage.getItem(MY_JOIN_REQUESTS_STORAGE_KEY);
      const parsed = raw ? (JSON.parse(raw) as unknown) : [];
      const existing: StoredJoinRequestRef[] = Array.isArray(parsed)
        ? parsed.filter(
            (item): item is StoredJoinRequestRef =>
              Boolean(item) &&
              typeof item === "object" &&
              "id" in item &&
              "teamId" in item
          )
        : [];
      const deduped = [entry, ...existing.filter((x) => x.id !== entry.id)];
      window.localStorage.setItem(
        MY_JOIN_REQUESTS_STORAGE_KEY,
        JSON.stringify(deduped.slice(0, 30))
      );
    } catch {
      // Ignore storage errors
    }
  };

  const visibleChatMessages = useMemo(() => {
    if (chatIntentFilter === "all") return chatMessages;
    return chatMessages.filter((m) => m.intent === chatIntentFilter);
  }, [chatMessages, chatIntentFilter]);

  const visibleTeamPool = useMemo(() => {
    const query = teamPoolQuery.trim().toLocaleLowerCase("vi");
    return teamPool.filter((team) => {
      const isRecruiting = team.members.length < team.maxSize;
      if (teamPoolFilter === "recruiting" && !isRecruiting) return false;
      if (teamPoolFilter === "full" && isRecruiting) return false;
      if (!query) return true;
      const searchable = [
        team.name,
        ...team.members.flatMap((member) => [
          member.name,
          member.university,
          member.roleTitle,
          ...member.skills,
        ]),
      ]
        .join(" ")
        .toLocaleLowerCase("vi");
      return searchable.includes(query);
    });
  }, [teamPool, teamPoolFilter, teamPoolQuery]);

  const handleChatSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isEnded) return;
    const trimmedName = chatSenderName.trim();
    const trimmedContent = chatContent.trim();

    if (trimmedName.length < 2) {
      setChatSendError("Vui lòng nhập tên hiển thị (tối thiểu 2 ký tự).");
      return;
    }
    if (trimmedContent.length < 2) {
      setChatSendError("Nội dung tin nhắn cần ít nhất 2 ký tự.");
      return;
    }

    const targetCompId = competition.id;
    if (competition.isDemo) {
      setChatMessages((messages) => [
        ...messages,
        {
          id: `demo-chat-${Date.now()}`,
          competitionId: competition.id,
          senderName: trimmedName,
          senderInitials: trimmedName
            .split(/\s+/)
            .map((part) => part[0] ?? "")
            .join("")
            .slice(0, 2)
            .toUpperCase(),
          university: chatUni,
          rolePillar: chatRolePillar,
          intent: chatIntent,
          teamId: chatTaggedTeamId || undefined,
          lookingForPillars: chatLookingFor,
          content: trimmedContent,
          createdAt: new Date().toISOString(),
        },
      ]);
      setChatContent("");
      setChatSendError(null);
      setChatIntentFilter("all");
      return;
    }
    setChatSending(true);
    setChatSendError(null);

    try {
      const payload: {
        senderName: string;
        university: string;
        rolePillar: RolePillar;
        intent: ChatIntent;
        content: string;
        teamId?: string;
        lookingForPillars?: RolePillar[];
      } = {
        senderName: trimmedName,
        university: chatUni,
        rolePillar: chatRolePillar,
        intent: chatIntent,
        content: trimmedContent,
      };
      if (chatIntent === "recruiting") {
        if (chatTaggedTeamId) payload.teamId = chatTaggedTeamId;
        if (chatLookingFor.length > 0) {
          payload.lookingForPillars = chatLookingFor;
        }
      }

      const res = await fetch(
        `/api/competitions/${encodeURIComponent(targetCompId)}/chat`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const data = (await res.json()) as CompetitionChatPostResponse;
      if (activeCompIdRef.current !== targetCompId) return;

      if (!res.ok || !data.messages) {
        setChatSendError(
          data.error ?? "Không thể gửi tin nhắn lúc này. Vui lòng thử lại."
        );
        return;
      }

      setChatMessages(data.messages);
      setChatContent("");
      setChatIntentFilter("all");
      persistChatProfile({
        senderName: trimmedName,
        rolePillar: chatRolePillar,
        university: chatUni,
      });
      setApplyName((prev) => prev || trimmedName);
      if (!applyEmail.trim()) {
        setApplyRolePillar(chatRolePillar);
        setApplyUni(chatUni);
      }
      window.requestAnimationFrame(() => {
        chatEndRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "nearest",
        });
      });
    } catch {
      setChatSendError("Lỗi kết nối máy chủ khi gửi tin nhắn.");
    } finally {
      setChatSending(false);
    }
  };

  const handleClearApplicantQuick = () => {
    setApplyName("");
    setApplyEmail("");
    setApplyUni(UNIVERSITIES_LIST[0]);
    setApplyUniCustom("");
    setApplySkills("");
    setApplyNote("");
    setApplyError(null);
    try {
      window.sessionStorage.removeItem(APPLICANT_PROFILE_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  const handleJoinTeamSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!applyModalTeam || isEnded) return;

    const trimmedName = applyName.trim();
    const trimmedEmail = applyEmail.trim();
    if (!trimmedName || !trimmedEmail) {
      setApplyError("Vui lòng nhập đầy đủ họ tên và email liên hệ.");
      return;
    }

    const resolvedApplyUni =
      applyUni === OTHER_UNIVERSITY_OPTION
        ? applyUniCustom.trim() || OTHER_UNIVERSITY_OPTION
        : applyUni;

    const targetTeam = applyModalTeam;
    setApplyPending(true);
    setApplyError(null);
    setApplyNotice(null);

    try {
      if (competition.isDemo) {
        const requestId = `demo-join-${Date.now()}`;
        setAppliedTeamIds((prev) => ({ ...prev, [targetTeam.id]: requestId }));
        setApplyNotice(
          `Đã ghi nhận yêu cầu mô phỏng xin gia nhập ${targetTeam.name}. Dữ liệu chỉ lưu trong phiên trình duyệt, không gửi đến Ban tổ chức.`
        );
        setApplyNote("");
        closeApplyModal();
        return;
      }

      const res = await fetch("/api/teams/join-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          teamId: targetTeam.id,
          name: trimmedName,
          email: trimmedEmail,
          university: resolvedApplyUni,
          rolePillar: applyRolePillar,
          skills: applySkills.trim(),
          noteVi: applyNote.trim(),
        }),
      });
      const data = (await res.json()) as JoinRequestPostResponse;
      if (!res.ok || !data.request) {
        setApplyError(data.error ?? "Không thể gửi đơn xin gia nhập lúc này.");
        return;
      }

      const resolvedLeader = data.leaderName ?? getTeamLeaderName(targetTeam);
      setAppliedTeamIds((prev) => ({
        ...prev,
        [targetTeam.id]: data.request?.id ?? "sent",
      }));
      setApplyNotice(
        `Đã gửi đơn xin gia nhập đội ${targetTeam.name} — trưởng nhóm ${resolvedLeader} sẽ xem và duyệt đơn tại trang Ghép đội.`
      );
      setApplyNote("");
      recordSentJoinRequest({
        id: data.request.id,
        teamId: targetTeam.id,
        teamName: targetTeam.name,
        leaderName: resolvedLeader,
        competitionTitle: competition.title,
        createdAt: data.request.createdAt,
      });
      persistChatProfile({
        senderName: trimmedName,
        rolePillar: applyRolePillar,
        university:
          applyUni !== OTHER_UNIVERSITY_OPTION ? applyUni : chatUni,
      });
      persistApplicantProfile({
        name: trimmedName,
        email: trimmedEmail,
        university: applyUni,
        customUniversity:
          applyUni === OTHER_UNIVERSITY_OPTION ? applyUniCustom.trim() : "",
        rolePillar: applyRolePillar,
        skills: applySkills.trim(),
      });
      setChatSenderName((prev) => prev || trimmedName);
      closeApplyModal();
    } catch {
      setApplyError("Lỗi kết nối máy chủ khi gửi đơn xin gia nhập.");
    } finally {
      setApplyPending(false);
    }
  };

  const applyProfile = (profile: IpTestProfile) => {
    setScenarioId(profile.id);
    setRegName(profile.fullName);
    setRegEmail(profile.email);
    setRegTeam(profile.teamName);
    setIpResult(null);
  };

  const resetToRealIp = () => {
    setScenarioId("");
    setIpResult(null);
  };

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    if (!isHostedActive) return;

    const resolvedUni =
      regUni === OTHER_UNIVERSITY_OPTION
        ? regUniCustom.trim() || OTHER_UNIVERSITY_OPTION
        : regUni;

    if (competition.isDemo) {
      const teamName = regTeam.trim();
      setIpResult({
        decision: "ALLOWED",
        headlineVi: "Đăng ký mô phỏng thành công",
        detailVi:
          "Kết quả chỉ tồn tại trong phiên trình duyệt này; không gửi thông tin đến Ban tổ chức và không lưu lên máy chủ.",
        teamName,
      });
      setSubTeam(teamName);
      setSubUni(resolvedUni);
      return;
    }

    setRegPending(true);
    setIpResult(null);
    try {
      const payload: {
        competitionId: string;
        fullName: string;
        email: string;
        teamName: string;
        university: string;
        rolePillar: RolePillar;
        demoScenarioId?: string;
      } = {
        competitionId: competition.id,
        fullName: regName.trim(),
        email: regEmail.trim(),
        teamName: regTeam.trim(),
        university: resolvedUni,
        rolePillar: regRolePillar,
      };
      if (isDemoMode && scenarioId) {
        payload.demoScenarioId = scenarioId;
      }

      const res = await fetch("/api/registrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as RegistrationApiResponse;
      if (res.status === 409 || data.decision === "BLOCKED") {
        setIpResult({
          decision: "BLOCKED",
          headlineVi:
            data.headlineVi ?? "Không thể đăng ký do trùng thông tin dự thi",
          detailVi:
            data.detailVi ??
            data.error ??
            "Hệ thống phát hiện tài khoản hoặc thiết bị đã đăng ký đội khác trong cuộc thi này.",
          alertId: data.alertId,
          attemptsCount: data.attemptsCount,
          teamId: data.teamId,
          teamName: data.teamName,
          effectiveIp: data.effectiveIp,
          effectiveNetwork: data.effectiveNetwork,
          effectiveDeviceLabel: data.effectiveDeviceLabel,
        });
        void refreshSummary();
      } else if (!res.ok && !data.decision) {
        setIpResult({
          decision: "INVALID_INPUT",
          headlineVi: "Không thể đăng ký",
          detailVi: data.error ?? "Không thể hoàn tất đăng ký lúc này.",
        });
      } else {
        const decision = data.decision ?? "INVALID_INPUT";
        const confirmedTeamName = data.teamName ?? regTeam.trim();
        setIpResult({
          decision,
          headlineVi: data.headlineVi ?? "Kết quả đăng ký",
          detailVi: data.detailVi ?? data.error ?? "",
          alertId: data.alertId,
          attemptsCount: data.attemptsCount,
          teamId: data.teamId,
          teamName: confirmedTeamName,
          effectiveIp: data.effectiveIp,
          effectiveNetwork: data.effectiveNetwork,
          effectiveDeviceLabel: data.effectiveDeviceLabel,
        });
        if (decision === "ALLOWED" || decision === "SHARED_WIFI_REVIEW") {
          setSubTeam(confirmedTeamName);
          if (regUni === OTHER_UNIVERSITY_OPTION) {
            setSubUni(OTHER_UNIVERSITY_OPTION);
            setSubUniCustom(regUniCustom.trim());
          } else {
            setSubUni(regUni);
            setSubUniCustom("");
          }
          void loadCommunity(competition.id);
        }
        void refreshSummary();
      }
    } catch {
      setIpResult({
        decision: "INVALID_INPUT",
        headlineVi: "Lỗi kết nối",
        detailVi: "Không thể kết nối máy chủ kiểm tra đăng ký.",
      });
    } finally {
      setRegPending(false);
    }
  };

  const handleTrackSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isHostedActive) return;
    if (!subTitle.trim()) {
      setSubError("Vui lòng nhập tên dự án (không được để trống).");
      setSubNeedsRegister(false);
      return;
    }

    const resolvedSubUni =
      subUni === OTHER_UNIVERSITY_OPTION
        ? subUniCustom.trim() || OTHER_UNIVERSITY_OPTION
        : subUni;

    if (competition.isDemo) {
      setSubReceipt({
        submission: {
          id: `demo-submission-${Date.now()}`,
          competitionId: competition.id,
          teamId: "demo-team",
          teamName: subTeam.trim(),
          universityId: "demo-university",
          university: resolvedSubUni,
          memberUniversityIds: ["demo-university"],
          trackId: subTrack,
          projectTitle: subTitle.trim(),
          tagline: "",
          pitchDeckUrl: subDeck.trim(),
          demoUrl: subDemo.trim(),
          submittedAt: new Date().toISOString(),
          assignedJudgeIds: [],
          coiAvoidedNames: [],
          assignmentNoteVi:
            "Bài nộp mô phỏng; chưa gửi cho Ban tổ chức hoặc giám khảo.",
        },
        assignedJudges: [],
      });
      setSubError(null);
      setSubNeedsRegister(false);
      setSubTitle("");
      setSubDeck("");
      setSubDemo("");
      return;
    }

    setSubPending(true);
    setSubError(null);
    setSubNeedsRegister(false);
    setSubReceipt(null);

    try {
      const res = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          competitionId: competition.id,
          teamName: subTeam.trim(),
          university: resolvedSubUni,
          trackId: subTrack,
          projectTitle: subTitle.trim(),
          pitchDeckUrl: subDeck.trim(),
          demoUrl: subDemo.trim(),
        }),
      });
      const data = (await res.json()) as SubmissionResponse;
      if (!res.ok || !data.submission) {
        setSubError(data.error ?? "Không thể nộp bài lúc này.");
        if (res.status === 401 || res.status === 403) {
          setSubNeedsRegister(true);
        }
      } else {
        setSubReceipt({
          submission: data.submission,
          assignedJudges: data.assignedJudges ?? [],
        });
        setSubTitle("");
        setSubDeck("");
        setSubDemo("");
      }
    } catch {
      setSubError("Lỗi kết nối máy chủ khi nộp bài.");
    } finally {
      setSubPending(false);
    }
  };

  const activeScenario = IP_TEST_PROFILES.find((p) => p.id === scenarioId);
  const matchingCompHref = `/matching?competition=${encodeURIComponent(competition.id)}`;
  const communityTabCountLabel = isEnded
    ? chatMessages.length > 0
      ? `${chatMessages.length} tin`
      : null
    : recruitingTeams.length > 0 || chatMessages.length > 0
      ? `${recruitingTeams.length} đội · ${chatMessages.length} tin`
      : null;

  return (
    <div
      className="dark-surface min-h-screen bg-[#14161A] text-white"
      style={{
        backgroundImage:
          "radial-gradient(ellipse 80% 340px at 50% 0%, rgba(28, 63, 148, 0.36), rgba(45, 29, 98, 0.16) 45%, transparent 75%)",
        backgroundRepeat: "no-repeat",
      }}
    >
      <div className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6 sm:py-8">
        {/* Breadcrumb */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <Link
            href="/competitions"
            className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[#A3ACC2] transition-colors hover:text-white"
          >
            <IconArrowLeft className="h-4 w-4" />
            <span>Tất cả cuộc thi</span>
          </Link>
          <span className="text-[12.5px] text-[#8E96AB]">
            {isHosted ? "hustly buddy · Tổ chức trực tiếp" : "Cuộc thi đối tác / Nguồn ngoài"}
          </span>
        </div>

        {/* Rich Editorial Hero Header */}
        <section className="overflow-hidden rounded-2xl border border-[#2A2E3A] bg-[#1B1E26]">
          <div
            aria-hidden="true"
            className={
              isHosted && !isEnded
                ? "h-[3px] w-full bg-gradient-to-r from-[#7C3AED] via-[#4F46E5] to-[#3B82F6]"
                : "h-[3px] w-full bg-[#3A4154]"
            }
          />

          <div className="p-5 sm:p-7">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
              <CompetitionPoster
                comp={competition}
                size="hero"
                idPrefix="hero"
              />

              <div className="min-w-0 flex-1">
                {/* Badges Row */}
                <div className="flex flex-wrap items-center gap-2">
                  {renderStatusBadge(competition.status)}
                  <span
                    className={
                      isHosted
                        ? "inline-flex items-center gap-1 rounded-full border border-purple-400/35 bg-purple-500/20 px-3 py-1 text-[12px] font-semibold text-purple-200"
                        : "rounded-full bg-[#252935] px-3 py-1 text-[12px] font-medium text-[#C6CCE0]"
                    }
                  >
                    {isHosted ? "• hustly buddy" : "Nguồn ngoài"}
                  </span>
                  <span className="rounded-full bg-[#252935] px-3 py-1 text-[12px] font-medium text-[#D1D6E4]">
                    {TYPE_LABELS[competition.type]}
                  </span>
                  {competition.isDemo && (
                    <span className="rounded-full border border-amber-300/30 bg-amber-300/10 px-3 py-1 text-[12px] font-semibold text-amber-200">
                      Dữ liệu mô phỏng
                    </span>
                  )}
                </div>

                {/* Competition Title & Organizer */}
                <h1 className="mt-3 text-[23px] font-bold leading-[1.2] tracking-[-0.02em] text-white sm:text-[28px]">
                  {competition.title}
                </h1>
                <p className="mt-1.5 text-[14px] text-[#A3ACC2]">
                  {competition.organizer}
                </p>
                {competition.isDemo && (
                  <p className="mt-3 max-w-3xl rounded-xl border border-amber-300/20 bg-amber-300/[0.07] px-3.5 py-2.5 text-[12px] leading-relaxed text-amber-100/90">
                    Đây là cuộc thi giả lập để trình diễn giao diện. Bạn có thể
                    thử đăng ký, chat và nộp bài; tương tác chỉ nằm trong phiên
                    trình duyệt này, không gửi hoặc lưu lên máy chủ.
                  </p>
                )}

                {/* Top Action CTA Bar */}
                <div className="mt-4 flex flex-wrap items-center gap-2.5">
                  {!isEnded ? (
                    <>
                      <Link
                        href={matchingCompHref}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-[13.5px] font-semibold text-[#0B0F1C] transition-colors hover:bg-[#EEF1FF]"
                      >
                        <IconSparkles className="h-4 w-4 text-[#3350C8]" />
                        <span>Hỏi AI tìm đội cho cuộc thi này</span>
                        <IconArrowRight className="h-3.5 w-3.5" />
                      </Link>

                      {isHostedActive && (
                        <button
                          type="button"
                          onClick={() => setActiveTab("register")}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-400/40 bg-indigo-500/15 px-4 py-2 text-[13.5px] font-semibold text-white transition-colors hover:border-[#6C86FF] hover:bg-indigo-500/25"
                        >
                          <IconShieldCheck className="h-4 w-4 text-[#93B4FF]" />
                          <span>Đăng ký đội ngay</span>
                        </button>
                      )}

                      {!isHosted && competition.externalUrl && (
                        <a
                          href={competition.externalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[#3A4154] bg-[#14161A] px-4 py-2 text-[13.5px] font-semibold text-[#DCE2F7] transition-colors hover:border-white/70 hover:text-white"
                        >
                          <span>
                            Mở cổng BTC (
                            {competition.externalSourceLabel ?? "Chính thức"})
                          </span>
                          <IconArrowUpRight className="h-4 w-4" />
                        </a>
                      )}
                    </>
                  ) : (
                    <>
                      {competition.externalUrl && (
                        <a
                          href={competition.externalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[#3C4357] bg-[#222633] px-4 py-2 text-[13.5px] font-semibold text-white transition-colors hover:border-[#6C86FF]"
                        >
                          <span>
                            Xem bài công bố (
                            {competition.externalSourceLabel ?? "Fanpage BTC"})
                          </span>
                          <IconArrowUpRight className="h-4 w-4" />
                        </a>
                      )}
                      <Link
                        href="/competitions"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-[13.5px] font-semibold text-[#0B0F1C] transition-colors hover:bg-[#EEF1FF]"
                      >
                        <span>Khám phá cuộc thi đang mở</span>
                        <IconArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* 4-Stat Summary Row */}
          <div className="grid grid-cols-2 gap-4 border-t border-[#262A36] bg-[#151820] px-5 py-4 sm:grid-cols-4 sm:px-7">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8E96AB]">
                <IconTrophy className="h-3.5 w-3.5 text-[#FBBF24]" />
                <span>Giải thưởng</span>
              </span>
              <div className="mt-1 text-[14.5px] font-semibold text-[#FDE68A]">
                {competition.prizePool}
              </div>
            </div>

            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8E96AB]">
                <IconCalendar className="h-3.5 w-3.5 text-[#93B4FF]" />
                <span>Thời gian</span>
              </span>
              <div className="mt-1 text-[14.5px] font-semibold text-white">
                {competition.timeline}
              </div>
            </div>

            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8E96AB]">
                <IconCalendar className="h-3.5 w-3.5 text-[#93B4FF]" />
                <span>Hạn nộp</span>
              </span>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <span className="text-[14.5px] font-semibold tabular-nums text-white">
                  {competition.deadline}
                </span>
                {isEnded ? (
                  <span className="rounded-full border border-[#3C4357] bg-[#252935] px-2 py-0.5 text-[11px] font-medium text-[#B8C0D4]">
                    Đã kết thúc
                  </span>
                ) : (
                  <span
                    className={
                      daysLeft < 0
                        ? "rounded-full border border-rose-500/35 bg-rose-500/15 px-2 py-0.5 text-[11px] font-medium text-rose-300"
                        : daysLeft === 0
                          ? "rounded-full border border-amber-500/35 bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-300"
                          : "rounded-full border border-emerald-500/35 bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-300"
                    }
                  >
                    {formatCountdownShort(daysLeft)}
                  </span>
                )}
              </div>
            </div>

            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8E96AB]">
                <IconMapPin className="h-3.5 w-3.5 text-[#93B4FF]" />
                <span>Địa điểm &amp; Quy mô</span>
              </span>
              <div className="mt-1 text-[14px] font-medium text-[#DCE2F7]">
                {competition.location} ·{" "}
                <span className="tabular-nums text-white">
                  {competition.participantsCount} thí sinh
                </span>
              </div>
            </div>
          </div>
        </section>

        <section
          aria-label="Bảng điều khiển cuộc thi"
          className="mt-5 grid grid-cols-1 gap-3 lg:grid-cols-3"
        >
          <article className="rounded-2xl border border-[#3A2D2C] bg-[linear-gradient(145deg,#2A1B1A,#1B1E26_72%)] p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#F19A91]">
                Giai đoạn hiện tại
              </p>
              <span className="flex items-center gap-1.5" aria-label="Tiến độ">
                {[0, 1, 2, 3].map((step) => (
                  <span
                    className={`h-1.5 w-5 rounded-full ${
                      competition.status === "ended" ||
                      (competition.status === "ongoing" && step < 3) ||
                      (competition.status === "open" && step < 2)
                        ? "bg-[#56C783]"
                        : competition.status === "upcoming" && step === 0
                          ? "bg-[#DFA84B]"
                          : "bg-white/15"
                    }`}
                    key={step}
                  />
                ))}
              </span>
            </div>
            <h2 className="mt-4 text-[24px] font-bold tracking-[-0.03em] text-white">
              {competition.status === "upcoming"
                ? "Sắp diễn ra"
                : competition.status === "open"
                  ? "Đang mở đăng ký"
                  : competition.status === "ongoing"
                    ? "Đang diễn ra"
                    : "Đã kết thúc"}
            </h2>
            <p className="mt-1 text-[12px] leading-5 text-[#B6B6C2]">
              {competition.timeline}
            </p>
            <div className="mt-4 rounded-xl border border-white/[0.08] bg-black/20 px-3.5 py-3">
              <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#A7A8B5]">
                Hạn nộp theo thông tin cuộc thi
              </p>
              <p className="mt-1 text-[14px] font-semibold text-white">
                {competition.deadline}
              </p>
            </div>
            {isHostedActive && (
              <button
                className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-full bg-[#F59B91] px-4 text-[12px] font-bold text-[#271414] transition hover:bg-[#FFB0A6]"
                onClick={() => setActiveTab("submit")}
                type="button"
              >
                <IconUpload className="h-4 w-4" />
                Nộp bài dự thi
                <IconArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </article>

          <article className="rounded-2xl border border-[#303030] bg-[#191919] p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#B9BBC5]">
                Đội của tôi
              </p>
              <Link
                className="rounded-full border border-white/[0.1] bg-white/[0.05] px-2.5 py-1 text-[10px] font-medium text-[#B8BBC8] transition hover:border-[#8295FF]/50 hover:text-white"
                href="/account"
              >
                Đăng nhập thí sinh
              </Link>
            </div>
            <h2 className="mt-4 text-[19px] font-bold text-white">
              Tìm đội phù hợp để bắt đầu
            </h2>
            <p className="mt-1.5 text-[12px] leading-5 text-[#A9A9B2]">
              {teamPool.length} đội trong danh sách ·{" "}
              {teamPool.filter((team) => team.members.length < team.maxSize).length}{" "}
              đội đang tuyển thành viên
            </p>
            <div className="mt-4 flex -space-x-2">
              {teamPool.slice(0, 4).map((team) => (
                <span
                  aria-label={team.name}
                  className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#191919] bg-[#343A58] text-[9px] font-bold text-white"
                  key={team.id}
                  title={team.name}
                >
                  {team.members[0]?.initials ?? "Đ"}
                </span>
              ))}
              <span className="flex h-8 min-w-8 items-center justify-center rounded-full border-2 border-[#191919] bg-[#292929] px-2 text-[10px] font-semibold text-[#C6C6CF]">
                {teamPool.length} đội
              </span>
            </div>
            <button
              className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-4 text-[12px] font-semibold text-white transition hover:bg-white/[0.12]"
              onClick={() => {
                setActiveTab("overview");
                window.requestAnimationFrame(() =>
                  document
                    .getElementById("team-pool")
                    ?.scrollIntoView({ behavior: "smooth", block: "start" })
                );
              }}
              type="button"
            >
              Xem đội &amp; tìm đồng đội
              <IconArrowRight className="h-3.5 w-3.5" />
            </button>
          </article>

          <article className="rounded-2xl border border-[#303030] bg-[#191919] p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#B9BBC5]">
                Thông tin cần biết
              </p>
              {competition.isDemo && (
                <span className="rounded-full border border-amber-300/25 bg-amber-300/10 px-2.5 py-1 text-[10px] font-semibold text-amber-200">
                  Mô phỏng
                </span>
              )}
            </div>
            <div className="mt-4 space-y-3">
              <div className="flex items-start gap-3">
                <IconCalendar className="mt-0.5 h-4 w-4 shrink-0 text-[#9AABFF]" />
                <div>
                  <p className="text-[11px] text-[#92949F]">Lịch trình</p>
                  <p className="mt-0.5 text-[12px] font-semibold text-white">
                    {competition.timeline}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <IconMapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#9AABFF]" />
                <div>
                  <p className="text-[11px] text-[#92949F]">Hình thức / địa điểm</p>
                  <p className="mt-0.5 text-[12px] font-semibold text-white">
                    {competition.location}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <IconTrophy className="mt-0.5 h-4 w-4 shrink-0 text-[#F5C45A]" />
                <div>
                  <p className="text-[11px] text-[#92949F]">Tổng giải thưởng</p>
                  <p className="mt-0.5 text-[12px] font-semibold text-[#FDE68A]">
                    {competition.prizePool}
                  </p>
                </div>
              </div>
            </div>
          </article>
        </section>

        {/* Full-Width Spacious Tab Bar (ZERO truncated labels) */}
        <div
          role="tablist"
          aria-label="Không gian cuộc thi"
          className="mt-6 flex flex-wrap items-center gap-1.5 rounded-2xl border border-[#2A2E3A] bg-[#161921] p-1.5"
        >
          <button
            id="tab-overview"
            type="button"
            role="tab"
            aria-selected={activeTab === "overview"}
            aria-controls="panel-overview"
            onClick={() => setActiveTab("overview")}
            className={
              activeTab === "overview"
                ? "inline-flex items-center gap-2 rounded-xl bg-[#252B3B] px-4 py-2.5 text-[13.5px] font-semibold text-white ring-1 ring-[#4B5B8A]"
                : "inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-[13.5px] font-medium text-[#A3ACC2] transition-colors hover:bg-white/[0.04] hover:text-white"
            }
          >
            <IconBookOpen className="h-4 w-4 shrink-0 text-[#93B4FF]" />
            <span>Tổng quan &amp; Thể lệ</span>
          </button>

          <button
            id="tab-community"
            type="button"
            role="tab"
            aria-selected={activeTab === "community"}
            aria-controls="panel-community"
            onClick={() => setActiveTab("community")}
            className={
              activeTab === "community"
                ? "inline-flex items-center gap-2 rounded-xl bg-[#252B3B] px-4 py-2.5 text-[13.5px] font-semibold text-white ring-1 ring-[#4B5B8A]"
                : "inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-[13.5px] font-medium text-[#A3ACC2] transition-colors hover:bg-white/[0.04] hover:text-white"
            }
          >
            <IconMessageSquare className="h-4 w-4 shrink-0 text-[#93B4FF]" />
            <span>
              {isEnded
                ? "Lưu trữ & Thảo luận"
                : "Đội đang tuyển & Chat tổng"}
            </span>
            {communityTabCountLabel && (
              <span className="rounded-full bg-[#3350C8]/45 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[#DCE2F7]">
                {communityTabCountLabel}
              </span>
            )}
          </button>

          {isHostedActive && (
            <>
              <button
                id="tab-register"
                type="button"
                role="tab"
                aria-selected={activeTab === "register"}
                aria-controls="panel-register"
                onClick={() => setActiveTab("register")}
                className={
                  activeTab === "register"
                    ? "inline-flex items-center gap-2 rounded-xl bg-[#252B3B] px-4 py-2.5 text-[13.5px] font-semibold text-white ring-1 ring-[#4B5B8A]"
                    : "inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-[13.5px] font-medium text-[#A3ACC2] transition-colors hover:bg-white/[0.04] hover:text-white"
                }
              >
                <IconShieldCheck className="h-4 w-4 shrink-0 text-[#93B4FF]" />
                <span>Đăng ký đội</span>
              </button>

              <button
                id="tab-submit"
                type="button"
                role="tab"
                aria-selected={activeTab === "submit"}
                aria-controls="panel-submit"
                onClick={() => setActiveTab("submit")}
                className={
                  activeTab === "submit"
                    ? "inline-flex items-center gap-2 rounded-xl bg-[#252B3B] px-4 py-2.5 text-[13.5px] font-semibold text-white ring-1 ring-[#4B5B8A]"
                    : "inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-[13.5px] font-medium text-[#A3ACC2] transition-colors hover:bg-white/[0.04] hover:text-white"
                }
              >
                <IconUpload className="h-4 w-4 shrink-0 text-[#93B4FF]" />
                <span>Nộp bài theo Track</span>
              </button>
            </>
          )}
        </div>

        {/* TAB 1: TỔNG QUAN & THỂ LỆ */}
        {activeTab === "overview" && (
          <div
            id="panel-overview"
            role="tabpanel"
            aria-labelledby="tab-overview"
            className="mt-6 space-y-6"
          >
            <section
              className="scroll-mt-24 border-b border-[#2A2E3A] pb-7"
              id="team-pool"
            >
              <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#93B4FF]">
                    Cộng đồng cuộc thi
                  </p>
                  <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <h2 className="text-[24px] font-bold tracking-[-0.035em] text-white sm:text-[28px]">
                      Tất cả team trong pool
                    </h2>
                    <span className="text-[12px] text-[#9BA3B8]">
                      {visibleTeamPool.length}/{teamPool.length} đội
                    </span>
                  </div>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                  <label className="flex min-h-10 items-center gap-2 rounded-full border border-[#343741] bg-[#191A1E] px-3.5 text-[#9298A8] sm:w-[250px]">
                    <IconSearch className="h-4 w-4 shrink-0" />
                    <span className="sr-only">Tìm đội thi</span>
                    <input
                      className="min-w-0 flex-1 bg-transparent text-[12px] text-white outline-none placeholder:text-[#858A98]"
                      onChange={(event) => setTeamPoolQuery(event.target.value)}
                      placeholder="Tìm team, kỹ năng..."
                      type="search"
                      value={teamPoolQuery}
                    />
                    {teamPoolQuery && (
                      <button
                        aria-label="Xóa từ khóa tìm đội"
                        className="rounded-full p-1 transition hover:bg-white/10 hover:text-white"
                        onClick={() => setTeamPoolQuery("")}
                        type="button"
                      >
                        <IconX className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </label>

                  <div
                    aria-label="Lọc đội thi"
                    className="flex min-h-10 items-center gap-1 rounded-full border border-[#343741] bg-[#191A1E] p-1"
                    role="group"
                  >
                    {(
                      [
                        ["all", "Tất cả"],
                        ["recruiting", "Đang tuyển"],
                        ["full", "Đã đủ"],
                      ] as const
                    ).map(([key, label]) => (
                      <button
                        aria-pressed={teamPoolFilter === key}
                        className={
                          teamPoolFilter === key
                            ? "rounded-full bg-white px-3 py-1.5 text-[11px] font-bold text-[#151515]"
                            : "rounded-full px-3 py-1.5 text-[11px] font-medium text-[#A6A9B2] transition hover:text-white"
                        }
                        key={key}
                        onClick={() => setTeamPoolFilter(key)}
                        type="button"
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <Link
                    className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-[#343741] bg-[#191A1E] px-4 text-[12px] font-semibold text-white transition hover:border-[#6C86FF]"
                    href={matchingCompHref}
                  >
                    <IconSparkles className="h-4 w-4 text-[#93B4FF]" />
                    AI tìm đội
                  </Link>
                </div>
              </div>

              {competition.isDemo && (
                <p className="mt-4 rounded-xl border border-amber-300/20 bg-amber-300/[0.06] px-3.5 py-2.5 text-[11px] leading-5 text-amber-100/85">
                  Danh sách đội và hồ sơ bên dưới là dữ liệu mô phỏng để bạn
                  xem thử. Yêu cầu tham gia chỉ được lưu trong phiên trình
                  duyệt, không gửi cho BTC.
                </p>
              )}

              {applyNotice && (
                <div
                  className="mt-4 rounded-xl border border-emerald-500/30 bg-emerald-500/[0.08] px-4 py-3 text-[12px] leading-5 text-emerald-200"
                  role="status"
                >
                  {applyNotice}
                </div>
              )}

              {visibleTeamPool.length === 0 ? (
                <div className="mt-5 rounded-2xl border border-[#2A2E3A] bg-[#1B1E26] px-5 py-10 text-center">
                  <IconUsers className="mx-auto h-6 w-6 text-[#93B4FF]" />
                  <p className="mt-3 text-[14px] font-semibold text-white">
                    {teamPool.length === 0
                      ? "Chưa có đội nào trong pool cuộc thi này"
                      : "Không tìm thấy đội phù hợp"}
                  </p>
                  <p className="mx-auto mt-1.5 max-w-lg text-[12px] leading-5 text-[#9BA3B8]">
                    {teamPool.length === 0
                      ? "Bạn có thể dùng AI ghép đội hoặc tạo đội mới trong khu vực Ghép đội."
                      : "Thử từ khóa khác hoặc chọn bộ lọc Tất cả."}
                  </p>
                  <Link
                    className="mt-4 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-[12px] font-bold text-[#11131A] transition hover:bg-[#EEF1FF]"
                    href={matchingCompHref}
                  >
                    Mở Ghép đội
                    <IconArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ) : (
                <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {visibleTeamPool.map((team, index) => {
                    const isRecruiting = team.members.length < team.maxSize;
                    const alreadyApplied = Boolean(appliedTeamIds[team.id]);
                    const analysis = analyzeMembers(
                      team.members,
                      competition.type
                    );
                    const openRoles = [
                      ...analysis.criticalGaps,
                      ...analysis.secondaryGaps,
                    ].slice(0, 3);

                    return (
                      <article
                        className="overflow-hidden rounded-[18px] border border-[#2D3038] bg-[#191A1E] transition duration-200 hover:-translate-y-0.5 hover:border-[#535D82] hover:shadow-[0_20px_40px_-28px_rgba(0,0,0,0.8)]"
                        key={team.id}
                      >
                        <div
                          className={`relative flex h-[112px] items-start justify-between p-4 ${
                            index % 4 === 0
                              ? "bg-[linear-gradient(115deg,#34496B,#795431)]"
                              : index % 4 === 1
                                ? "bg-[linear-gradient(115deg,#63362F,#342F4B)]"
                                : index % 4 === 2
                                  ? "bg-[linear-gradient(115deg,#543837,#49303A)]"
                                  : "bg-[linear-gradient(115deg,#B8AE9A,#4A4A48)]"
                          }`}
                        >
                          <span className="flex h-[56px] w-[56px] items-center justify-center rounded-[15px] border-2 border-[#151619] bg-[#17191D]/85 text-[13px] font-bold text-white shadow-lg">
                            {team.members[0]?.initials ?? team.name.slice(0, 2)}
                          </span>
                          <div className="flex flex-col items-end gap-1.5">
                            <span className="rounded-full border border-[#0D2B51]/60 bg-[#064C91] px-2.5 py-1 text-[10px] font-bold text-[#B9E0FF]">
                              {competition.status === "ongoing"
                                ? "★ Đang diễn ra"
                                : competition.status === "open"
                                  ? "● Đang mở"
                                  : "• Sắp diễn ra"}
                            </span>
                            {!isRecruiting && (
                              <span className="rounded-full bg-white px-2.5 py-1 text-[10px] font-bold text-[#30313A]">
                                Đội đã đủ
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="p-4">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h3 className="truncate text-[16px] font-bold text-white">
                                {team.name}
                              </h3>
                              <p className="mt-1 truncate text-[11px] text-[#A5A7B0]">
                                {team.members[0]?.university ??
                                  "Cộng đồng cuộc thi"}
                              </p>
                            </div>
                            <span className="shrink-0 rounded-full border border-white/10 bg-white/[0.05] px-2 py-1 text-[10px] font-semibold text-[#D1D2D7]">
                              {team.members.length}/{team.maxSize}
                            </span>
                          </div>

                          <div className="mt-3 flex min-h-8 flex-wrap gap-1.5">
                            {team.members.slice(0, 4).map((member) => (
                              <span
                                className="inline-flex items-center gap-1 rounded-full bg-[#292B32] px-2 py-1 text-[9px] text-[#D1D2D7]"
                                key={member.id}
                                title={`${member.name} · ${member.roleTitle}`}
                              >
                                <span className="font-bold text-white">
                                  {member.initials}
                                </span>
                                {ROLE_PILLAR_META[member.rolePillar].short}
                              </span>
                            ))}
                          </div>

                          <div className="mt-3 min-h-[31px]">
                            {openRoles.length > 0 && isRecruiting ? (
                              <div className="flex flex-wrap gap-1.5">
                                {openRoles.map((role) => (
                                  <span
                                    className="rounded-full border border-amber-400/20 bg-amber-400/[0.08] px-2 py-1 text-[9px] font-medium text-amber-200"
                                    key={role}
                                  >
                                    Tìm {ROLE_PILLAR_META[role].short}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <p className="text-[10px] text-[#8F929B]">
                                {isRecruiting
                                  ? "Đang mở cơ hội cho thành viên phù hợp"
                                  : "Danh sách thành viên đã đủ"}
                              </p>
                            )}
                          </div>

                          <div className="mt-4 flex items-center justify-between border-t border-white/[0.08] pt-3">
                            <span className="text-[10px] text-[#9A9CA5]">
                              {isRecruiting ? "Đang nhận thành viên" : "Đã đủ số lượng"}
                            </span>
                            <button
                              className={
                                alreadyApplied
                                  ? "rounded-full border border-emerald-400/25 bg-emerald-400/[0.08] px-3 py-1.5 text-[10px] font-bold text-emerald-200"
                                  : isRecruiting && !isEnded
                                    ? "rounded-full bg-white px-3 py-1.5 text-[10px] font-bold text-[#151515] transition hover:bg-[#E9ECFF]"
                                    : "cursor-not-allowed rounded-full border border-white/10 px-3 py-1.5 text-[10px] font-semibold text-[#83858D]"
                              }
                              disabled={!isRecruiting || isEnded || alreadyApplied}
                              onClick={(event) =>
                                openApplyModal(team, event.currentTarget)
                              }
                              type="button"
                            >
                              {alreadyApplied
                                ? "Đã gửi yêu cầu"
                                : isRecruiting && !isEnded
                                  ? "Xin gia nhập"
                                  : "Không nhận thêm"}
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Description & Status Notice */}
            <section className="rounded-2xl border border-[#2A2E3A] bg-[#1B1E26] p-5 sm:p-7">
              <h2 className="text-[17px] font-semibold text-white">
                Giới thiệu cuộc thi
              </h2>
              <p className="mt-3 text-[15px] leading-[1.7] text-[#D1D6E4]">
                {competition.summaryVi}
              </p>

              {/* Ended Archive Banner */}
              {isEnded && (
                <div
                  role="status"
                  className="mt-5 flex items-start gap-3 rounded-xl border border-[#3C4357] bg-[#14161A] p-4 text-[14px] text-[#C6CCE0]"
                >
                  <IconCalendar className="mt-0.5 h-4 w-4 shrink-0 text-[#9BA3B8]" />
                  <div className="space-y-1.5">
                    <div className="font-semibold text-white">
                      Mùa thi này đã kết thúc — Hồ sơ ở chế độ lưu trữ
                    </div>
                    <p className="text-[13.5px] leading-relaxed text-[#A3ACC2]">
                      Cổng đăng ký, ghép đội và gửi tin nhắn mới đã đóng. Bạn có
                      thể xem lại thông tin tổng kết, thảo luận lưu trữ hoặc tìm
                      các cuộc thi đang mở đăng ký trên hustly.space.
                    </p>
                  </div>
                </div>
              )}

              {/* Upcoming Gate Notice */}
              {competition.status === "upcoming" && (
                <div
                  role="status"
                  className="mt-5 flex items-start gap-3 rounded-xl border border-amber-500/35 bg-amber-500/10 p-4 text-[14px] text-amber-200"
                >
                  <IconCalendar className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                  <div>
                    Cổng đăng ký đội và nộp bài theo Track cho{" "}
                    <strong className="text-white">{competition.title}</strong>{" "}
                    sẽ mở theo lịch{" "}
                    <strong className="text-white">
                      {competition.timeline}
                    </strong>
                    . Bạn vẫn có thể vào mục Đội đang tuyển &amp; Chat tổng để
                    làm quen và lập đội trước ngay bây giờ.
                  </div>
                </div>
              )}

              {/* External Portal Notice (active external competitions) */}
              {!isHosted && !isEnded && (
                <div className="mt-5 flex items-start gap-3 rounded-xl border border-[#2D3240] bg-[#14161A] p-4 text-[14px] text-[#B8C0D4]">
                  <IconGlobe className="mt-0.5 h-4 w-4 shrink-0 text-[#93B4FF]" />
                  <p className="leading-relaxed">
                    Cuộc thi do{" "}
                    <strong className="font-semibold text-white">
                      {competition.organizer}
                    </strong>{" "}
                    tổ chức trên cổng riêng. Bạn có thể tìm đồng đội, xin gia
                    nhập các đội đang mở hoặc hỏi AI ghép đội trên hustly.space
                    trước khi nộp hồ sơ chính thức tại cổng BTC.
                  </p>
                </div>
              )}
            </section>

            {/* Clear 2-Path Choice BEFORE Registration (Active Competitions) */}
            {!isEnded && (
              <div className="grid gap-4 md:grid-cols-2">
                {/* Path 1: Solo / No Team Yet */}
                <div className="flex flex-col justify-between rounded-2xl border border-indigo-400/35 bg-[#161D33] p-5 sm:p-6">
                  <div>
                    <div className="inline-flex items-center gap-2 text-[15px] font-semibold text-white">
                      <IconUsers className="h-4 w-4 text-[#93B4FF]" />
                      <span>Đi 1 mình / Chưa có đội?</span>
                    </div>
                    <p className="mt-2 text-[13.5px] leading-relaxed text-[#C6CCE0]">
                      Không cần tự nghĩ tên đội ngay — hãy xem các đội đang
                      tuyển đúng kỹ năng của bạn trong phòng cộng đồng hoặc để
                      AI hustly quét và gợi ý đội phù hợp nhất.
                    </p>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={() => setActiveTab("community")}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-[13px] font-semibold text-[#0B0F1C] transition-colors hover:bg-[#EEF1FF]"
                    >
                      <IconMessageSquare className="h-3.5 w-3.5" />
                      <span>Vào Đội đang tuyển &amp; Chat tổng</span>
                    </button>
                    <Link
                      href={matchingCompHref}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-400/40 bg-[#1E2642] px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:border-white"
                    >
                      <IconSparkles className="h-3.5 w-3.5 text-[#93B4FF]" />
                      <span>Hỏi AI ghép đội</span>
                    </Link>
                  </div>
                </div>

                {/* Path 2: Already Have a Team */}
                <div className="flex flex-col justify-between rounded-2xl border border-[#2A2E3A] bg-[#1B1E26] p-5 sm:p-6">
                  <div>
                    <div className="inline-flex items-center gap-2 text-[15px] font-semibold text-white">
                      <IconShieldCheck className="h-4 w-4 text-emerald-400" />
                      <span>Đã có đội sẵn?</span>
                    </div>
                    <p className="mt-2 text-[13.5px] leading-relaxed text-[#A3ACC2]">
                      {isHostedActive
                        ? "Đăng ký giữ suất trực tiếp trên hustly.space (không cần CCCD hay thẻ sinh viên) và nộp bài theo từng Track chấm điểm."
                        : !isHosted
                          ? `Mở cổng chính thức của ${competition.organizer} để hoàn tất thủ tục đăng ký vòng loại cho đội.`
                          : "Chuẩn bị đội hình sẵn sàng trên trang Ghép đội để đăng ký ngay khi cổng sự kiện mở."}
                    </p>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2.5">
                    {isHostedActive ? (
                      <>
                        <button
                          type="button"
                          onClick={() => setActiveTab("register")}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-[13px] font-semibold text-[#0B0F1C] transition-colors hover:bg-[#EEF1FF]"
                        >
                          <span>Đăng ký đội ngay</span>
                          <IconArrowRight className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveTab("submit")}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[#3A4154] bg-[#14161A] px-4 py-2 text-[13px] font-semibold text-[#DCE2F7] transition-colors hover:border-white/70 hover:text-white"
                        >
                          <IconUpload className="h-3.5 w-3.5" />
                          <span>Nộp bài theo Track</span>
                        </button>
                      </>
                    ) : !isHosted && competition.externalUrl ? (
                      <a
                        href={competition.externalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-[13px] font-semibold text-[#0B0F1C] transition-colors hover:bg-[#EEF1FF]"
                      >
                        <span>
                          Mở cổng BTC (
                          {competition.externalSourceLabel ?? "Chính thức"})
                        </span>
                        <IconArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    ) : (
                      <Link
                        href={matchingCompHref}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-[13px] font-semibold text-[#0B0F1C] transition-colors hover:bg-[#EEF1FF]"
                      >
                        <span>Lập đội trên Ghép đội</span>
                        <IconArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Spacious 2-Column Tracks & Criteria Grid (Hosted Competitions) */}
            {isHosted && (
              <section className="rounded-2xl border border-[#2A2E3A] bg-[#1B1E26] p-5 sm:p-7">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-[17px] font-semibold text-white">
                      Danh sách Track &amp; Tiêu chí chấm điểm
                    </h2>
                    <p className="mt-1 text-[13.5px] text-[#9BA3B8]">
                      Mỗi bài nộp được hệ thống phân công tự động cho 2 giám
                      khảo độc lập theo đúng Track, tránh trùng trường hoặc cố
                      vấn của đội.
                    </p>
                  </div>
                  <span className="rounded-full bg-[#252935] px-3 py-1 text-[12px] font-semibold tabular-nums text-[#DCE2F7]">
                    {competitionTracks.length} Track chấm bài
                  </span>
                </div>

                <div className="mt-5 grid gap-4 md:grid-cols-2">
                  {competitionTracks.map((tr) => (
                    <div
                      key={tr.id}
                      className="flex flex-col justify-between rounded-xl border border-[#2A2E3A] bg-[#14161A] p-4 sm:p-5"
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="text-[15px] font-semibold text-white">
                            {tr.nameVi}
                          </h3>
                          <span className="rounded-full bg-[#252935] px-2.5 py-0.5 text-[11.5px] font-medium text-[#C6CCE0]">
                            {tr.criteriaVi.length} tiêu chí
                          </span>
                        </div>
                        <p className="mt-2 text-[13.5px] leading-relaxed text-[#A3ACC2]">
                          {tr.descriptionVi}
                        </p>
                      </div>
                      <ul className="mt-3.5 space-y-1.5 border-t border-[#242834] pt-3 text-[13px] text-[#DCE2F7]">
                        {tr.criteriaVi.map((criterion) => (
                          <li
                            key={criterion}
                            className="flex items-start gap-2"
                          >
                            <span
                              aria-hidden="true"
                              className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#6C86FF]"
                            />
                            <span>{criterion}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

        {/* TAB 2: ĐỘI ĐANG TUYỂN & CHAT TỔNG (Spacious 2-Column Layout) */}
        {activeTab === "community" && (
          <div
            id="panel-community"
            role="tabpanel"
            aria-labelledby="tab-community"
            className="mt-6 space-y-4"
          >
            {communityError && (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-[13.5px] text-rose-200"
              >
                <span className="inline-flex items-center gap-2">
                  <IconAlertTriangle className="h-4 w-4 shrink-0 text-rose-300" />
                  <span>{communityError}</span>
                </span>
                <button
                  type="button"
                  onClick={() => void loadCommunity(competition.id)}
                  className="rounded-lg border border-rose-400/40 bg-[#1B1E26] px-3 py-1 text-[12px] font-semibold text-white hover:border-white"
                >
                  Thử lại
                </button>
              </div>
            )}

            {applyNotice && (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-[13.5px] text-emerald-200"
              >
                <IconCheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                <span>{applyNotice}</span>
              </div>
            )}

            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
              {/* LEFT (lg:col-span-5): Recruiting Teams (or Archive Card if Ended) */}
              <section className="rounded-2xl border border-[#2A2E3A] bg-[#1B1E26] p-5 lg:col-span-5">
                {isEnded ? (
                  <div className="space-y-4">
                    <div className="flex items-center gap-2">
                      <IconUsers className="h-4 w-4 text-[#9BA3B8]" />
                      <h2 className="text-[16px] font-semibold text-white">
                        Trạng thái ghép đội
                      </h2>
                    </div>
                    <div className="rounded-xl border border-[#2E3446] bg-[#14161A] p-4 text-[13.5px] leading-relaxed text-[#B8C0D4]">
                      <p className="font-semibold text-white">
                        {competition.title} đã kết thúc
                      </p>
                      <p className="mt-1.5 text-[#9BA3B8]">
                        Hoạt động tuyển thành viên và ghép đội cho mùa thi này
                        đã đóng. Bạn có thể chuyển sang khám phá các cuộc thi
                        đang mở đăng ký hoặc nhờ AI ghép đội cho mùa thi mới.
                      </p>
                      <div className="mt-4 flex flex-wrap gap-2">
                        <Link
                          href="/competitions"
                          className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-[12.5px] font-semibold text-[#0B0F1C] hover:bg-[#EEF1FF]"
                        >
                          <span>Xem cuộc thi đang mở</span>
                          <IconArrowRight className="h-3.5 w-3.5" />
                        </Link>
                        <Link
                          href="/matching"
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[#3A4154] bg-[#1B1E26] px-3.5 py-2 text-[12.5px] font-semibold text-[#DCE2F7] hover:border-[#6C86FF] hover:text-white"
                        >
                          <IconSparkles className="h-3.5 w-3.5 text-[#93B4FF]" />
                          <span>Hỏi AI tìm đội</span>
                        </Link>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <IconUsers className="h-4 w-4 text-[#93B4FF]" />
                        <h2 className="text-[16px] font-semibold text-white">
                          Các đội đang tuyển người
                        </h2>
                        <span className="rounded-full bg-[#252935] px-2 py-0.5 text-[11.5px] font-semibold tabular-nums text-[#C6CCE0]">
                          {recruitingTeams.length}
                        </span>
                      </div>
                    </div>

                    {/* AI Matchmaker Shortcut */}
                    <Link
                      href={matchingCompHref}
                      className="flex items-center justify-between gap-3 rounded-xl border border-indigo-400/35 bg-[#161D33] px-3.5 py-2.5 text-[13px] font-semibold text-[#DCE2F7] transition-colors hover:border-[#6C86FF] hover:text-white"
                    >
                      <span className="inline-flex items-center gap-2">
                        <IconSparkles className="h-4 w-4 shrink-0 text-[#93B4FF]" />
                        <span>Hỏi AI lọc đội phù hợp nhất</span>
                      </span>
                      <IconArrowRight className="h-4 w-4 shrink-0 text-[#93B4FF]" />
                    </Link>

                    {communityLoading && recruitingTeams.length === 0 ? (
                      <div className="rounded-xl border border-[#2A2E3A] bg-[#14161A] p-5 text-center text-[13.5px] text-[#9BA3B8]">
                        Đang tải danh sách đội đang tuyển...
                      </div>
                    ) : recruitingTeams.length === 0 ? (
                      <div className="rounded-xl border border-[#2A2E3A] bg-[#14161A] p-5 text-[13.5px] text-[#A3ACC2]">
                        <p className="leading-relaxed">
                          Hiện chưa có đội công khai nào đang mở tuyển riêng cho{" "}
                          <strong className="text-white">
                            {competition.title}
                          </strong>
                          . Bạn có thể nhắn vào Chat tổng bên cạnh hoặc tạo đội
                          mới trên trang Ghép đội.
                        </p>
                        <Link
                          href={matchingCompHref}
                          className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#93B4FF] hover:text-white"
                        >
                          <span>Mở Ghép đội &amp; AI gợi ý</span>
                          <IconArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {recruitingTeams.map((team) => {
                          const analysis = analyzeMembers(
                            team.members,
                            competition.type
                          );
                          const missingPillars = [
                            ...analysis.criticalGaps,
                            ...analysis.secondaryGaps,
                          ];
                          const leaderName = getTeamLeaderName(team);
                          const alreadyApplied = Boolean(
                            appliedTeamIds[team.id]
                          );

                          return (
                            <div
                              key={team.id}
                              className="rounded-xl border border-[#2A2E3A] bg-[#14161A] p-4 transition-colors hover:border-[#3F4860]"
                            >
                              <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <h3 className="text-[15px] font-semibold text-white">
                                      {team.name}
                                    </h3>
                                    <span className="rounded-full bg-[#252935] px-2 py-0.5 text-[11px] font-medium tabular-nums text-[#C6CCE0]">
                                      {team.members.length}/{team.maxSize} người
                                    </span>
                                    <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-emerald-300">
                                      {analysis.balanceScore}% cân bằng
                                    </span>
                                  </div>

                                  <div className="mt-1.5 text-[12px] text-[#9BA3B8]">
                                    Trưởng nhóm duyệt:{" "}
                                    <strong className="font-semibold text-[#DCE2F7]">
                                      {leaderName}
                                    </strong>
                                  </div>
                                </div>

                                {alreadyApplied ? (
                                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/15 px-3 py-1 text-[12px] font-semibold text-emerald-200">
                                    <IconCheckCircle className="h-3.5 w-3.5" />
                                    <span>Đã gửi đơn</span>
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={(e) =>
                                      openApplyModal(team, e.currentTarget)
                                    }
                                    className="shrink-0 rounded-full bg-white px-3.5 py-1.5 text-[12.5px] font-semibold text-[#0B0F1C] transition-colors hover:bg-[#EEF1FF]"
                                  >
                                    Xin gia nhập
                                  </button>
                                )}
                              </div>

                              {missingPillars.length > 0 && (
                                <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11.5px]">
                                  <span className="text-[#9BA3B8]">
                                    Đang thiếu:
                                  </span>
                                  {missingPillars.map((pillar) => (
                                    <span
                                      key={pillar}
                                      className="rounded-full border border-amber-500/35 bg-amber-500/15 px-2 py-0.5 font-medium text-amber-200"
                                    >
                                      {ROLE_PILLAR_META[pillar].short}
                                    </span>
                                  ))}
                                </div>
                              )}

                              <div className="mt-2.5 flex flex-wrap gap-1.5">
                                {team.members.map((m) => (
                                  <span
                                    key={m.id}
                                    className="rounded-lg border border-[#262A36] bg-[#1B1E26] px-2 py-0.5 text-[11.5px] text-[#C6CCE0]"
                                  >
                                    {m.name} ·{" "}
                                    {ROLE_PILLAR_META[m.rolePillar].short}
                                  </span>
                                ))}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </section>

              {/* RIGHT (lg:col-span-7): Tall Comfortable Live Chat tổng */}
              <section className="rounded-2xl border border-[#2A2E3A] bg-[#1B1E26] p-5 lg:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <IconMessageSquare className="h-4 w-4 text-[#93B4FF]" />
                    <h2 className="text-[16px] font-semibold text-white">
                      Chat tổng của {competition.title}
                    </h2>
                    <span className="rounded-full bg-[#252935] px-2 py-0.5 text-[11.5px] font-semibold tabular-nums text-[#C6CCE0]">
                      {chatMessages.length}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => void loadCommunity(competition.id)}
                    disabled={communityLoading}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#323746] bg-[#14161A] px-3 py-1 text-[12px] font-medium text-[#C6CCE0] transition-colors hover:border-[#6C86FF] hover:text-white disabled:opacity-50"
                  >
                    <IconRefresh className="h-3.5 w-3.5" />
                    <span>
                      {communityLoading ? "Đang tải..." : "Làm mới"}
                    </span>
                  </button>
                </div>

                {/* Intent Filter Pills */}
                <div
                  role="group"
                  aria-label="Lọc tin nhắn chat tổng"
                  className="mt-3.5 flex flex-wrap gap-1.5"
                >
                  {(
                    [
                      ["all", "Tất cả"],
                      ["looking-for-team", "Đi 1 mình · Tìm đội"],
                      ["recruiting", "Đội đang tuyển"],
                      ["general", "Thảo luận"],
                    ] as const
                  ).map(([key, label]) => {
                    const active = chatIntentFilter === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setChatIntentFilter(key)}
                        className={
                          active
                            ? "rounded-full bg-white px-3 py-1 text-[12px] font-semibold text-[#0B0F1C]"
                            : "rounded-full border border-[#2D3240] bg-[#14161A] px-3 py-1 text-[12px] font-medium text-[#A3ACC2] transition-colors hover:border-[#4B5570] hover:text-white"
                        }
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>

                {/* Tall Chronological Message Feed (max-h-[460px]) */}
                <div className="mt-3.5 max-h-[460px] min-h-[260px] space-y-3 overflow-y-auto rounded-xl border border-[#2A2E3A] bg-[#12141A] p-3.5">
                  {communityLoading && chatMessages.length === 0 ? (
                    <p className="py-10 text-center text-[13.5px] text-[#9BA3B8]">
                      Đang tải tin nhắn Chat tổng...
                    </p>
                  ) : visibleChatMessages.length === 0 ? (
                    <p className="py-10 text-center text-[13.5px] text-[#9BA3B8]">
                      {isEnded
                        ? "Không có tin nhắn lưu trữ nào trong mục này."
                        : "Chưa có tin nhắn nào trong mục này — hãy là người đầu tiên bắt chuyện tìm đồng đội!"}
                    </p>
                  ) : (
                    visibleChatMessages.map((msg) => {
                      const intentMeta = CHAT_INTENT_META[msg.intent];
                      const matchedOpenTeam =
                        !isEnded && msg.teamId && msg.teamName
                          ? recruitingTeams.find((t) => t.id === msg.teamId)
                          : undefined;
                      const timeStr = formatChatTime(msg.createdAt);

                      return (
                        <div
                          key={msg.id}
                          className="rounded-xl border border-[#262A36] bg-[#1B1E26] p-3.5"
                        >
                          <div className="flex items-start gap-3">
                            <span
                              aria-hidden="true"
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#253263] text-[12px] font-bold text-[#DCE2F7]"
                            >
                              {msg.senderInitials}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center justify-between gap-1.5">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-[13.5px] font-semibold text-white">
                                    {msg.senderName}
                                  </span>
                                  <span className="text-[12px] text-[#9BA3B8]">
                                    {msg.university}
                                  </span>
                                  <span className="rounded-full bg-[#252935] px-2 py-0.5 text-[10.5px] font-medium text-[#D1D6E4]">
                                    {ROLE_PILLAR_META[msg.rolePillar].short}
                                  </span>
                                  <span
                                    className={`rounded-full border px-2 py-0.5 text-[10.5px] font-semibold ${intentMeta.badgeClass}`}
                                  >
                                    {intentMeta.badge}
                                  </span>
                                </div>
                                {timeStr && (
                                  <span className="text-[11px] tabular-nums text-[#8E96AB]">
                                    {timeStr}
                                  </span>
                                )}
                              </div>

                              <p className="mt-1.5 whitespace-pre-wrap break-words text-[13.5px] leading-[1.6] text-[#DCE2F7]">
                                {msg.content}
                              </p>

                              {((msg.lookingForPillars &&
                                msg.lookingForPillars.length > 0) ||
                                matchedOpenTeam) && (
                                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    {msg.lookingForPillars &&
                                      msg.lookingForPillars.length > 0 && (
                                        <>
                                          <span className="text-[11.5px] text-[#8E96AB]">
                                            Cần tìm:
                                          </span>
                                          {msg.lookingForPillars.map((p) => (
                                            <span
                                              key={p}
                                              className="rounded-full border border-amber-500/30 bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-200"
                                            >
                                              {ROLE_PILLAR_META[p].short}
                                            </span>
                                          ))}
                                        </>
                                      )}
                                  </div>

                                  {matchedOpenTeam &&
                                    (appliedTeamIds[matchedOpenTeam.id] ? (
                                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/15 px-2.5 py-1 text-[11.5px] font-semibold text-emerald-200">
                                        <IconCheckCircle className="h-3 w-3" />
                                        <span>
                                          Đã gửi đơn vào {matchedOpenTeam.name}
                                        </span>
                                      </span>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={(e) =>
                                          openApplyModal(
                                            matchedOpenTeam,
                                            e.currentTarget
                                          )
                                        }
                                        className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[12px] font-semibold text-[#0B0F1C] transition-colors hover:bg-[#EEF1FF]"
                                      >
                                        <span>
                                          Xin vào đội {matchedOpenTeam.name}
                                        </span>
                                        <IconArrowRight className="h-3 w-3" />
                                      </button>
                                    ))}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={chatEndRef} />
                </div>

                {/* Read-Only Archive Banner when Ended, otherwise Live Composer */}
                {isEnded ? (
                  <div
                    role="status"
                    className="mt-4 flex items-center gap-2.5 rounded-xl border border-[#32384A] bg-[#14161A] px-4 py-3 text-[13px] text-[#B8C0D4]"
                  >
                    <IconCalendar className="h-4 w-4 shrink-0 text-[#8E96AB]" />
                    <span>
                      Cuộc thi đã kết thúc — phòng chat ở chế độ xem lưu trữ.
                    </span>
                  </div>
                ) : (
                  <form
                    onSubmit={handleChatSubmit}
                    className="mt-4 space-y-3 rounded-xl border border-[#2A2E3A] bg-[#14161A] p-4"
                  >
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="mr-1 text-[12px] font-medium text-[#9BA3B8]">
                        Mục đích:
                      </span>
                      {(
                        [
                          ["looking-for-team", "Đi 1 mình · Tìm đội"],
                          ["recruiting", "Đội đang tuyển"],
                          ["general", "Thảo luận"],
                        ] as const
                      ).map(([intentKey, label]) => {
                        const active = chatIntent === intentKey;
                        return (
                          <button
                            key={intentKey}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setChatIntent(intentKey)}
                            className={
                              active
                                ? "rounded-full border border-[#6C86FF] bg-[#1E2642] px-3 py-1 text-[12px] font-semibold text-white"
                                : "rounded-full border border-[#2D3240] bg-[#1B1E26] px-3 py-1 text-[12px] font-medium text-[#A3ACC2] hover:text-white"
                            }
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>

                    {/* Sender Identity Rows (School on dedicated full-width row to prevent 2-line wrapping) */}
                    <div className="space-y-2.5">
                      <div className="grid gap-2.5 sm:grid-cols-2">
                        <div>
                          <label htmlFor="chat-sender-name" className="sr-only">
                            Tên của bạn
                          </label>
                          <input
                            id="chat-sender-name"
                            type="text"
                            value={chatSenderName}
                            onChange={(e) => {
                              setChatSenderName(e.target.value);
                              if (chatSendError) setChatSendError(null);
                            }}
                            placeholder="Tên của bạn *"
                            required
                            maxLength={60}
                            className="dark-input py-2 text-[13px]"
                          />
                        </div>

                        <div className="relative">
                          <label htmlFor="chat-role-pillar" className="sr-only">
                            Mảng kỹ năng
                          </label>
                          <select
                            id="chat-role-pillar"
                            value={chatRolePillar}
                            onChange={(e) =>
                              setChatRolePillar(e.target.value as RolePillar)
                            }
                            style={SELECT_NO_NATIVE_ARROW_STYLE}
                            className="dark-input w-full appearance-none truncate py-2 pr-8 text-[13px]"
                          >
                            {ROLE_PILLAR_ORDER.map((pillar) => (
                              <option
                                key={pillar}
                                value={pillar}
                                className="bg-[#12141A] text-white"
                              >
                                {ROLE_PILLAR_META[pillar].labelVi}
                              </option>
                            ))}
                          </select>
                          <IconChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9BA3B8]" />
                        </div>
                      </div>

                      <div className="relative w-full">
                        <label htmlFor="chat-uni" className="sr-only">
                          Trường học
                        </label>
                        <select
                          id="chat-uni"
                          value={chatUni}
                          onChange={(e) => setChatUni(e.target.value)}
                          style={SELECT_NO_NATIVE_ARROW_STYLE}
                          className="dark-input w-full appearance-none truncate py-2 pr-8 text-[13px]"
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
                        <IconChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9BA3B8]" />
                      </div>
                    </div>

                    {/* Optional Recruiting Team Tag + Looking-for Pillars */}
                    {chatIntent === "recruiting" && (
                      <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
                        {recruitingTeams.length > 0 && (
                          <div className="relative min-w-[200px] flex-1">
                            <label htmlFor="chat-team-id" className="sr-only">
                              Gắn tên đội đang tuyển
                            </label>
                            <select
                              id="chat-team-id"
                              value={chatTaggedTeamId}
                              onChange={(e) =>
                                setChatTaggedTeamId(e.target.value)
                              }
                              style={SELECT_NO_NATIVE_ARROW_STYLE}
                              className="dark-input w-full appearance-none truncate py-1.5 pr-8 text-[12.5px]"
                            >
                              <option
                                value=""
                                className="bg-[#12141A] text-white"
                              >
                                Gắn đội đang tuyển (tuỳ chọn)
                              </option>
                              {recruitingTeams.map((t) => (
                                <option
                                  key={t.id}
                                  value={t.id}
                                  className="bg-[#12141A] text-white"
                                >
                                  Đội {t.name} ({t.members.length}/{t.maxSize})
                                </option>
                              ))}
                            </select>
                            <IconChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9BA3B8]" />
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[12px] text-[#9BA3B8]">
                            Cần tìm:
                          </span>
                          {ROLE_PILLAR_ORDER.map((pillar) => {
                            const picked = chatLookingFor.includes(pillar);
                            return (
                              <button
                                key={pillar}
                                type="button"
                                aria-pressed={picked}
                                onClick={() =>
                                  setChatLookingFor((prev) =>
                                    toggleArrayItem(prev, pillar)
                                  )
                                }
                                className={
                                  picked
                                    ? "rounded-full border border-amber-400/50 bg-amber-500/20 px-2.5 py-0.5 text-[11.5px] font-semibold text-amber-200"
                                    : "rounded-full border border-[#2D3240] bg-[#1B1E26] px-2.5 py-0.5 text-[11.5px] text-[#9BA3B8] hover:text-white"
                                }
                              >
                                {ROLE_PILLAR_META[pillar].short}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Message Input + Submit */}
                    <div className="flex items-center gap-2">
                      <label htmlFor="chat-content" className="sr-only">
                        Nội dung tin nhắn
                      </label>
                      <input
                        id="chat-content"
                        type="text"
                        value={chatContent}
                        onChange={(e) => {
                          setChatContent(e.target.value);
                          if (chatSendError) setChatSendError(null);
                        }}
                        maxLength={500}
                        placeholder="VD: Mình làm UI/UX ở FPT, đi 1 mình muốn tìm đội cho cuộc thi này..."
                        required
                        className="dark-input flex-1 py-2.5 text-[13.5px]"
                      />
                      <button
                        type="submit"
                        disabled={chatSending}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-[13px] font-semibold text-[#0B0F1C] transition-colors hover:bg-[#EEF1FF] disabled:opacity-60"
                      >
                        <IconSend className="h-3.5 w-3.5" />
                        <span>{chatSending ? "Đang gửi..." : "Gửi"}</span>
                      </button>
                    </div>

                    {chatSendError && (
                      <div
                        role="alert"
                        className="flex items-center gap-2 rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-[12.5px] text-rose-200"
                      >
                        <IconAlertTriangle className="h-3.5 w-3.5 shrink-0 text-rose-300" />
                        <span>{chatSendError}</span>
                      </div>
                    )}
                  </form>
                )}
              </section>
            </div>
          </div>
        )}

        {/* TAB 3: ĐĂNG KÝ ĐỘI (Hosted Open/Ongoing only) */}
        {isHostedActive && activeTab === "register" && (
          <div
            id="panel-register"
            role="tabpanel"
            aria-labelledby="tab-register"
            className="mt-6"
          >
            <section className="mx-auto max-w-[760px] rounded-2xl border border-[#2A2E3A] bg-[#1B1E26] p-5 sm:p-7">
              <form onSubmit={handleRegister} className="space-y-5">
                {/* Solo-Student Escape Hatch BEFORE Registration Form */}
                <div className="flex flex-col justify-between gap-3 rounded-xl border border-indigo-400/35 bg-[#161D33] p-4 sm:flex-row sm:items-center">
                  <p className="text-[13px] leading-relaxed text-[#DCE2F7]">
                    Đi thi một mình và chưa có tên đội? Không cần tự đặt tên đội
                    ngay — hãy xem các đội đang tuyển hoặc nhắn vào Chat tổng
                    trước.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab("community")}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-indigo-400/40 bg-[#1E2642] px-3.5 py-2 text-[12.5px] font-semibold text-white transition-colors hover:border-white hover:bg-[#283359]"
                  >
                    <IconMessageSquare className="h-3.5 w-3.5 text-[#93B4FF]" />
                    <span>Vào Chat tổng</span>
                  </button>
                </div>

                <div>
                  <h2 className="text-[18px] font-semibold text-white">
                    Đăng ký giữ suất đội thi
                  </h2>
                  <p className="mt-1.5 text-[13.5px] leading-[1.6] text-[#A3ACC2]">
                    Điền thông tin đại diện để giữ suất cho đội. Hệ thống tự
                    động kiểm tra công bằng để mỗi thí sinh chỉ dự thi ở 1 đội —
                    không yêu cầu CCCD hay thẻ sinh viên.
                  </p>
                </div>

                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="reg-name"
                      className="block text-[13px] font-medium text-[#D1D6E4]"
                    >
                      Họ tên
                    </label>
                    <input
                      id="reg-name"
                      type="text"
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder="VD: Nguyễn Minh An"
                      required
                      className="dark-input mt-1"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="reg-team"
                      className="block text-[13px] font-medium text-[#D1D6E4]"
                    >
                      Tên đội
                    </label>
                    <input
                      id="reg-team"
                      type="text"
                      value={regTeam}
                      onChange={(e) => setRegTeam(e.target.value)}
                      placeholder="VD: OrbitZero"
                      required
                      className="dark-input mt-1"
                    />
                  </div>
                </div>

                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="reg-email"
                      className="block text-[13px] font-medium text-[#D1D6E4]"
                    >
                      Email liên hệ
                    </label>
                    <input
                      id="reg-email"
                      type="email"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="VD: an.nguyen@gmail.com"
                      required
                      className="dark-input mt-1"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="reg-uni"
                      className="block text-[13px] font-medium text-[#D1D6E4]"
                    >
                      Trường học / Đơn vị
                    </label>
                    <div className="relative mt-1">
                      <select
                        id="reg-uni"
                        value={regUni}
                        onChange={(e) => setRegUni(e.target.value)}
                        style={SELECT_NO_NATIVE_ARROW_STYLE}
                        className="dark-input w-full appearance-none truncate pr-9"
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
                      <IconChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9BA3B8]" />
                    </div>
                  </div>
                </div>

                {regUni === OTHER_UNIVERSITY_OPTION && (
                  <div>
                    <label
                      htmlFor="reg-uni-custom"
                      className="block text-[13px] font-medium text-[#D1D6E4]"
                    >
                      Tên trường hoặc đơn vị của bạn
                    </label>
                    <input
                      id="reg-uni-custom"
                      type="text"
                      value={regUniCustom}
                      onChange={(e) => setRegUniCustom(e.target.value)}
                      placeholder="VD: THPT Chuyên Hà Nội - Amsterdam hoặc ĐH RMIT"
                      required
                      className="dark-input mt-1"
                    />
                  </div>
                )}

                {/* Primary Role Pillar Selector */}
                <fieldset>
                  <legend className="block text-[13px] font-medium text-[#D1D6E4]">
                    Vai trò chính của bạn
                  </legend>
                  <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {ROLE_PILLAR_ORDER.map((pillar) => {
                      const active = regRolePillar === pillar;
                      return (
                        <button
                          key={pillar}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setRegRolePillar(pillar)}
                          className={
                            active
                              ? "rounded-xl border border-[#6C86FF] bg-[#1E2642] px-3 py-2 text-center text-[13px] font-semibold text-white ring-1 ring-[#6C86FF] transition-all"
                              : "rounded-xl border border-[#2D3240] bg-[#14161A] px-3 py-2 text-center text-[13px] font-medium text-[#C6CCE0] transition-colors hover:border-[#4B5570] hover:text-white"
                          }
                        >
                          {ROLE_PILLAR_META[pillar].short}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                {/* Presentation-Only Demo Controls (strictly hidden unless ?demo=1) */}
                {isDemoMode && (
                  <>
                    {activeScenario ? (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#4B5B8A] bg-[#1E2642] px-3.5 py-2.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1.5 rounded-md bg-[#3350C8] px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.05em] text-white">
                            <IconServer className="h-3.5 w-3.5" />
                            <span>Kịch bản thử nghiệm</span>
                          </span>
                          <span className="font-mono text-[12px] text-[#DCE2F7]">
                            {activeScenario.ipPreview}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={resetToRealIp}
                          className="shrink-0 rounded-lg border border-[#6C86FF]/50 bg-[#14161A] px-2.5 py-1 text-[12px] font-semibold text-[#C7D2FE] transition-colors hover:border-white hover:text-white"
                        >
                          Quay về IP thật
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#2A2E3A] bg-[#14161A] px-3.5 py-2.5">
                        <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.05em] text-emerald-300">
                          <IconServer className="h-3.5 w-3.5" />
                          <span>IP &amp; thiết bị thật</span>
                        </span>
                        <span className="text-[12.5px] text-[#B8C0D4]">
                          Chế độ kiểm tra mặc định từ kết nối hiện tại.
                        </span>
                      </div>
                    )}

                    <div className="rounded-xl border border-[#2A2E3A] bg-[#14161A]">
                      <button
                        type="button"
                        aria-expanded={showDemoPresets}
                        aria-controls="ip-demo-presets"
                        onClick={() => setShowDemoPresets((prev) => !prev)}
                        className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-[12.5px] font-medium text-[#C6CCE0] transition-colors hover:text-white"
                      >
                        <span className="inline-flex flex-wrap items-center gap-2">
                          <span>
                            Kiểm thử kịch bản IP (chỉ hoạt động trên localhost)
                          </span>
                          {activeScenario && (
                            <span className="rounded-full bg-[#253263] px-2 py-0.5 text-[11px] font-semibold text-[#C7D2FE]">
                              Đang chọn: {activeScenario.label}
                            </span>
                          )}
                        </span>
                        <IconChevronDown
                          className={
                            showDemoPresets
                              ? "h-4 w-4 shrink-0 rotate-180 text-[#9BA3B8] transition-transform"
                              : "h-4 w-4 shrink-0 text-[#9BA3B8] transition-transform"
                          }
                        />
                      </button>

                      {showDemoPresets && (
                        <div
                          id="ip-demo-presets"
                          className="border-t border-[#2A2E3A] p-3"
                        >
                          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[12px] text-[#9BA3B8]">
                              Bạn có thể tùy chỉnh tên đội/email mà vẫn giữ IP
                              mô phỏng, hoặc bấm Quay về IP thật bất cứ lúc nào.
                            </span>
                            <button
                              type="button"
                              onClick={resetToRealIp}
                              disabled={!scenarioId}
                              className="rounded-lg border border-[#3A4154] bg-[#1B1E26] px-2.5 py-1 text-[12px] font-semibold text-white transition-colors hover:border-[#6C86FF] disabled:cursor-not-allowed disabled:opacity-45"
                            >
                              Quay về IP thật
                            </button>
                          </div>

                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            {IP_TEST_PROFILES.map((p) => {
                              const isActive = scenarioId === p.id;
                              return (
                                <button
                                  key={p.id}
                                  type="button"
                                  aria-pressed={isActive}
                                  onClick={() => applyProfile(p)}
                                  className={
                                    isActive
                                      ? "flex h-full flex-col justify-between rounded-xl border border-[#6C86FF] bg-[#1E2642] p-3 text-left ring-1 ring-[#6C86FF] transition-all"
                                      : "flex h-full flex-col justify-between rounded-xl border border-[#2D3240] bg-[#1B1E26] p-3 text-left transition-colors hover:border-[#4B5570]"
                                  }
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="inline-flex items-center gap-2 text-[13px] font-semibold text-white">
                                      <span
                                        aria-hidden="true"
                                        className={`h-2 w-2 shrink-0 rounded-full ${TONE_DOT_CLASS[p.tone]}`}
                                      />
                                      <span>{p.label}</span>
                                    </span>
                                    <span
                                      className={`shrink-0 rounded-full border px-2 py-0.5 text-[10.5px] font-semibold ${TONE_BADGE_CLASS[p.tone]}`}
                                    >
                                      {p.badgeVi}
                                    </span>
                                  </div>
                                  <p className="mt-1.5 pl-4 text-[12px] text-[#A3ACC2]">
                                    {p.shortMeta}
                                  </p>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  </>
                )}

                <button
                  type="submit"
                  disabled={regPending}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white py-3 text-[14.5px] font-semibold text-[#0B0F1C] transition-colors hover:bg-[#EEF1FF] disabled:opacity-60"
                >
                  <IconShieldCheck className="h-4 w-4" />
                  <span>
                    {regPending
                      ? "Đang xác nhận đăng ký..."
                      : "Xác nhận đăng ký đội"}
                  </span>
                </button>

                {ipResult && (
                  <div
                    role={
                      ipResult.decision === "BLOCKED" ||
                      ipResult.decision === "INVALID_INPUT"
                        ? "alert"
                        : "status"
                    }
                    className={
                      ipResult.decision === "BLOCKED" ||
                      ipResult.decision === "INVALID_INPUT"
                        ? "rounded-xl border border-rose-500/35 bg-rose-500/10 p-4 text-[14px] text-rose-200"
                        : ipResult.decision === "SHARED_WIFI_REVIEW"
                          ? "rounded-xl border border-amber-500/35 bg-amber-500/10 p-4 text-[14px] text-amber-200"
                          : "rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-4 text-[14px] text-emerald-200"
                    }
                  >
                    <div className="flex items-start gap-2.5">
                      {ipResult.decision === "BLOCKED" ||
                      ipResult.decision === "INVALID_INPUT" ? (
                        <IconShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
                      ) : ipResult.decision === "SHARED_WIFI_REVIEW" ? (
                        <IconAlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                      ) : (
                        <IconCheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 font-semibold text-white">
                          <span>{ipResult.headlineVi}</span>
                          {ipResult.attemptsCount &&
                            ipResult.attemptsCount > 1 && (
                              <span className="rounded-full border border-rose-400/40 bg-rose-500/20 px-2 py-0.5 text-[11.5px] font-semibold tabular-nums text-rose-100">
                                ×{ipResult.attemptsCount} lần thử
                              </span>
                            )}
                        </div>
                        <p className="mt-1 text-[13px] leading-[1.55]">
                          {ipResult.detailVi}
                        </p>

                        {/* Raw IP telemetry strictly hidden unless ?demo=1 */}
                        {isDemoMode && ipResult.effectiveIp && (
                          <div className="mt-2 font-mono text-[11.5px] text-white/80">
                            {ipResult.effectiveIp}
                            {ipResult.effectiveNetwork
                              ? ` · ${ipResult.effectiveNetwork}`
                              : ""}
                            {ipResult.effectiveDeviceLabel
                              ? ` · ${ipResult.effectiveDeviceLabel}`
                              : ""}
                          </div>
                        )}

                        <div className="mt-3 flex flex-wrap items-center gap-2.5">
                          {(ipResult.decision === "ALLOWED" ||
                            ipResult.decision === "SHARED_WIFI_REVIEW") && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveTab("submit");
                                  setSubError(null);
                                  setSubNeedsRegister(false);
                                }}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white px-3 py-1.5 text-[12.5px] font-semibold text-[#0B0F1C] transition-colors hover:bg-[#EEF1FF]"
                              >
                                <span>Nộp bài theo Track ngay</span>
                                <IconArrowRight className="h-3.5 w-3.5" />
                              </button>
                              {ipResult.teamId && (
                                <Link
                                  href={`/matching?team=${encodeURIComponent(ipResult.teamId)}`}
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-[#1B1E26] px-3 py-1.5 text-[12.5px] font-semibold text-white transition-colors hover:border-[#6C86FF] hover:text-[#C7D2FE]"
                                >
                                  <span>
                                    Tìm thêm đồng đội cho đội{" "}
                                    {ipResult.teamName ?? regTeam.trim()} →
                                  </span>
                                </Link>
                              )}
                            </>
                          )}

                          {/* BTC organizer jump strictly hidden unless ?demo=1 */}
                          {isDemoMode && ipResult.alertId && (
                            <Link
                              href="/organizer"
                              className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#93B4FF] underline hover:text-white"
                            >
                              <span>
                                Mở bảng Kiểm soát IP của BTC ({ipResult.alertId}
                                )
                              </span>
                              <IconArrowRight className="h-3.5 w-3.5" />
                            </Link>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </form>
            </section>
          </div>
        )}

        {/* TAB 4: NỘP BÀI THEO TRACK (Hosted Open/Ongoing only) */}
        {isHostedActive && activeTab === "submit" && (
          <div
            id="panel-submit"
            role="tabpanel"
            aria-labelledby="tab-submit"
            className="mt-6"
          >
            <section className="mx-auto max-w-[780px] rounded-2xl border border-[#2A2E3A] bg-[#1B1E26] p-5 sm:p-7">
              <form onSubmit={handleTrackSubmit} className="space-y-5">
                <div>
                  <h2 className="text-[18px] font-semibold text-white">
                    Nộp bài dự thi theo Track
                  </h2>
                  <p className="mt-1.5 text-[13.5px] leading-[1.6] text-[#A3ACC2]">
                    Chọn đúng Track chấm điểm và điền liên kết Pitch Deck / Demo
                    thật của đội. Hệ thống sẽ tự động phân công giám khảo độc
                    lập tránh trùng trường hoặc cố vấn.
                  </p>
                </div>

                <fieldset>
                  <legend className="block text-[13px] font-medium text-[#D1D6E4]">
                    Chọn Track chấm bài
                  </legend>
                  <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {competitionTracks.map((tr) => {
                      const isSelected = subTrack === tr.id;
                      return (
                        <button
                          key={tr.id}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => setSubTrack(tr.id)}
                          className={
                            isSelected
                              ? "flex h-full flex-col justify-between rounded-xl border border-[#6C86FF] bg-[#1E2642] p-3.5 text-left ring-1 ring-[#6C86FF] transition-all"
                              : "flex h-full flex-col justify-between rounded-xl border border-[#2D3240] bg-[#14161A] p-3.5 text-left transition-colors hover:border-[#4B5570]"
                          }
                        >
                          <div className="flex w-full items-start justify-between gap-2">
                            <span className="text-[14px] font-semibold leading-snug text-white">
                              {tr.nameVi}
                            </span>
                            <span
                              className={
                                isSelected
                                  ? "shrink-0 rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-[#0B0F1C]"
                                  : "shrink-0 rounded-full bg-[#252935] px-2 py-0.5 text-[11px] font-medium text-[#A3ACC2]"
                              }
                            >
                              {tr.criteriaVi.length} tiêu chí
                            </span>
                          </div>
                          <p
                            className={
                              isSelected
                                ? "mt-1.5 line-clamp-2 text-[12.5px] leading-[1.45] text-[#DCE2F7]"
                                : "mt-1.5 line-clamp-2 text-[12.5px] leading-[1.45] text-[#9BA3B8]"
                            }
                          >
                            {tr.descriptionVi}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="sub-team"
                      className="block text-[13px] font-medium text-[#D1D6E4]"
                    >
                      Tên đội
                    </label>
                    <input
                      id="sub-team"
                      type="text"
                      value={subTeam}
                      onChange={(e) => {
                        setSubTeam(e.target.value);
                        if (subError) setSubError(null);
                        if (subNeedsRegister) setSubNeedsRegister(false);
                      }}
                      placeholder="VD: OrbitZero"
                      required
                      className="dark-input mt-1"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="sub-uni"
                      className="block text-[13px] font-medium text-[#D1D6E4]"
                    >
                      Trường / Đơn vị của đội
                    </label>
                    <div className="relative mt-1">
                      <select
                        id="sub-uni"
                        value={subUni}
                        onChange={(e) => setSubUni(e.target.value)}
                        style={SELECT_NO_NATIVE_ARROW_STYLE}
                        className="dark-input w-full appearance-none truncate pr-9"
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
                      <IconChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9BA3B8]" />
                    </div>
                  </div>
                </div>

                {subUni === OTHER_UNIVERSITY_OPTION && (
                  <div>
                    <label
                      htmlFor="sub-uni-custom"
                      className="block text-[13px] font-medium text-[#D1D6E4]"
                    >
                      Tên trường hoặc đơn vị của đội
                    </label>
                    <input
                      id="sub-uni-custom"
                      type="text"
                      value={subUniCustom}
                      onChange={(e) => setSubUniCustom(e.target.value)}
                      placeholder="VD: THPT Chuyên Hà Nội - Amsterdam hoặc ĐH RMIT"
                      required
                      className="dark-input mt-1"
                    />
                  </div>
                )}

                <div>
                  <label
                    htmlFor="sub-title"
                    className="block text-[13px] font-medium text-[#D1D6E4]"
                  >
                    Tên dự án
                  </label>
                  <input
                    id="sub-title"
                    type="text"
                    value={subTitle}
                    onChange={(e) => {
                      setSubTitle(e.target.value);
                      if (subError) setSubError(null);
                    }}
                    required
                    placeholder="VD: StudyFlow — Lịch ôn thi nhóm"
                    className="dark-input mt-1"
                  />
                </div>

                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="sub-deck"
                      className="block text-[13px] font-medium text-[#D1D6E4]"
                    >
                      Link Pitch Deck (≤ 10 slide)
                    </label>
                    <input
                      id="sub-deck"
                      type="url"
                      value={subDeck}
                      onChange={(e) => setSubDeck(e.target.value)}
                      placeholder="https://docs.google.com/presentation/..."
                      required
                      className="dark-input mt-1 text-[13px]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="sub-demo"
                      className="block text-[13px] font-medium text-[#D1D6E4]"
                    >
                      Link Demo / Repo
                    </label>
                    <input
                      id="sub-demo"
                      type="url"
                      value={subDemo}
                      onChange={(e) => setSubDemo(e.target.value)}
                      placeholder="https://github.com/... hoặc link demo sản phẩm"
                      required
                      className="dark-input mt-1 text-[13px]"
                    />
                  </div>
                </div>

                {subError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-xl border border-rose-500/35 bg-rose-500/10 p-3.5 text-[13.5px] text-rose-200"
                  >
                    <IconAlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
                    <div className="min-w-0 flex-1">
                      <p className="font-medium leading-[1.55]">{subError}</p>
                      {subNeedsRegister && (
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTab("register");
                            setRegTeam(subTeam.trim());
                            setScenarioId("");
                            setIpResult(null);
                            setSubError(null);
                            setSubNeedsRegister(false);
                          }}
                          className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg border border-rose-400/40 bg-[#1B1E26] px-3 py-1.5 text-[12.5px] font-semibold text-white transition-colors hover:border-[#6C86FF] hover:text-[#C7D2FE]"
                        >
                          <span>Chuyển sang tab Đăng ký đội →</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={subPending}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white py-3 text-[14.5px] font-semibold text-[#0B0F1C] transition-colors hover:bg-[#EEF1FF] disabled:opacity-60"
                >
                  <IconUpload className="h-4 w-4" />
                  <span>
                    {subPending
                      ? "Đang gửi bài và phân công giám khảo..."
                      : `Nộp bài vào Track ${TRACK_MAP[subTrack].nameVi}`}
                  </span>
                </button>

                {/* Visual Receipt Card with Assigned Judge Badges (auto-scrolled into view) */}
                {subReceipt && (
                  <div
                    ref={receiptRef}
                    role="status"
                    className="overflow-hidden rounded-xl border border-emerald-500/35 bg-[#14171F]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-500/25 bg-emerald-500/15 px-4 py-3">
                      <div className="flex items-center gap-2 text-[14px] font-semibold text-emerald-200">
                        <IconCheckCircle className="h-4 w-4 shrink-0 text-emerald-300" />
                        <span>
                          {competition.isDemo
                            ? "Đã nhận bài mô phỏng"
                            : `Đã nhận bài ${subReceipt.submission.id}`}
                        </span>
                      </div>
                      <span className="rounded-full border border-[#4B5B8A] bg-[#1E2642] px-2.5 py-0.5 text-[12px] font-semibold text-[#DCE2F7]">
                        Track {TRACK_MAP[subReceipt.submission.trackId].nameVi}
                      </span>
                    </div>

                    <div className="space-y-3 p-4">
                      <div className="text-[13.5px] text-[#C6CCE0]">
                        <strong className="font-semibold text-white">
                          {subReceipt.submission.projectTitle}
                        </strong>{" "}
                        · Đội {subReceipt.submission.teamName}
                      </div>

                      <div>
                        <span className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8E96AB]">
                          Giám khảo chấm bài của đội
                        </span>
                        {subReceipt.assignedJudges.length > 0 ? (
                          <div className="mt-2 flex flex-wrap gap-2">
                            {subReceipt.assignedJudges.map((judge) => (
                              <div
                                key={judge.id}
                                className="inline-flex items-center gap-2 rounded-full border border-[#2E3446] bg-[#1B1E26] py-1 pl-1.5 pr-3"
                              >
                                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#3350C8] text-[10.5px] font-semibold text-white">
                                  {getInitials(judge.name)}
                                </span>
                                <div className="leading-tight">
                                  <span className="block text-[12.5px] font-semibold text-white">
                                    {judge.name}
                                  </span>
                                  <span className="block text-[11px] text-[#9BA3B8]">
                                    {judge.organization}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="mt-1 text-[13px] font-medium text-[#9BA3B8]">
                            {competition.isDemo
                              ? "Bài nộp minh họa không được gửi cho Ban tổ chức hoặc giám khảo."
                              : "BTC đang sắp xếp giám khảo phù hợp cho bài nộp của đội."}
                          </p>
                        )}
                      </div>

                      <div className="flex items-start gap-2 rounded-lg border border-[#2A2E3A] bg-[#1B1E26] px-3 py-2 text-[12.5px] text-[#C6CCE0]">
                        <IconShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                        <span>
                          {competition.isDemo
                            ? "Đây là dữ liệu mô phỏng; không có giám khảo hoặc kết quả chấm thật."
                            : subReceipt.assignedJudges.length >= 2
                            ? "Đã phân công tự động 2 giám khảo độc lập (không trùng trường hoặc cố vấn của đội)."
                            : "Hệ thống chấm chéo tự động tránh giám khảo trùng trường hoặc cố vấn của đội."}
                        </span>
                      </div>

                      {/* Organizer jump strictly hidden unless ?demo=1 */}
                      {isDemoMode && (
                        <div className="border-t border-[#262A36] pt-2.5">
                          <Link
                            href="/organizer"
                            className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#93B4FF] underline hover:text-white"
                          >
                            <span>Xem bảng chia bài của BTC</span>
                            <IconArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </form>
            </section>
          </div>
        )}
      </div>

      {/* Centered WAI-ARIA Join-Team Application Modal */}
      {applyModalTeam && !isEnded && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeApplyModal();
          }}
        >
          <div
            ref={applyModalRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="apply-modal-title"
            className="dark-surface max-h-[90vh] w-full max-w-[540px] overflow-y-auto rounded-2xl border border-[#2E3446] bg-[#1B1E26] text-white shadow-[0_24px_64px_-12px_rgba(0,0,0,0.65)]"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#2A2E3A] bg-[#161921] px-5 py-4 sm:px-6">
              <div className="min-w-0">
                <span className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-[#93B4FF]">
                  Gửi đơn xin gia nhập đội
                </span>
                <h2
                  id="apply-modal-title"
                  className="mt-1 text-[19px] font-bold text-white"
                >
                  Đội {applyModalTeam.name}
                </h2>
                <p className="mt-1 text-[12.5px] text-[#A3ACC2]">
                  {competition.title} · {applyModalTeam.members.length}/
                  {applyModalTeam.maxSize} thành viên
                </p>
              </div>

              <button
                type="button"
                onClick={closeApplyModal}
                aria-label="Đóng hộp thoại xin gia nhập"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#32384A] bg-[#1B1E26] text-[#C6CCE0] transition-colors hover:border-white/60 hover:bg-[#252A38] hover:text-white"
              >
                <IconX className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={handleJoinTeamSubmit}
              className="space-y-4 px-5 py-5 sm:px-6"
            >
              {/* Transparent Leader Approval Banner + Quick Clear */}
              <div className="rounded-xl border border-indigo-400/35 bg-[#161D33] px-3.5 py-2.5 text-[12.5px] leading-relaxed text-[#DCE2F7]">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <span className="text-[#9BA3B8]">Người duyệt đơn: </span>
                    <strong className="font-semibold text-white">
                      {getTeamLeaderName(applyModalTeam)}
                    </strong>{" "}
                    (Trưởng nhóm)
                  </div>
                  <button
                    type="button"
                    onClick={handleClearApplicantQuick}
                    className="shrink-0 text-[11.5px] font-medium text-[#93B4FF] underline underline-offset-2 transition-colors hover:text-white"
                  >
                    Xóa nhanh / Nhập người mới
                  </button>
                </div>
                <p className="mt-0.5 text-[12px] text-[#B8C0D4]">
                  Đơn của bạn sẽ được gửi trực tiếp đến trưởng nhóm để xem và
                  duyệt tại trang Ghép đội.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="modal-apply-name"
                    className="block text-[12.5px] font-medium text-[#D1D6E4]"
                  >
                    Họ tên
                  </label>
                  <input
                    id="modal-apply-name"
                    type="text"
                    value={applyName}
                    onChange={(e) => setApplyName(e.target.value)}
                    placeholder="VD: Trần Khánh Linh"
                    required
                    className="dark-input mt-1 text-[13.5px]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="modal-apply-email"
                    className="block text-[12.5px] font-medium text-[#D1D6E4]"
                  >
                    Email liên hệ
                  </label>
                  <input
                    id="modal-apply-email"
                    type="email"
                    value={applyEmail}
                    onChange={(e) => setApplyEmail(e.target.value)}
                    placeholder="VD: linh.tran@gmail.com"
                    required
                    className="dark-input mt-1 text-[13.5px]"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="modal-apply-uni"
                    className="block text-[12.5px] font-medium text-[#D1D6E4]"
                  >
                    Trường học / Đơn vị
                  </label>
                  <div className="relative mt-1">
                    <select
                      id="modal-apply-uni"
                      value={applyUni}
                      onChange={(e) => setApplyUni(e.target.value)}
                      style={SELECT_NO_NATIVE_ARROW_STYLE}
                      className="dark-input w-full appearance-none truncate pr-8 text-[13px]"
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
                    <IconChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9BA3B8]" />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="modal-apply-skills"
                    className="block text-[12.5px] font-medium text-[#D1D6E4]"
                  >
                    Kỹ năng chính
                  </label>
                  <input
                    id="modal-apply-skills"
                    type="text"
                    value={applySkills}
                    onChange={(e) => setApplySkills(e.target.value)}
                    placeholder="VD: Figma, React, Pitching"
                    className="dark-input mt-1 text-[13px]"
                  />
                </div>
              </div>

              {applyUni === OTHER_UNIVERSITY_OPTION && (
                <div>
                  <label
                    htmlFor="modal-apply-uni-custom"
                    className="block text-[12.5px] font-medium text-[#D1D6E4]"
                  >
                    Nhập tên trường hoặc đơn vị
                  </label>
                  <input
                    id="modal-apply-uni-custom"
                    type="text"
                    value={applyUniCustom}
                    onChange={(e) => setApplyUniCustom(e.target.value)}
                    placeholder="VD: THPT Chuyên KHTN hoặc ĐH RMIT"
                    required
                    className="dark-input mt-1 text-[13px]"
                  />
                </div>
              )}

              <fieldset>
                <legend className="block text-[12.5px] font-medium text-[#D1D6E4]">
                  Mảng kỹ năng đóng góp
                </legend>
                <div className="mt-1.5 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                  {ROLE_PILLAR_ORDER.map((pillar) => {
                    const active = applyRolePillar === pillar;
                    return (
                      <button
                        key={pillar}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setApplyRolePillar(pillar)}
                        className={
                          active
                            ? "rounded-lg border border-[#6C86FF] bg-[#1E2642] px-2.5 py-2 text-xs font-semibold text-white"
                            : "rounded-lg border border-[#2D3240] bg-[#14161A] px-2.5 py-2 text-xs font-medium text-[#C6CCE0] hover:border-[#4B5570]"
                        }
                      >
                        {ROLE_PILLAR_META[pillar].short}
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <div>
                <label
                  htmlFor="modal-apply-note"
                  className="block text-[12.5px] font-medium text-[#D1D6E4]"
                >
                  Lời nhắn cho trưởng nhóm
                </label>
                <input
                  id="modal-apply-note"
                  type="text"
                  value={applyNote}
                  onChange={(e) => setApplyNote(e.target.value)}
                  maxLength={300}
                  placeholder="VD: Mình từng làm UI/UX 2 hackathon, có thể phụ trách demo & slide..."
                  className="dark-input mt-1 text-[13px]"
                />
              </div>

              {applyError && (
                <div
                  role="alert"
                  className="flex items-center gap-2 rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-[12.5px] text-rose-200"
                >
                  <IconAlertTriangle className="h-3.5 w-3.5 shrink-0 text-rose-300" />
                  <span>{applyError}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 border-t border-[#262A36] pt-3.5">
                <button
                  type="button"
                  onClick={closeApplyModal}
                  className="rounded-xl border border-[#323746] bg-[#14161A] px-4 py-2 text-[13px] font-medium text-[#C6CCE0] transition-colors hover:text-white"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={applyPending}
                  className="rounded-xl bg-white px-5 py-2 text-[13px] font-semibold text-[#0B0F1C] transition-colors hover:bg-[#EEF1FF] disabled:opacity-60"
                >
                  {applyPending
                    ? "Đang gửi..."
                    : `Gửi đơn vào ${applyModalTeam.name}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
