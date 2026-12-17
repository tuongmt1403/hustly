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
import {
  HACK_TRACKS,
  INITIAL_COMPETITIONS,
  TRACK_MAP,
  UNIVERSITIES_LIST,
} from "@/lib/mock-data";
import { useOrganizerSummary } from "@/lib/store";
import {
  CloneDecision,
  Competition,
  CompetitionHostMode,
  PublicJudgeSummary,
  TrackId,
  TrackSubmission,
} from "@/lib/types";

type ScenarioTone = "rose" | "amber" | "emerald";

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
    shortMeta: "Cùng IP nhà riêng & cookie thiết bị",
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
    shortMeta: "Cùng IP KTX · Thiết bị khác nhau",
    tone: "amber",
    fullName: "Phạm Đức Anh",
    email: "ducanh.ktx@gmail.com",
    teamName: "CampusFlow",
    ipPreview: "14.232.164.91 · Wi-Fi KTX Bách khoa · Windows 11 / Edge",
  },
  {
    id: "gmail-alias",
    label: "Lách Gmail +alias",
    badgeVi: "Chặn cứng",
    shortMeta: "Chuẩn hóa dấu chấm & +alias trùng khớp",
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
    shortMeta: "IP, thiết bị và email đều sạch",
    tone: "emerald",
    fullName: "Nguyễn Thu Trang",
    email: "thutrang.ftu@gmail.com",
    teamName: "EcoLink",
    ipPreview: "118.70.128.44 · FPT Telecom · macOS / Safari",
  },
] as const;

interface RegistrationApiResponse {
  decision?: CloneDecision;
  signalCode?: string;
  headlineVi?: string;
  detailVi?: string;
  alertId?: string;
  attemptsCount?: number;
  teamId?: string;
  effectiveIp?: string;
  effectiveNetwork?: string;
  effectiveDeviceLabel?: string;
  error?: string;
}

interface RegistrationFeedback {
  decision: CloneDecision;
  headlineVi: string;
  detailVi: string;
  alertId?: string;
  attemptsCount?: number;
  effectiveIp?: string;
  effectiveNetwork?: string;
  effectiveDeviceLabel?: string;
}

interface SubmissionResponse {
  submission?: TrackSubmission;
  assignedJudges?: PublicJudgeSummary[];
  error?: string;
}

interface IconProps {
  className?: string;
}

function IconSearch({ className = "h-4 w-4" }: IconProps) {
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
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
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

function IconBuilding({ className = "h-4 w-4" }: IconProps) {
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
      <path d="M6 22V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v18" />
      <path d="M2 22h20" />
      <path d="M10 8h.01" />
      <path d="M14 8h.01" />
      <path d="M10 12h.01" />
      <path d="M14 12h.01" />
      <path d="M10 16h4v6h-4z" />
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

function IconLayers({ className = "h-4 w-4" }: IconProps) {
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
      <path d="m12 2 9 4.5-9 4.5-9-4.5L12 2Z" />
      <path d="m3 12 9 4.5 9-4.5" />
      <path d="m3 17.5 9 4.5 9-4.5" />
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

function getInitials(name: string): string {
  const tokens = name
    .trim()
    .split(/\s+/)
    .filter((token) => token.length > 0 && !token.endsWith("."));
  if (tokens.length === 0) return "GK";
  if (tokens.length === 1) return tokens[0].slice(0, 2).toUpperCase();
  return `${tokens[tokens.length - 2][0]}${tokens[tokens.length - 1][0]}`.toUpperCase();
}

const TONE_DOT_CLASS: Record<ScenarioTone, string> = {
  rose: "bg-[#E11D48]",
  amber: "bg-[#D97706]",
  emerald: "bg-[#059669]",
};

const TONE_BADGE_CLASS: Record<ScenarioTone, string> = {
  rose: "bg-[#FFF1F2] text-[#BE123C] border-[#FECDD3]",
  amber: "bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]",
  emerald: "bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]",
};

export default function CompetitionsPage() {
  const { refreshSummary } = useOrganizerSummary();

  const [query, setQuery] = useState("");
  const [hostFilter, setHostFilter] = useState<"all" | CompetitionHostMode>(
    "all"
  );
  const [selected, setSelected] = useState<Competition | null>(null);
  const [modalTab, setModalTab] = useState<"register" | "submit">("register");

  const modalRef = useRef<HTMLDivElement | null>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  // Registration form (defaults to real server IP; demoScenarioId is strictly opt-in)
  const [scenarioId, setScenarioId] = useState<string>("");
  const [showDemoPresets, setShowDemoPresets] = useState<boolean>(false);
  const [regName, setRegName] = useState<string>("");
  const [regEmail, setRegEmail] = useState<string>("");
  const [regTeam, setRegTeam] = useState<string>("");
  const [regPending, setRegPending] = useState(false);
  const [ipResult, setIpResult] = useState<RegistrationFeedback | null>(null);

  // Track submit form
  const [subTeam, setSubTeam] = useState("OrbitZero");
  const [subUni, setSubUni] = useState(UNIVERSITIES_LIST[0]);
  const [subTrack, setSubTrack] = useState<TrackId>("ai-tech");
  const [subTitle, setSubTitle] = useState("");
  const [subDeck, setSubDeck] = useState("https://pitch.hustlyspace.com/deck");
  const [subDemo, setSubDemo] = useState("https://demo.vercel.app");
  const [subPending, setSubPending] = useState(false);
  const [subError, setSubError] = useState<string | null>(null);
  const [subNeedsRegister, setSubNeedsRegister] = useState(false);
  const [subReceipt, setSubReceipt] = useState<{
    submission: TrackSubmission;
    assignedJudges: PublicJudgeSummary[];
  } | null>(null);

  const counts = useMemo(() => {
    const hosted = INITIAL_COMPETITIONS.filter(
      (c) => c.hostMode === "hosted"
    ).length;
    const external = INITIAL_COMPETITIONS.filter(
      (c) => c.hostMode === "external"
    ).length;
    return {
      all: INITIAL_COMPETITIONS.length,
      hosted,
      external,
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return INITIAL_COMPETITIONS.filter((c) => {
      if (hostFilter !== "all" && c.hostMode !== hostFilter) return false;
      if (
        q &&
        !c.title.toLowerCase().includes(q) &&
        !c.organizer.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [hostFilter, query]);

  const closeModal = useCallback(() => {
    setSelected(null);
    const opener = openerRef.current;
    if (opener) {
      window.setTimeout(() => opener.focus(), 0);
    }
  }, []);

  // Full WAI-ARIA modal keyboard support: Escape close + focus trap + body scroll lock
  useEffect(() => {
    if (!selected) return;
    const dialog = modalRef.current;
    const focusables = dialog?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    );
    focusables?.[0]?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeModal();
        return;
      }
      if (e.key === "Tab" && dialog) {
        const list = Array.from(
          dialog.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        );
        if (list.length === 0) return;
        const first = list[0];
        const last = list[list.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [selected, closeModal]);

  const openModal = (
    comp: Competition,
    tab: "register" | "submit",
    trigger: HTMLElement
  ) => {
    openerRef.current = trigger;
    setSelected(comp);
    setModalTab(tab);
    setScenarioId("");
    setShowDemoPresets(false);
    setIpResult(null);
    setSubReceipt(null);
    setSubError(null);
    setSubNeedsRegister(false);
    if (comp.tracks && comp.tracks.length > 0) {
      setSubTrack(comp.tracks[0].id);
    }
  };

  const applyProfile = (p: IpTestProfile) => {
    setScenarioId(p.id);
    setRegName(p.fullName);
    setRegEmail(p.email);
    setRegTeam(p.teamName);
    setIpResult(null);
  };

  const resetToRealIp = () => {
    setScenarioId("");
    setIpResult(null);
  };

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setRegPending(true);
    setIpResult(null);
    try {
      const payload: {
        competitionId: string;
        fullName: string;
        email: string;
        teamName: string;
        demoScenarioId?: string;
      } = {
        competitionId: selected.id,
        fullName: regName.trim(),
        email: regEmail.trim(),
        teamName: regTeam.trim(),
      };
      if (scenarioId) {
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
          headlineVi: data.headlineVi ?? "Đăng ký bị chặn bởi hệ thống chống clone",
          detailVi:
            data.detailVi ??
            data.error ??
            "Phát hiện trùng lặp IP/thiết bị hoặc email đã đăng ký trước đó.",
          alertId: data.alertId,
          attemptsCount: data.attemptsCount,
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
        setIpResult({
          decision,
          headlineVi: data.headlineVi ?? "Kết quả đăng ký",
          detailVi: data.detailVi ?? data.error ?? "",
          alertId: data.alertId,
          attemptsCount: data.attemptsCount,
          effectiveIp: data.effectiveIp,
          effectiveNetwork: data.effectiveNetwork,
          effectiveDeviceLabel: data.effectiveDeviceLabel,
        });
        if (decision === "ALLOWED" || decision === "SHARED_WIFI_REVIEW") {
          setSubTeam(regTeam.trim());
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
    if (!selected || selected.hostMode !== "hosted") return;
    if (!subTitle.trim()) {
      setSubError("Vui lòng nhập tên dự án (không được để trống).");
      setSubNeedsRegister(false);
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
          competitionId: selected.id,
          teamName: subTeam.trim(),
          university: subUni,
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
      }
    } catch {
      setSubError("Lỗi kết nối máy chủ khi nộp bài.");
    } finally {
      setSubPending(false);
    }
  };

  const modalTracks = selected?.tracks ?? HACK_TRACKS;
  const activeScenario = IP_TEST_PROFILES.find((p) => p.id === scenarioId);
  const isFiltered = query.trim().length > 0 || hostFilter !== "all";

  return (
    <div className="bg-white">
      {/* Rich Editorial Deep-Navy Sub-Header with Subtle Sky Horizon */}
      <section className="subhero-sky dark-surface overflow-hidden pb-16 pt-11 text-white sm:pb-20 sm:pt-14">
        <div className="mx-auto flex max-w-[1160px] flex-col justify-between gap-6 px-6 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-white/15 bg-white/[0.08] px-3.5 py-1 text-[13px] font-medium text-[#E2E8F8]">
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-full bg-[#60A5FA]"
              />
              <span>
                {counts.hosted} sự kiện hustly buddy · {counts.external} cuộc
                thi nguồn ngoài
              </span>
            </div>

            <h1 className="mt-4 text-[34px] font-bold tracking-[-0.03em] text-white sm:text-[42px]">
              Cuộc thi &amp; Hackathon
            </h1>
            <p className="mt-2.5 text-[15.5px] leading-[1.65] text-[#DCE2F7] sm:text-[16px]">
              Sự kiện{" "}
              <strong className="font-semibold text-white">hustly buddy</strong>{" "}
              hỗ trợ đăng ký kiểm tra IP từ máy chủ và nộp bài theo Track trực
              tiếp. Cuộc thi nguồn ngoài dẫn thẳng tới cổng chính thức của BTC.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <Link
              href="/matching"
              className="btn-outline-on-dark group w-fit px-5 py-2.5 text-[14px]"
            >
              <IconUsers className="h-4 w-4 text-[#C7D2FE]" />
              <span>Tìm đồng đội</span>
              <IconArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* Crisp White Canvas with Floating Search & Filter Toolbar */}
      <div className="mx-auto max-w-[1160px] px-6 pb-16">
        {/* Elevated Floating Search & Filter Bar */}
        <div className="relative z-10 -mt-8 rounded-[14px] border border-[#E2E6F0] bg-white p-2.5 shadow-[0_14px_34px_-14px_rgba(4,7,26,0.18),0_2px_6px_-1px_rgba(4,7,26,0.06)] sm:p-3">
          <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
            {/* Search Input with Inline Icon & Clear CTA */}
            <div className="relative flex-1 lg:max-w-[440px]">
              <label htmlFor="comp-search" className="sr-only">
                Tìm tên cuộc thi hoặc đơn vị tổ chức
              </label>
              <IconSearch className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#52596E]" />
              <input
                ref={searchInputRef}
                id="comp-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm cuộc thi, đơn vị tổ chức..."
                className="w-full rounded-[10px] border border-[#DCE1EE] bg-[#F8FAFC] py-2.5 pl-10 pr-9 text-[14px] text-[#0B0F1C] placeholder:text-[#5A6278] transition-colors focus:border-[#3350C8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3350C8]/20 [&::-webkit-search-cancel-button]:appearance-none sm:text-[14.5px]"
              />
              {query.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    searchInputRef.current?.focus();
                  }}
                  aria-label="Xóa từ khóa tìm kiếm"
                  className="absolute right-2.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-[#52596E] transition-colors hover:bg-[#E8ECF4] hover:text-[#0B0F1C]"
                >
                  <IconX className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Segmented Filter Tabs */}
            <div
              role="group"
              aria-label="Lọc theo hình thức tổ chức"
              className="flex items-center justify-between gap-1 rounded-[10px] border border-[#E4E7F0] bg-[#F4F6FB] p-1 text-[12px] sm:inline-flex sm:w-auto sm:text-[13.5px]"
            >
              {(
                [
                  ["all", "Tất cả", counts.all],
                  ["hosted", "hustly buddy", counts.hosted],
                  ["external", "Nguồn ngoài", counts.external],
                ] as const
              ).map(([key, label, count]) => {
                const active = hostFilter === key;
                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setHostFilter(key)}
                    className={
                      active
                        ? "inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-[8px] bg-white px-2 py-2 font-semibold text-[#0B0F1C] shadow-[0_1px_3px_rgba(11,15,28,0.1)] ring-1 ring-[#E2E6F0] transition-all sm:gap-1.5 sm:px-3.5"
                        : "inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-[8px] px-2 py-2 font-medium text-[#52596E] transition-colors hover:text-[#0B0F1C] sm:gap-1.5 sm:px-3.5"
                    }
                  >
                    {key === "hosted" && (
                      <span
                        aria-hidden="true"
                        className="hidden h-1.5 w-1.5 shrink-0 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#3350C8] sm:inline-block"
                      />
                    )}
                    <span>{label}</span>
                    <span
                      className={
                        active
                          ? "rounded-full bg-[#EEF2FF] px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-[#3350C8] sm:text-[11.5px]"
                          : "rounded-full bg-[#E6EAF2] px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-[#52596E] sm:text-[11.5px]"
                      }
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Live Result Count & Quick Reset Row */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 text-[13.5px] text-[#52596E]">
          <p>
            Đang hiển thị{" "}
            <strong className="font-semibold tabular-nums text-[#0B0F1C]">
              {filtered.length}
            </strong>{" "}
            / {counts.all} cuộc thi
            {query.trim() ? (
              <>
                {" "}
                cho từ khóa{" "}
                <span className="font-medium text-[#0B0F1C]">
                  “{query.trim()}”
                </span>
              </>
            ) : null}
          </p>

          {isFiltered && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setHostFilter("all");
              }}
              className="inline-flex items-center gap-1 font-medium text-[#3350C8] hover:underline"
            >
              <IconX className="h-3.5 w-3.5" />
              <span>Đặt lại bộ lọc</span>
            </button>
          )}
        </div>

        {/* Empty State */}
        {filtered.length === 0 ? (
          <div className="light-card mt-5 flex flex-col items-center justify-center px-6 py-14 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#E2E6F0] bg-[#F8FAFC] text-[#52596E]">
              <IconSearch className="h-5 w-5" />
            </div>
            <p className="mt-4 text-[17px] font-semibold text-[#0B0F1C]">
              Không tìm thấy cuộc thi phù hợp
            </p>
            <p className="mt-1.5 max-w-md text-[14px] text-[#52596E]">
              Thử từ khóa khác hoặc đặt lại bộ lọc để xem toàn bộ{" "}
              {counts.all} cuộc thi đang có trên hệ thống.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setHostFilter("all");
              }}
              className="btn-light-outline mt-5"
            >
              Xóa bộ lọc
            </button>
          </div>
        ) : (
          <div className="mt-5 grid gap-6 md:grid-cols-2">
            {filtered.map((comp) => {
              const isHosted = comp.hostMode === "hosted";
              return (
                <article
                  key={comp.id}
                  className="light-card-hover group relative flex flex-col overflow-hidden"
                >
                  {/* 3px Visual-Scanning Top Accent Hairline */}
                  <div
                    aria-hidden="true"
                    className={
                      isHosted
                        ? "h-[3px] w-full bg-gradient-to-r from-[#7C3AED] via-[#4F46E5] to-[#3350C8]"
                        : "h-[3px] w-full bg-[#CBD5E1]"
                    }
                  />

                  <div className="flex flex-1 flex-col p-6 sm:p-7">
                    {/* Top Meta Badges & Deadline */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={
                            isHosted
                              ? "inline-flex items-center gap-1.5 rounded-full border border-[#DDD6FE] bg-[#F5F3FF] px-2.5 py-0.5 text-[12.5px] font-semibold text-[#6D28D9]"
                              : "inline-flex items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-0.5 text-[12.5px] font-medium text-[#475569]"
                          }
                        >
                          {isHosted ? (
                            <span
                              aria-hidden="true"
                              className="h-1.5 w-1.5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#3350C8]"
                            />
                          ) : (
                            <IconGlobe className="h-3.5 w-3.5 text-[#64748B]" />
                          )}
                          <span>
                            {isHosted
                              ? "hustly buddy · Trực tiếp"
                              : "Nguồn ngoài"}
                          </span>
                        </span>

                        {comp.status === "upcoming" ? (
                          <span className="inline-flex items-center rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-0.5 text-[12px] font-semibold text-[#92400E]">
                            Sắp mở
                          </span>
                        ) : comp.status === "ongoing" ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-0.5 text-[12px] font-semibold text-[#047857]">
                            <span
                              aria-hidden="true"
                              className="h-1.5 w-1.5 rounded-full bg-[#059669]"
                            />
                            Đang diễn ra
                          </span>
                        ) : (
                          <span className="inline-flex items-center rounded-full border border-[#DBEAFE] bg-[#EFF6FF] px-2.5 py-0.5 text-[12px] font-medium text-[#1D4ED8]">
                            Đang mở
                          </span>
                        )}
                      </div>

                      <span className="inline-flex items-center gap-1.5 text-[13px] font-medium tabular-nums text-[#52596E]">
                        <IconCalendar className="h-3.5 w-3.5 text-[#52596E]" />
                        <span>Hạn {comp.deadline}</span>
                      </span>
                    </div>

                    {/* Title & Organizer/Location */}
                    <h2 className="mt-4 text-[21px] font-bold leading-[1.24] tracking-[-0.025em] text-[#0B0F1C] sm:text-[22px]">
                      {comp.title}
                    </h2>

                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13.5px] text-[#52596E]">
                      <span className="inline-flex items-center gap-1.5">
                        <IconBuilding className="h-3.5 w-3.5 shrink-0 text-[#52596E]" />
                        <span>{comp.organizer}</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <IconMapPin className="h-3.5 w-3.5 shrink-0 text-[#52596E]" />
                        <span>{comp.location}</span>
                      </span>
                    </div>

                    {/* Description */}
                    <p className="mt-3.5 flex-1 text-[14.5px] leading-[1.65] text-[#3B4256]">
                      {comp.summaryVi}
                    </p>

                    {/* Track Pills (Hosted) or Portal Source Chip (External) */}
                    {isHosted && comp.tracks ? (
                      <div className="mt-4 flex flex-wrap items-center gap-1.5">
                        <span className="mr-0.5 inline-flex items-center gap-1 text-[12px] font-medium text-[#52596E]">
                          <IconLayers className="h-3.5 w-3.5 text-[#3350C8]" />
                          <span>Track:</span>
                        </span>
                        {comp.tracks.map((t) => (
                          <span
                            key={t.id}
                            className="inline-flex items-center rounded-full border border-[#DCE4FF] bg-[#F3F6FF] px-2.5 py-0.5 text-[12.5px] font-medium text-[#2A44B5]"
                          >
                            {t.shortLabel}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <div className="mt-4 flex flex-wrap items-center gap-2 text-[12.5px] text-[#52596E]">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-0.5 font-medium text-[#475569]">
                          <IconGlobe className="h-3.5 w-3.5 text-[#52596E]" />
                          <span>
                            {comp.externalSourceLabel ?? "Cổng BTC riêng"}
                          </span>
                        </span>
                        <span>Lịch trình {comp.timeline}</span>
                      </div>
                    )}

                    {/* Trophy Prize Highlight Box & Participant Count */}
                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[#E7ECF6] bg-[#F8FAFD] px-3.5 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] border border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]">
                          <IconTrophy className="h-4 w-4" />
                        </div>
                        <div>
                          <span className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#52596E]">
                            Giải thưởng
                          </span>
                          <span className="font-display block text-[15px] font-semibold text-[#0B0F1C]">
                            {comp.prizePool}
                          </span>
                        </div>
                      </div>

                      <div className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E8F4] bg-white px-3 py-1 text-[13px] font-medium tabular-nums text-[#3B4256]">
                        <IconUsers className="h-3.5 w-3.5 text-[#3350C8]" />
                        <span>{comp.participantsCount} thí sinh</span>
                      </div>
                    </div>

                    {/* Action Footer */}
                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#ECEEF5] pt-4">
                      <span className="text-[12.5px] font-medium text-[#52596E]">
                        {isHosted
                          ? comp.status === "upcoming"
                            ? `Mở cổng ${comp.timeline}`
                            : comp.timeline
                          : "Nộp hồ sơ tại cổng BTC"}
                      </span>

                      <div className="flex flex-wrap items-center gap-2">
                        {isHosted ? (
                          comp.status === "upcoming" ? (
                            <button
                              type="button"
                              onClick={(e) =>
                                openModal(comp, "register", e.currentTarget)
                              }
                              className="btn-light-outline py-2 text-[13.5px]"
                            >
                              <IconCalendar className="h-4 w-4 text-[#52596E]" />
                              <span>Xem lịch mở cổng</span>
                            </button>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={(e) =>
                                  openModal(comp, "register", e.currentTarget)
                                }
                                className="btn-light-outline py-2 text-[13.5px]"
                              >
                                <IconShieldCheck className="h-4 w-4 text-[#3350C8]" />
                                <span>Đăng ký đội</span>
                              </button>
                              <button
                                type="button"
                                onClick={(e) =>
                                  openModal(comp, "submit", e.currentTarget)
                                }
                                className="btn-cobalt py-2 text-[13.5px]"
                              >
                                <IconUpload className="h-4 w-4" />
                                <span>Nộp bài Track</span>
                              </button>
                            </>
                          )
                        ) : (
                          <button
                            type="button"
                            onClick={(e) =>
                              openModal(comp, "register", e.currentTarget)
                            }
                            className="btn-light-outline py-2 text-[13.5px]"
                          >
                            <span>Xem thông tin</span>
                            <IconArrowUpRight className="h-4 w-4 text-[#52596E]" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Accessible WAI-ARIA Dialog Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#04071A]/65 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          <div
            ref={modalRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="comp-modal-title"
            className="max-h-[92vh] w-full max-w-[620px] overflow-y-auto rounded-[16px] border border-[#DCE1EE] bg-white text-[#0B0F1C] shadow-[0_24px_64px_-16px_rgba(4,7,26,0.38)]"
          >
            {/* Accent Top Band */}
            <div
              aria-hidden="true"
              className={
                selected.hostMode === "hosted"
                  ? "h-[3px] w-full bg-gradient-to-r from-[#7C3AED] via-[#4F46E5] to-[#3350C8]"
                  : "h-[3px] w-full bg-[#CBD5E1]"
              }
            />

            {/* Soft-Tinted Modal Header */}
            <div className="border-b border-[#EAEDF5] bg-gradient-to-b from-[#F8F9FE] to-white px-6 py-5 sm:px-7">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={
                        selected.hostMode === "hosted"
                          ? "inline-flex items-center gap-1.5 rounded-full border border-[#DDD6FE] bg-[#F5F3FF] px-2.5 py-0.5 text-[12px] font-semibold text-[#6D28D9]"
                          : "inline-flex items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-0.5 text-[12px] font-medium text-[#475569]"
                      }
                    >
                      {selected.hostMode === "hosted"
                        ? "hustly buddy · Tổ chức trực tiếp"
                        : "Cuộc thi nguồn ngoài"}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[12.5px] font-medium tabular-nums text-[#52596E]">
                      <IconCalendar className="h-3.5 w-3.5" />
                      <span>Hạn {selected.deadline}</span>
                    </span>
                  </div>

                  <h2
                    id="comp-modal-title"
                    className="mt-2.5 text-[22px] font-bold leading-[1.2] tracking-[-0.025em] text-[#0B0F1C] sm:text-[24px]"
                  >
                    {selected.title}
                  </h2>

                  <p className="mt-1 text-[13px] text-[#52596E]">
                    {selected.organizer} · {selected.location} ·{" "}
                    <strong className="font-semibold text-[#0B0F1C]">
                      {selected.prizePool}
                    </strong>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={closeModal}
                  aria-label="Đóng hộp thoại"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] border border-[#D8DDE9] bg-white text-[#52596E] transition-colors hover:border-[#0B0F1C] hover:bg-[#F8FAFC] hover:text-[#0B0F1C]"
                >
                  <IconX className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Modal Content */}
            <div className="px-6 py-5 sm:px-7 sm:py-6">
              {selected.hostMode === "external" ? (
                <div className="space-y-4">
                  <p className="text-[14.5px] leading-[1.65] text-[#3B4256]">
                    {selected.summaryVi}
                  </p>

                  <div className="grid grid-cols-2 gap-3 rounded-[10px] border border-[#E4E7F0] bg-[#F8FAFD] p-4 text-[13.5px]">
                    <div>
                      <span className="block text-[11.5px] font-semibold uppercase tracking-[0.05em] text-[#52596E]">
                        Giải thưởng
                      </span>
                      <span className="mt-0.5 block font-semibold text-[#0B0F1C]">
                        {selected.prizePool}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[11.5px] font-semibold uppercase tracking-[0.05em] text-[#52596E]">
                        Thời gian
                      </span>
                      <span className="mt-0.5 block font-semibold text-[#0B0F1C]">
                        {selected.timeline}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 rounded-[10px] border border-[#E4E7F0] bg-[#F8FAFC] p-4 text-[14px] text-[#52596E]">
                    <IconGlobe className="mt-0.5 h-4 w-4 shrink-0 text-[#3350C8]" />
                    <p>
                      Cuộc thi do{" "}
                      <strong className="font-semibold text-[#0B0F1C]">
                        {selected.organizer}
                      </strong>{" "}
                      tổ chức trên cổng riêng. Bạn có thể ghép đội trên
                      hustly.space trước rồi chuyển sang cổng BTC để nộp hồ sơ.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-3 pt-1">
                    <a
                      href={selected.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-cobalt"
                    >
                      <span>
                        Mở {selected.externalSourceLabel ?? "cổng BTC"}
                      </span>
                      <IconArrowUpRight className="h-4 w-4" />
                    </a>
                    <Link
                      href="/matching"
                      onClick={closeModal}
                      className="btn-light-outline"
                    >
                      <IconUsers className="h-4 w-4 text-[#3350C8]" />
                      <span>Ghép đội trước</span>
                    </Link>
                  </div>
                </div>
              ) : selected.status === "upcoming" ? (
                <div className="space-y-4">
                  <p className="text-[14.5px] leading-[1.65] text-[#3B4256]">
                    {selected.summaryVi}
                  </p>

                  <div
                    role="status"
                    className="flex items-start gap-3 rounded-[10px] border border-[#FDE68A] bg-[#FFFBEB] p-4 text-[14px] text-[#92400E]"
                  >
                    <IconCalendar className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" />
                    <div>
                      Cổng đăng ký đội và nộp bài theo Track cho{" "}
                      <strong>{selected.title}</strong> sẽ mở theo lịch{" "}
                      <strong>{selected.timeline}</strong>. Bạn có thể lập đội
                      trước tại trang Ghép đội.
                    </div>
                  </div>

                  {selected.tracks && selected.tracks.length > 0 && (
                    <div>
                      <span className="block text-[12.5px] font-semibold text-[#52596E]">
                        Các Track dự kiến mở nhận bài
                      </span>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {selected.tracks.map((tr) => (
                          <span
                            key={tr.id}
                            className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE4FF] bg-[#F3F6FF] px-3 py-1 text-[12.5px] font-medium text-[#2A44B5]"
                          >
                            <span>{tr.nameVi}</span>
                            <span className="text-[11.5px] text-[#52596E]">
                              · {tr.criteriaVi.length} tiêu chí
                            </span>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="pt-1">
                    <Link
                      href="/matching"
                      onClick={closeModal}
                      className="btn-cobalt"
                    >
                      <span>Lập đội trước tại Ghép đội</span>
                      <IconArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              ) : (
                <div>
                  {/* Segmented Tab Switcher */}
                  <div
                    role="tablist"
                    aria-label="Thao tác cuộc thi"
                    className="grid grid-cols-1 gap-1.5 rounded-[10px] border border-[#E4E7F0] bg-[#F4F6FB] p-1 sm:grid-cols-2"
                  >
                    <button
                      id="tab-register"
                      type="button"
                      role="tab"
                      aria-selected={modalTab === "register"}
                      aria-controls="panel-register"
                      onClick={() => setModalTab("register")}
                      className={
                        modalTab === "register"
                          ? "inline-flex items-center justify-center gap-2 rounded-[8px] bg-white px-3 py-2 text-[13.5px] font-semibold text-[#3350C8] shadow-[0_1px_3px_rgba(11,15,28,0.08)] ring-1 ring-[#DCE2F2]"
                          : "inline-flex items-center justify-center gap-2 rounded-[8px] px-3 py-2 text-[13.5px] font-medium text-[#52596E] transition-colors hover:text-[#0B0F1C]"
                      }
                    >
                      <IconShieldCheck className="h-4 w-4 shrink-0" />
                      <span>Đăng ký đội (Kiểm tra IP)</span>
                    </button>
                    <button
                      id="tab-submit"
                      type="button"
                      role="tab"
                      aria-selected={modalTab === "submit"}
                      aria-controls="panel-submit"
                      onClick={() => setModalTab("submit")}
                      className={
                        modalTab === "submit"
                          ? "inline-flex items-center justify-center gap-2 rounded-[8px] bg-white px-3 py-2 text-[13.5px] font-semibold text-[#3350C8] shadow-[0_1px_3px_rgba(11,15,28,0.08)] ring-1 ring-[#DCE2F2]"
                          : "inline-flex items-center justify-center gap-2 rounded-[8px] px-3 py-2 text-[13.5px] font-medium text-[#52596E] transition-colors hover:text-[#0B0F1C]"
                      }
                    >
                      <IconUpload className="h-4 w-4 shrink-0" />
                      <span>Nộp bài theo Track</span>
                    </button>
                  </div>

                  {modalTab === "register" && (
                    <div
                      id="panel-register"
                      role="tabpanel"
                      aria-labelledby="tab-register"
                    >
                      <form
                        onSubmit={handleRegister}
                        className="mt-4 space-y-4"
                      >
                        <p className="text-[13.5px] leading-[1.6] text-[#52596E]">
                          Máy chủ kiểm tra tự động theo địa chỉ IP thật, cookie
                          thiết bị ký số HttpOnly và email chuẩn hóa — không yêu
                          cầu CCCD hay giấy tờ cá nhân.
                        </p>

                        <div className="grid gap-3 sm:grid-cols-2">
                          <div>
                            <label
                              htmlFor="reg-name"
                              className="block text-[13px] font-medium text-[#3B4256]"
                            >
                              Họ tên
                            </label>
                            <input
                              id="reg-name"
                              type="text"
                              value={regName}
                              onChange={(e) => {
                                setRegName(e.target.value);
                                if (scenarioId) setScenarioId("");
                              }}
                              placeholder="VD: Nguyễn Minh An"
                              required
                              className="field-input mt-1"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor="reg-team"
                              className="block text-[13px] font-medium text-[#3B4256]"
                            >
                              Tên đội
                            </label>
                            <input
                              id="reg-team"
                              type="text"
                              value={regTeam}
                              onChange={(e) => {
                                setRegTeam(e.target.value);
                                if (scenarioId) setScenarioId("");
                              }}
                              placeholder="VD: OrbitZero"
                              required
                              className="field-input mt-1"
                            />
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor="reg-email"
                            className="block text-[13px] font-medium text-[#3B4256]"
                          >
                            Email đăng ký
                          </label>
                          <input
                            id="reg-email"
                            type="email"
                            value={regEmail}
                            onChange={(e) => {
                              setRegEmail(e.target.value);
                              if (scenarioId) setScenarioId("");
                            }}
                            placeholder="VD: minhan@gmail.com"
                            required
                            className="field-input mt-1"
                          />
                        </div>

                        {/* Server Telemetry Status (Real IP by default vs Opt-in Preset) */}
                        {activeScenario ? (
                          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[9px] border border-[#C7D2FE] bg-[#F2F5FF] px-3.5 py-2.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="inline-flex items-center gap-1.5 rounded-[5px] bg-[#3350C8] px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.05em] text-white">
                                <IconServer className="h-3.5 w-3.5" />
                                <span>Kịch bản thử nghiệm</span>
                              </span>
                              <span className="font-mono text-[12px] text-[#1E359B]">
                                {activeScenario.ipPreview}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={resetToRealIp}
                              className="shrink-0 rounded-[6px] border border-[#BCC7EB] bg-white px-2.5 py-1 text-[12px] font-semibold text-[#3350C8] transition-colors hover:border-[#3350C8] hover:bg-[#EEF2FF]"
                            >
                              Quay về IP thật
                            </button>
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center gap-2 rounded-[9px] border border-[#DCE2F0] bg-[#F8FAFD] px-3.5 py-2.5">
                            <span className="inline-flex items-center gap-1.5 rounded-[5px] bg-[#ECFDF5] px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.05em] text-[#047857]">
                              <IconServer className="h-3.5 w-3.5" />
                              <span>IP &amp; thiết bị thật</span>
                            </span>
                            <span className="text-[12.5px] text-[#3B4256]">
                              Kiểm tra trực tiếp theo IP kết nối hiện tại &amp;
                              cookie ký số.
                            </span>
                          </div>
                        )}

                        {/* Collapsible Optional Localhost IP Test Presets */}
                        <div className="rounded-[10px] border border-[#E4E7F0] bg-[#FAFBFD]">
                          <button
                            type="button"
                            aria-expanded={showDemoPresets}
                            aria-controls="ip-demo-presets"
                            onClick={() => setShowDemoPresets((prev) => !prev)}
                            className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-[12.5px] font-medium text-[#3B4256] transition-colors hover:text-[#0B0F1C]"
                          >
                            <span className="inline-flex flex-wrap items-center gap-2">
                              <span>
                                Kiểm thử kịch bản IP (chỉ hoạt động trên
                                localhost)
                              </span>
                              {activeScenario && (
                                <span className="rounded-full bg-[#EEF2FF] px-2 py-0.5 text-[11px] font-semibold text-[#3350C8]">
                                  Đang chọn: {activeScenario.label}
                                </span>
                              )}
                            </span>
                            <IconChevronDown
                              className={
                                showDemoPresets
                                  ? "h-4 w-4 shrink-0 rotate-180 text-[#52596E] transition-transform"
                                  : "h-4 w-4 shrink-0 text-[#52596E] transition-transform"
                              }
                            />
                          </button>

                          {showDemoPresets && (
                            <div
                              id="ip-demo-presets"
                              className="border-t border-[#E4E7F0] p-3"
                            >
                              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                                <span className="text-[12px] text-[#52596E]">
                                  Tự động chuyển về IP thật nếu bạn tự sửa ô
                                  nhập.
                                </span>
                                <button
                                  type="button"
                                  onClick={resetToRealIp}
                                  disabled={!scenarioId}
                                  className="rounded-[6px] border border-[#D2D7E4] bg-white px-2.5 py-1 text-[12px] font-semibold text-[#0B0F1C] transition-colors hover:border-[#3350C8] hover:text-[#3350C8] disabled:cursor-not-allowed disabled:opacity-50"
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
                                          ? "flex h-full flex-col justify-between rounded-[10px] border border-[#3350C8] bg-[#F2F5FF] p-3 text-left ring-1 ring-[#3350C8] transition-all"
                                          : "flex h-full flex-col justify-between rounded-[10px] border border-[#E2E6F0] bg-white p-3 text-left transition-colors hover:border-[#B4C0E8] hover:bg-[#FAFBFD]"
                                      }
                                    >
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#0B0F1C]">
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
                                      <p className="mt-1.5 pl-4 text-[12px] text-[#52596E]">
                                        {p.shortMeta}
                                      </p>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </div>

                        <button
                          type="submit"
                          disabled={regPending}
                          className="btn-cobalt w-full py-2.5 disabled:opacity-60"
                        >
                          <IconShieldCheck className="h-4 w-4" />
                          <span>
                            {regPending
                              ? "Đang kiểm tra trên máy chủ..."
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
                                ? "rounded-[10px] border border-[#FECACA] bg-[#FEF2F2] p-4 text-[14px] text-[#991B1B]"
                                : ipResult.decision === "SHARED_WIFI_REVIEW"
                                  ? "rounded-[10px] border border-[#FDE68A] bg-[#FFFBEB] p-4 text-[14px] text-[#92400E]"
                                  : "rounded-[10px] border border-[#A7F3D0] bg-[#ECFDF5] p-4 text-[14px] text-[#065F46]"
                            }
                          >
                            <div className="flex items-start gap-2.5">
                              {ipResult.decision === "BLOCKED" ||
                              ipResult.decision === "INVALID_INPUT" ? (
                                <IconShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                              ) : ipResult.decision === "SHARED_WIFI_REVIEW" ? (
                                <IconAlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                              ) : (
                                <IconCheckCircle className="mt-0.5 h-4 w-4 shrink-0" />
                              )}
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2 font-semibold">
                                  <span>{ipResult.headlineVi}</span>
                                  {ipResult.attemptsCount &&
                                    ipResult.attemptsCount > 1 && (
                                      <span className="rounded-full border border-[#FECACA] bg-white px-2 py-0.5 text-[11.5px] font-semibold tabular-nums text-[#BE123C]">
                                        ×{ipResult.attemptsCount} lần thử
                                      </span>
                                    )}
                                </div>
                                <p className="mt-1 text-[13px] leading-[1.55]">
                                  {ipResult.detailVi}
                                </p>
                                {ipResult.effectiveIp && (
                                  <div className="mt-2 font-mono text-[11.5px] opacity-85">
                                    {ipResult.effectiveIp}
                                    {ipResult.effectiveNetwork
                                      ? ` · ${ipResult.effectiveNetwork}`
                                      : ""}
                                    {ipResult.effectiveDeviceLabel
                                      ? ` · ${ipResult.effectiveDeviceLabel}`
                                      : ""}
                                  </div>
                                )}
                                <div className="mt-2.5 flex flex-wrap items-center gap-3">
                                  {(ipResult.decision === "ALLOWED" ||
                                    ipResult.decision ===
                                      "SHARED_WIFI_REVIEW") && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setModalTab("submit");
                                        setSubError(null);
                                        setSubNeedsRegister(false);
                                      }}
                                      className="inline-flex items-center gap-1 rounded-[6px] border border-[#0B0F1C]/20 bg-white/80 px-2.5 py-1 text-[12.5px] font-semibold text-[#0B0F1C] transition-colors hover:bg-white"
                                    >
                                      <span>Nộp bài theo Track ngay</span>
                                      <IconArrowRight className="h-3.5 w-3.5" />
                                    </button>
                                  )}
                                  {ipResult.alertId && (
                                    <Link
                                      href="/organizer"
                                      onClick={closeModal}
                                      className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#3350C8] underline"
                                    >
                                      <span>
                                        Mở bảng Kiểm soát IP của BTC (
                                        {ipResult.alertId})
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
                    </div>
                  )}

                  {modalTab === "submit" && (
                    <div
                      id="panel-submit"
                      role="tabpanel"
                      aria-labelledby="tab-submit"
                    >
                      <form
                        onSubmit={handleTrackSubmit}
                        className="mt-4 space-y-4"
                      >
                        <fieldset>
                          <legend className="block text-[13px] font-medium text-[#3B4256]">
                            Chọn Track chấm bài
                          </legend>
                          <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                            {modalTracks.map((tr) => {
                              const isSelected = subTrack === tr.id;
                              return (
                                <button
                                  key={tr.id}
                                  type="button"
                                  aria-pressed={isSelected}
                                  onClick={() => setSubTrack(tr.id)}
                                  className={
                                    isSelected
                                      ? "flex h-full flex-col justify-between rounded-[10px] border border-[#3350C8] bg-[#F2F5FF] p-3 text-left ring-1 ring-[#3350C8] transition-all"
                                      : "flex h-full flex-col justify-between rounded-[10px] border border-[#E2E6F0] bg-white p-3 text-left transition-colors hover:border-[#B4C0E8] hover:bg-[#FAFBFD]"
                                  }
                                >
                                  <div className="flex w-full items-start justify-between gap-2">
                                    <span
                                      className={
                                        isSelected
                                          ? "text-[13.5px] font-semibold leading-snug text-[#1E359B]"
                                          : "text-[13.5px] font-medium leading-snug text-[#0B0F1C]"
                                      }
                                    >
                                      {tr.nameVi}
                                    </span>
                                    <span
                                      className={
                                        isSelected
                                          ? "shrink-0 rounded-full bg-[#3350C8] px-2 py-0.5 text-[11px] font-semibold text-white"
                                          : "shrink-0 rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[11px] font-medium text-[#52596E]"
                                      }
                                    >
                                      {tr.criteriaVi.length} tiêu chí
                                    </span>
                                  </div>
                                  <p
                                    className={
                                      isSelected
                                        ? "mt-1.5 line-clamp-2 text-[12px] leading-[1.45] text-[#2B3A75]"
                                        : "mt-1.5 line-clamp-2 text-[12px] leading-[1.45] text-[#52596E]"
                                    }
                                  >
                                    {tr.descriptionVi}
                                  </p>
                                </button>
                              );
                            })}
                          </div>
                        </fieldset>

                        <div className="grid gap-3 sm:grid-cols-2">
                          <div>
                            <label
                              htmlFor="sub-team"
                              className="block text-[13px] font-medium text-[#3B4256]"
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
                              required
                              className="field-input mt-1"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor="sub-uni"
                              className="block text-[13px] font-medium text-[#3B4256]"
                            >
                              Trường của đội
                            </label>
                            <select
                              id="sub-uni"
                              value={subUni}
                              onChange={(e) => setSubUni(e.target.value)}
                              className="field-input mt-1"
                            >
                              {UNIVERSITIES_LIST.map((u) => (
                                <option key={u} value={u}>
                                  {u}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor="sub-title"
                            className="block text-[13px] font-medium text-[#3B4256]"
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
                            className="field-input mt-1"
                          />
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2">
                          <div>
                            <label
                              htmlFor="sub-deck"
                              className="block text-[13px] font-medium text-[#3B4256]"
                            >
                              Link Pitch Deck (≤ 10 slide)
                            </label>
                            <input
                              id="sub-deck"
                              type="url"
                              value={subDeck}
                              onChange={(e) => setSubDeck(e.target.value)}
                              required
                              className="field-input mt-1 text-[13px]"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor="sub-demo"
                              className="block text-[13px] font-medium text-[#3B4256]"
                            >
                              Link Demo / Repo
                            </label>
                            <input
                              id="sub-demo"
                              type="url"
                              value={subDemo}
                              onChange={(e) => setSubDemo(e.target.value)}
                              required
                              className="field-input mt-1 text-[13px]"
                            />
                          </div>
                        </div>

                        {subError && (
                          <div
                            role="alert"
                            className="flex items-start gap-2.5 rounded-[10px] border border-[#FECACA] bg-[#FEF2F2] p-3.5 text-[13.5px] text-[#991B1B]"
                          >
                            <IconAlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                            <div className="min-w-0 flex-1">
                              <p className="font-medium leading-[1.55]">
                                {subError}
                              </p>
                              {subNeedsRegister && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setModalTab("register");
                                    setRegTeam(subTeam.trim());
                                    setScenarioId("");
                                    setIpResult(null);
                                    setSubError(null);
                                    setSubNeedsRegister(false);
                                  }}
                                  className="mt-2.5 inline-flex items-center gap-1.5 rounded-[7px] border border-[#FCA5A5] bg-white px-3 py-1.5 text-[12.5px] font-semibold text-[#991B1B] transition-colors hover:border-[#3350C8] hover:text-[#3350C8]"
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
                          className="btn-cobalt w-full py-2.5 disabled:opacity-60"
                        >
                          <IconUpload className="h-4 w-4" />
                          <span>
                            {subPending
                              ? "Đang phân công giám khảo..."
                              : `Nộp bài vào Track ${TRACK_MAP[subTrack].shortLabel}`}
                          </span>
                        </button>

                        {/* Visual Receipt Card with Assigned Judge Badges */}
                        {subReceipt && (
                          <div
                            role="status"
                            className="overflow-hidden rounded-[12px] border border-[#A7F3D0] bg-white shadow-[0_10px_26px_-14px_rgba(5,150,105,0.28)]"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D1FAE5] bg-[#ECFDF5] px-4 py-3">
                              <div className="flex items-center gap-2 text-[14px] font-semibold text-[#065F46]">
                                <IconCheckCircle className="h-4 w-4 shrink-0 text-[#059669]" />
                                <span>
                                  Đã nhận bài {subReceipt.submission.id}
                                </span>
                              </div>
                              <span className="rounded-full border border-[#DCE4FF] bg-white px-2.5 py-0.5 text-[12px] font-semibold text-[#2A44B5]">
                                Track{" "}
                                {
                                  TRACK_MAP[subReceipt.submission.trackId]
                                    .shortLabel
                                }
                              </span>
                            </div>

                            <div className="space-y-3 p-4">
                              <div className="text-[13.5px] text-[#3B4256]">
                                <strong className="font-semibold text-[#0B0F1C]">
                                  {subReceipt.submission.projectTitle}
                                </strong>{" "}
                                · Đội {subReceipt.submission.teamName}
                              </div>

                              <div>
                                <span className="block text-[11.5px] font-semibold uppercase tracking-[0.05em] text-[#52596E]">
                                  Giám khảo được phân công tự động
                                </span>
                                {subReceipt.assignedJudges.length > 0 ? (
                                  <div className="mt-2 flex flex-wrap gap-2">
                                    {subReceipt.assignedJudges.map((judge) => (
                                      <div
                                        key={judge.id}
                                        className="inline-flex items-center gap-2 rounded-full border border-[#E2E8F4] bg-[#F8FAFD] py-1 pl-1.5 pr-3"
                                      >
                                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#3350C8] text-[10.5px] font-semibold text-white">
                                          {getInitials(judge.name)}
                                        </span>
                                        <div className="leading-tight">
                                          <span className="block text-[12.5px] font-semibold text-[#0B0F1C]">
                                            {judge.name}
                                          </span>
                                          <span className="block text-[11px] text-[#52596E]">
                                            {judge.organization}
                                          </span>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                ) : (
                                  <p className="mt-1 text-[13px] font-medium text-[#52596E]">
                                    Chưa có giám khảo trống
                                  </p>
                                )}
                              </div>

                              {subReceipt.submission.coiAvoidedNames.length >
                                0 && (
                                <div className="flex items-start gap-2 rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-[12.5px] text-[#3B4256]">
                                  <IconShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#059669]" />
                                  <span>
                                    Đã né COI:{" "}
                                    <strong className="font-semibold text-[#0B0F1C]">
                                      {subReceipt.submission.coiAvoidedNames.join(
                                        ", "
                                      )}
                                    </strong>
                                  </span>
                                </div>
                              )}

                              <div className="border-t border-[#ECEEF5] pt-2.5">
                                <Link
                                  href="/organizer"
                                  onClick={closeModal}
                                  className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#3350C8] underline"
                                >
                                  <span>Xem bảng chia bài của BTC</span>
                                  <IconArrowRight className="h-3.5 w-3.5" />
                                </Link>
                              </div>
                            </div>
                          </div>
                        )}
                      </form>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
