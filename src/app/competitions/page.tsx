"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { CompetitionPoster } from "@/components/CompetitionPoster";
import {
  DEMO_CATALOG_ENABLED,
  DEMO_COMPETITIONS,
  HACK_TRACKS,
  INITIAL_COMPETITIONS,
} from "@/lib/mock-data";
import {
  Competition,
  CompetitionHostMode,
  CompetitionStatus,
  CompetitionSuggestion,
  CompetitionType,
  TrackId,
} from "@/lib/types";

type FacetGroupKey = "host" | "status" | "type" | "track";

interface CompetitionPopularityMeta {
  viewsLabel: string;
  teamingCount: number;
}

const COMPETITION_POPULARITY_META: Record<string, CompetitionPopularityMeta> = {
  "hack-at-hustly-2026": {
    viewsLabel: "5.4K lượt xem",
    teamingCount: 6,
  },
  "hustly-ai-sprint-02": {
    viewsLabel: "3.1K lượt xem",
    teamingCount: 4,
  },
  "vn-greentech-buildathon": {
    viewsLabel: "2.3K lượt xem",
    teamingCount: 2,
  },
  "mit-50k-vietnam": {
    viewsLabel: "6.8K lượt xem",
    teamingCount: 5,
  },
  "diamond-challenge-2026": {
    viewsLabel: "4.2K lượt xem",
    teamingCount: 3,
  },
  "neu-business-case": {
    viewsLabel: "3.9K lượt xem",
    teamingCount: 3,
  },
  "go-finance-2026": {
    viewsLabel: "4.6K lượt xem",
    teamingCount: 0,
  },
  "ptdttc-2026": {
    viewsLabel: "3.4K lượt xem",
    teamingCount: 0,
  },
  "csc-2026": {
    viewsLabel: "2.9K lượt xem",
    teamingCount: 0,
  },
};

const TYPE_LABELS: Record<CompetitionType, string> = {
  hackathon: "Hackathon",
  case: "Thi giải tình huống",
  pitch: "Pitch / Khởi nghiệp",
  research: "Nghiên cứu / Bài viết",
};

interface SuggestionResponse {
  suggestion?: CompetitionSuggestion;
  error?: string;
}

interface TeamsSummaryResponse {
  chatCounts?: Record<string, number>;
  recruitingTeamCounts?: Record<string, number>;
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

function IconFlame({ className = "h-4 w-4" }: IconProps) {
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
      <path d="M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4" />
    </svg>
  );
}

function IconClock({ className = "h-4 w-4" }: IconProps) {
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
      <path d="M12 7v5l3 2" />
    </svg>
  );
}

function IconFilter({ className = "h-4 w-4" }: IconProps) {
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
      <path d="M3 6h18" />
      <path d="M7 12h10" />
      <path d="M10 18h4" />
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

function getDaysUntilDeadline(deadlineStr: string): number {
  const isoParts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(deadlineStr);
  const slashParts = deadlineStr
    .split("/")
    .map((p) => Number.parseInt(p, 10));
  const year = isoParts ? Number(isoParts[1]) : slashParts[2];
  const month = isoParts ? Number(isoParts[2]) : slashParts[1];
  const day = isoParts ? Number(isoParts[3]) : slashParts[0];
  if (![day, month, year].every(Number.isFinite)) return 0;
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

function formatCountdownLabel(
  daysLeft: number,
  variant: "long" | "short"
): string {
  if (daysLeft === 0) return "Đóng hôm nay";
  if (daysLeft < 0) return "Đã quá hạn";
  return variant === "long"
    ? `Còn ${daysLeft} ngày để ứng tuyển`
    : `Còn ${daysLeft} ngày`;
}

function toggleArrayItem<T>(list: T[], value: T): T[] {
  return list.includes(value)
    ? list.filter((item) => item !== value)
    : [...list, value];
}

function renderStatusBadge(status: CompetitionStatus) {
  if (status === "ongoing") {
    return (
      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200">
        <span
          aria-hidden="true"
          className="h-1.5 w-1.5 rounded-full bg-emerald-400"
        />
        <span>Đang diễn ra</span>
      </span>
    );
  }
  if (status === "open") {
    return (
      <span className="shrink-0 rounded-full bg-[#16A34A] px-2.5 py-0.5 text-[11px] font-semibold text-white">
        Đang mở đăng ký
      </span>
    );
  }
  if (status === "upcoming") {
    return (
      <span className="shrink-0 rounded-full bg-[#D97706] px-2.5 py-0.5 text-[11px] font-semibold text-white">
        Sắp mở
      </span>
    );
  }
  return (
    <span className="shrink-0 rounded-full border border-[#3C4357] bg-[#2B303E] px-2.5 py-0.5 text-[11px] font-semibold text-[#C6CCE0]">
      Đã kết thúc
    </span>
  );
}

export default function CompetitionsPage() {
  const [competitions, setCompetitions] =
    useState<Competition[]>(
      DEMO_CATALOG_ENABLED
        ? [...INITIAL_COMPETITIONS, ...DEMO_COMPETITIONS]
        : []
    );
  const [catalogUnavailable, setCatalogUnavailable] = useState(false);
  // Live per-competition community counts from GET /api/teams
  const [chatCounts, setChatCounts] = useState<Record<string, number>>({});
  const [recruitingTeamCounts, setRecruitingTeamCounts] = useState<
    Record<string, number>
  >({});

  // Search & Multi-Facet Sidebar Filters
  const [query, setQuery] = useState("");
  const [hostFilters, setHostFilters] = useState<CompetitionHostMode[]>([]);
  const [statusFilters, setStatusFilters] = useState<CompetitionStatus[]>([]);
  const [typeFilters, setTypeFilters] = useState<CompetitionType[]>([]);
  const [trackFilters, setTrackFilters] = useState<TrackId[]>([]);
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const [openGroups, setOpenGroups] = useState<Record<FacetGroupKey, boolean>>({
    host: true,
    status: true,
    type: true,
    track: true,
  });

  // Right sidebar trending expansion
  const [showAllTrending, setShowAllTrending] = useState(false);

  // Suggestion bar state (wired to POST /api/suggestions)
  const [suggestInput, setSuggestInput] = useState("");
  const [suggestPending, setSuggestPending] = useState(false);
  const [suggestError, setSuggestError] = useState<string | null>(null);
  const [suggestNotice, setSuggestNotice] = useState<string | null>(null);

  const searchInputRef = useRef<HTMLInputElement | null>(null);

  // Fetch live per-competition chat & recruiting team counts on mount
  useEffect(() => {
    let active = true;
    fetch("/api/public/competitions", { cache: "no-store" })
      .then((res) => {
        if (!res.ok) {
          throw new Error("Published competition catalog is unavailable.");
        }
        return res.json() as Promise<{ competitions: Competition[] }>;
      })
      .then((data) => {
        if (!active || !data?.competitions) return;
        const slugs = new Set(data.competitions.map((competition) => competition.slug));
        setCompetitions([
          ...data.competitions,
          ...INITIAL_COMPETITIONS.filter((competition) => !slugs.has(competition.slug)),
          ...(DEMO_CATALOG_ENABLED
            ? DEMO_COMPETITIONS.filter((competition) => !slugs.has(competition.slug))
            : []),
        ]);
        setCatalogUnavailable(false);
      })
      .catch(() => {
        if (!active) return;
        if (DEMO_CATALOG_ENABLED) {
          setCompetitions([...INITIAL_COMPETITIONS, ...DEMO_COMPETITIONS]);
          setCatalogUnavailable(false);
          return;
        }
        if (process.env.NODE_ENV === "production") {
          setCompetitions([]);
          setCatalogUnavailable(true);
        }
      });

    fetch("/api/teams")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: TeamsSummaryResponse | null) => {
        if (!active || !data) return;
        if (data.chatCounts) setChatCounts(data.chatCounts);
        if (data.recruitingTeamCounts) {
          setRecruitingTeamCounts(data.recruitingTeamCounts);
        }
      })
      .catch(() => {
        // Non-blocking fallback when offline
      });
    return () => {
      active = false;
    };
  }, []);

  // Precompute dynamic days-left map per competition from local or ISO dates.
  const daysLeftByCompId = useMemo(() => {
    const map: Record<string, number> = {};
    for (const c of competitions) {
      map[c.id] = getDaysUntilDeadline(c.deadline);
    }
    return map;
  }, [competitions]);

  // Facet counts across the public catalog.
  const facetCounts = useMemo(() => {
    const host: Record<CompetitionHostMode, number> = {
      hosted: 0,
      external: 0,
    };
    const status: Record<CompetitionStatus, number> = {
      open: 0,
      ongoing: 0,
      upcoming: 0,
      ended: 0,
    };
    const type: Record<CompetitionType, number> = {
      hackathon: 0,
      case: 0,
      pitch: 0,
      research: 0,
    };
    const track: Record<TrackId, number> = {
      "ai-tech": 0,
      edtech: 0,
      fintech: 0,
      "social-impact": 0,
    };

    for (const c of competitions) {
      host[c.hostMode] += 1;
      status[c.status] += 1;
      type[c.type] += 1;
      if (c.tracks) {
        for (const tr of c.tracks) {
          track[tr.id] += 1;
        }
      }
    }
    return { host, status, type, track };
  }, [competitions]);

  // Filter competitions using all active facets + search query
  const filtered = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return competitions.filter((c) => {
      if (hostFilters.length > 0 && !hostFilters.includes(c.hostMode)) {
        return false;
      }
      if (statusFilters.length > 0 && !statusFilters.includes(c.status)) {
        return false;
      }
      if (typeFilters.length > 0 && !typeFilters.includes(c.type)) {
        return false;
      }
      if (trackFilters.length > 0) {
        const compTrackIds = c.tracks?.map((t) => t.id) ?? [];
        if (!trackFilters.some((tf) => compTrackIds.includes(tf))) {
          return false;
        }
      }
      if (!normalizedQuery) return true;
      return (
        c.title.toLowerCase().includes(normalizedQuery) ||
        c.organizer.toLowerCase().includes(normalizedQuery) ||
        c.summaryVi.toLowerCase().includes(normalizedQuery) ||
        c.location.toLowerCase().includes(normalizedQuery) ||
        TYPE_LABELS[c.type].toLowerCase().includes(normalizedQuery) ||
        (c.tracks?.some((t) =>
          `${t.nameVi} ${t.shortLabel}`.toLowerCase().includes(normalizedQuery)
        ) ??
          false)
      );
    });
  }, [competitions, query, hostFilters, statusFilters, typeFilters, trackFilters]);

  // Prioritize active competitions first in Đang thịnh hành
  const allTrendingCompetitions = useMemo(() => {
    return [...competitions].sort((a, b) => {
      const aEnded = a.status === "ended" ? 1 : 0;
      const bEnded = b.status === "ended" ? 1 : 0;
      if (aEnded !== bEnded) return aEnded - bEnded;
      return b.participantsCount - a.participantsCount;
    });
  }, [competitions]);

  const visibleTrendingCompetitions = useMemo(
    () =>
      showAllTrending
        ? allTrendingCompetitions
        : allTrendingCompetitions.slice(0, 4),
    [allTrendingCompetitions, showAllTrending]
  );

  // Hạn nộp sắp tới: strictly active non-ended competitions sorted by dynamic daysLeft ascending
  const upcomingDeadlineCompetitions = useMemo(() => {
    return competitions.filter((c) => c.status !== "ended")
      .sort((a, b) => {
        const daysA = daysLeftByCompId[a.id] ?? 9999;
        const daysB = daysLeftByCompId[b.id] ?? 9999;
        return daysA - daysB;
      })
      .slice(0, 4);
  }, [competitions, daysLeftByCompId]);

  const activeFacetCount =
    hostFilters.length +
    statusFilters.length +
    typeFilters.length +
    trackFilters.length;
  const hasAnyFilter = activeFacetCount > 0 || query.trim().length > 0;

  const clearAllFilters = () => {
    setQuery("");
    setHostFilters([]);
    setStatusFilters([]);
    setTypeFilters([]);
    setTrackFilters([]);
  };

  const toggleGroup = (key: FacetGroupKey) => {
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSuggestSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = suggestInput.trim();
    if (!cleaned) {
      setSuggestError("Vui lòng dán link hoặc nhập tên cuộc thi bạn muốn đề xuất.");
      setSuggestNotice(null);
      return;
    }

    setSuggestPending(true);
    setSuggestError(null);
    setSuggestNotice(null);
    try {
      const res = await fetch("/api/suggestions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input: cleaned }),
      });
      const data = (await res.json()) as SuggestionResponse;
      if (!res.ok || !data.suggestion) {
        setSuggestError(
          data.error ?? "Không thể gửi đề xuất lúc này. Vui lòng thử lại."
        );
        return;
      }
      setSuggestNotice(
        `Đã ghi nhận đề xuất (${data.suggestion.id}): “${data.suggestion.input}” — đội ngũ hustly sẽ kiểm duyệt và bổ sung trong 24h.`
      );
      setSuggestInput("");
    } catch {
      setSuggestError("Lỗi kết nối máy chủ khi gửi đề xuất cuộc thi.");
    } finally {
      setSuggestPending(false);
    }
  };

  return (
    <div
      className="dark-surface min-h-screen bg-[#14161A] text-white"
      style={{
        backgroundImage:
          "radial-gradient(ellipse 80% 340px at 50% 0%, rgba(28, 63, 148, 0.36), rgba(45, 29, 98, 0.16) 45%, transparent 75%)",
        backgroundRepeat: "no-repeat",
      }}
    >
      <div className="mx-auto max-w-[1320px] px-4 py-6 sm:px-6">
        <h1 className="sr-only">Khám phá cuộc thi trên hustly.space</h1>
        {competitions.some((competition) => competition.isDemo) && (
          <div
            className="mb-4 flex items-start gap-3 rounded-xl border border-amber-400/30 bg-amber-400/[0.08] px-4 py-3 text-[12px] leading-relaxed text-amber-100"
            role="note"
          >
            <span className="shrink-0 rounded-full bg-amber-300 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#211A0B]">
              Demo
            </span>
            <p>
              Các cuộc thi có nhãn <strong>Mô phỏng</strong> là dữ liệu giả lập
              để trình diễn sản phẩm, không phải sự kiện thật và không nhận đăng
              ký chính thức.
            </p>
          </div>
        )}

        {/* Full-Width Top Search Row */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
          }}
          className="mb-4 flex items-center gap-2.5 sm:mb-6 sm:gap-3"
        >
          <div className="relative min-w-0 flex-1">
            <label htmlFor="comp-search" className="sr-only">
              Tìm theo tên cuộc thi hoặc từ khoá
            </label>
            <input
              ref={searchInputRef}
              id="comp-search"
              type="search"
              aria-label="Tìm theo tên cuộc thi hoặc từ khoá"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm theo tên cuộc thi hoặc từ khoá"
              className="w-full rounded-xl border border-[#2D3240] bg-[#181B22] py-3 pl-4 pr-10 text-[14.5px] text-white placeholder-[#8B93A7] transition-colors focus:border-[#6C86FF] focus:outline-none focus:ring-2 focus:ring-[#6C86FF]/30 [&::-webkit-search-cancel-button]:appearance-none sm:text-[15px]"
            />
            {query.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  searchInputRef.current?.focus();
                }}
                aria-label="Xóa từ khóa tìm kiếm"
                className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-[#9BA3B8] transition-colors hover:bg-white/10 hover:text-white"
              >
                <IconX className="h-4 w-4" />
              </button>
            )}
          </div>
          <button
            type="submit"
            onClick={() => searchInputRef.current?.focus()}
            className="shrink-0 rounded-xl bg-white px-4 py-3 text-[14px] font-semibold text-[#0B0F1C] transition-colors hover:bg-[#EEF1FF] sm:px-6 sm:text-[15px]"
          >
            Tìm kiếm
          </button>
        </form>

        {/* Mobile Collapsible Filter Toggle (< lg) */}
        <div className="mb-4 lg:hidden">
          <button
            type="button"
            aria-expanded={showMobileFilters}
            aria-controls="competitions-filter-panel"
            onClick={() => setShowMobileFilters((prev) => !prev)}
            className="flex w-full items-center justify-between gap-3 rounded-2xl border border-[#2A2E3A] bg-[#1B1E26] px-4 py-3 text-left transition-colors hover:border-[#47516B]"
          >
            <span className="inline-flex items-center gap-2 text-[14.5px] font-semibold text-white">
              <IconFilter className="h-4 w-4 text-[#93B4FF]" />
              <span>Bộ lọc cuộc thi</span>
              {activeFacetCount > 0 && (
                <span className="rounded-full bg-white px-2 py-0.5 text-xs font-bold tabular-nums text-[#0B0F1C]">
                  {activeFacetCount}
                </span>
              )}
            </span>
            <span className="inline-flex items-center gap-2 text-[12.5px] text-[#9BA3B8]">
              <span>
                {filtered.length}/{competitions.length} kết quả
              </span>
              <IconChevronDown
                className={
                  showMobileFilters
                    ? "h-4 w-4 rotate-180 text-white transition-transform"
                    : "h-4 w-4 text-[#9BA3B8] transition-transform"
                }
              />
            </span>
          </button>
        </div>

        {/* 3-Column Main Grid */}
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[248px_minmax(0,1fr)_300px]">
          {/* LEFT SIDEBAR: Bộ lọc (collapsed by default on < lg mobile) */}
          <aside
            id="competitions-filter-panel"
            aria-label="Bộ lọc cuộc thi"
            className={
              showMobileFilters
                ? "block rounded-2xl border border-[#2A2E3A] bg-[#1B1E26] p-4"
                : "hidden rounded-2xl border border-[#2A2E3A] bg-[#1B1E26] p-4 lg:block"
            }
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="text-[16px] font-semibold text-white">Bộ lọc</h2>
                {activeFacetCount > 0 && (
                  <span className="rounded-full bg-white px-2 py-0.5 text-xs font-bold tabular-nums text-[#0B0F1C]">
                    {activeFacetCount}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={clearAllFilters}
                disabled={!hasAnyFilter}
                className="inline-flex items-center gap-1 rounded-full border border-[#323746] bg-[#14161A] px-3 py-1 text-xs font-medium text-[#C6CCE0] transition-colors hover:border-[#6C86FF] hover:text-white disabled:cursor-not-allowed disabled:opacity-45"
              >
                <IconX className="h-3 w-3" />
                <span>Xoá tất cả</span>
              </button>
            </div>

            {/* Facet 1: HÌNH THỨC */}
            <div className="mt-3.5 border-t border-[#262A36] pt-3.5">
              <button
                type="button"
                aria-expanded={openGroups.host}
                aria-controls="facet-host"
                onClick={() => toggleGroup("host")}
                className="flex w-full items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#8E96AB] transition-colors hover:text-white"
              >
                <span>HÌNH THỨC</span>
                <IconChevronDown
                  className={
                    openGroups.host
                      ? "h-3.5 w-3.5 rotate-180 transition-transform"
                      : "h-3.5 w-3.5 transition-transform"
                  }
                />
              </button>
              <p className="mt-1.5 text-[11.5px] leading-snug text-[#8E96AB]">
                <span className="font-semibold text-purple-300">
                  hustly buddy
                </span>
                : đăng ký &amp; nộp bài trực tiếp trên hustly.space.
              </p>
              {openGroups.host && (
                <div id="facet-host" className="mt-2 space-y-1">
                  {(
                    [
                      ["hosted", "hustly buddy", facetCounts.host.hosted],
                      ["external", "Nguồn ngoài", facetCounts.host.external],
                    ] as const
                  ).map(([val, label, count]) => {
                    const checked = hostFilters.includes(val);
                    return (
                      <label
                        key={val}
                        className="flex cursor-pointer items-center justify-between gap-2 rounded-lg px-1.5 py-1.5 transition-colors hover:bg-white/[0.04]"
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setHostFilters((prev) =>
                                toggleArrayItem(prev, val)
                              )
                            }
                            className="h-4 w-4 shrink-0 rounded border-[#3A4052] bg-[#14161A] accent-[#3B82F6]"
                          />
                          <span
                            className={
                              checked
                                ? "truncate text-[13.5px] font-medium text-white"
                                : "truncate text-[13.5px] text-[#C6CCE0]"
                            }
                          >
                            {label}
                          </span>
                        </span>
                        <span
                          className={
                            checked
                              ? "shrink-0 rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[#0B0F1C]"
                              : "shrink-0 rounded-full bg-[#252935] px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[#9BA3B8]"
                          }
                        >
                          {count}
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Facet 2: TRẠNG THÁI (all 4 statuses including Đã kết thúc) */}
            <div className="mt-3.5 border-t border-[#262A36] pt-3.5">
              <button
                type="button"
                aria-expanded={openGroups.status}
                aria-controls="facet-status"
                onClick={() => toggleGroup("status")}
                className="flex w-full items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#8E96AB] transition-colors hover:text-white"
              >
                <span>TRẠNG THÁI</span>
                <IconChevronDown
                  className={
                    openGroups.status
                      ? "h-3.5 w-3.5 rotate-180 transition-transform"
                      : "h-3.5 w-3.5 transition-transform"
                  }
                />
              </button>
              {openGroups.status && (
                <div id="facet-status" className="mt-2.5 space-y-1">
                  {(
                    [
                      ["open", "Đang mở", facetCounts.status.open],
                      ["ongoing", "Đang diễn ra", facetCounts.status.ongoing],
                      ["upcoming", "Sắp diễn ra", facetCounts.status.upcoming],
                      ["ended", "Đã kết thúc", facetCounts.status.ended],
                    ] as const
                  ).map(([val, label, count]) => {
                    const checked = statusFilters.includes(val);
                    return (
                      <label
                        key={val}
                        className="flex cursor-pointer items-center justify-between gap-2 rounded-lg px-1.5 py-1.5 transition-colors hover:bg-white/[0.04]"
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setStatusFilters((prev) =>
                                toggleArrayItem(prev, val)
                              )
                            }
                            className="h-4 w-4 shrink-0 rounded border-[#3A4052] bg-[#14161A] accent-[#3B82F6]"
                          />
                          <span
                            className={
                              checked
                                ? "truncate text-[13.5px] font-medium text-white"
                                : "truncate text-[13.5px] text-[#C6CCE0]"
                            }
                          >
                            {label}
                          </span>
                        </span>
                        <span
                          className={
                            checked
                              ? "shrink-0 rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[#0B0F1C]"
                              : "shrink-0 rounded-full bg-[#252935] px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[#9BA3B8]"
                          }
                        >
                          {count}
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Facet 3: LOẠI CUỘC THI */}
            <div className="mt-3.5 border-t border-[#262A36] pt-3.5">
              <button
                type="button"
                aria-expanded={openGroups.type}
                aria-controls="facet-type"
                onClick={() => toggleGroup("type")}
                className="flex w-full items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#8E96AB] transition-colors hover:text-white"
              >
                <span>LOẠI CUỘC THI</span>
                <IconChevronDown
                  className={
                    openGroups.type
                      ? "h-3.5 w-3.5 rotate-180 transition-transform"
                      : "h-3.5 w-3.5 transition-transform"
                  }
                />
              </button>
              {openGroups.type && (
                <div id="facet-type" className="mt-2.5 space-y-1">
                  {(
                    [
                      ["hackathon", "Hackathon", facetCounts.type.hackathon],
                      ["case", "Thi giải tình huống", facetCounts.type.case],
                      ["pitch", "Pitch / Khởi nghiệp", facetCounts.type.pitch],
                      [
                        "research",
                        "Nghiên cứu / Bài viết",
                        facetCounts.type.research,
                      ],
                    ] as const
                  ).map(([val, label, count]) => {
                    const checked = typeFilters.includes(val);
                    return (
                      <label
                        key={val}
                        className="flex cursor-pointer items-center justify-between gap-2 rounded-lg px-1.5 py-1.5 transition-colors hover:bg-white/[0.04]"
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setTypeFilters((prev) =>
                                toggleArrayItem(prev, val)
                              )
                            }
                            className="h-4 w-4 shrink-0 rounded border-[#3A4052] bg-[#14161A] accent-[#3B82F6]"
                          />
                          <span
                            className={
                              checked
                                ? "truncate text-[13.5px] font-medium text-white"
                                : "truncate text-[13.5px] text-[#C6CCE0]"
                            }
                          >
                            {label}
                          </span>
                        </span>
                        <span
                          className={
                            checked
                              ? "shrink-0 rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[#0B0F1C]"
                              : "shrink-0 rounded-full bg-[#252935] px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[#9BA3B8]"
                          }
                        >
                          {count}
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Facet 4: TRACK CHẤM BÀI */}
            <div className="mt-3.5 border-t border-[#262A36] pt-3.5">
              <button
                type="button"
                aria-expanded={openGroups.track}
                aria-controls="facet-track"
                onClick={() => toggleGroup("track")}
                className="flex w-full items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#8E96AB] transition-colors hover:text-white"
              >
                <span>TRACK CHẤM BÀI</span>
                <IconChevronDown
                  className={
                    openGroups.track
                      ? "h-3.5 w-3.5 rotate-180 transition-transform"
                      : "h-3.5 w-3.5 transition-transform"
                  }
                />
              </button>
              {openGroups.track && (
                <div id="facet-track" className="mt-2.5 space-y-1">
                  {HACK_TRACKS.map((tr) => {
                    const checked = trackFilters.includes(tr.id);
                    const count = facetCounts.track[tr.id];
                    return (
                      <label
                        key={tr.id}
                        className="flex cursor-pointer items-center justify-between gap-2 rounded-lg px-1.5 py-1.5 transition-colors hover:bg-white/[0.04]"
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setTrackFilters((prev) =>
                                toggleArrayItem(prev, tr.id)
                              )
                            }
                            className="h-4 w-4 shrink-0 rounded border-[#3A4052] bg-[#14161A] accent-[#3B82F6]"
                          />
                          <span
                            className={
                              checked
                                ? "truncate text-[13.5px] font-medium text-white"
                                : "truncate text-[13.5px] text-[#C6CCE0]"
                            }
                          >
                            {tr.shortLabel}
                          </span>
                        </span>
                        <span
                          className={
                            checked
                              ? "shrink-0 rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[#0B0F1C]"
                              : "shrink-0 rounded-full bg-[#252935] px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[#9BA3B8]"
                          }
                        >
                          {count}
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          </aside>

          {/* CENTER COLUMN: Suggestion Bar + Feed */}
          <div className="min-w-0 space-y-4">
            {/* Quick Competition Suggestion Bar (Wired to POST /api/suggestions) */}
            <div className="rounded-2xl border border-[#2A2E3A] bg-[#1B1E26] p-4">
              <div className="flex flex-col gap-3.5 xl:flex-row xl:items-center">
                <div className="flex shrink-0 items-center gap-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#F43F5E] to-[#FB923C] text-white">
                    <IconSearch className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[14.5px] font-semibold leading-snug text-white">
                      Không thấy cuộc thi bạn quan tâm?
                    </div>
                    <div className="mt-0.5 text-[12.5px] text-[#9BA3B8]">
                      Gửi link cho chúng tôi — sẽ thêm trong 24h
                    </div>
                  </div>
                </div>

                <form
                  onSubmit={handleSuggestSubmit}
                  className="flex flex-1 items-center gap-2 rounded-full border border-[#2D3240] bg-[#12141A] p-1 pl-4 transition-colors focus-within:border-[#6C86FF] focus-within:ring-2 focus-within:ring-[#6C86FF]/25"
                >
                  <label htmlFor="suggest-competition" className="sr-only">
                    Dán link hoặc tên cuộc thi
                  </label>
                  <input
                    id="suggest-competition"
                    type="text"
                    value={suggestInput}
                    onChange={(e) => {
                      setSuggestInput(e.target.value);
                      if (suggestNotice) setSuggestNotice(null);
                      if (suggestError) setSuggestError(null);
                    }}
                    disabled={suggestPending}
                    placeholder="Dán link hoặc tên cuộc thi"
                    className="min-w-0 flex-1 bg-transparent py-1.5 text-[13.5px] text-white placeholder-[#8B93A7] focus:outline-none disabled:opacity-60"
                  />
                  <button
                    type="submit"
                    disabled={suggestPending}
                    className="shrink-0 rounded-full bg-white px-4 py-1.5 text-[13px] font-semibold text-[#0B0F1C] transition-colors hover:bg-[#EEF1FF] disabled:opacity-60"
                  >
                    {suggestPending ? "Đang gửi..." : "Gửi"}
                  </button>
                </form>
              </div>

              {suggestError && (
                <div
                  role="alert"
                  className="mt-3 flex items-center gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2 text-[12.5px] text-rose-200"
                >
                  <IconAlertTriangle className="h-4 w-4 shrink-0 text-rose-300" />
                  <span>{suggestError}</span>
                </div>
              )}

              {suggestNotice && (
                <div
                  role="status"
                  className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-[12.5px] text-emerald-300"
                >
                  <IconCheckCircle className="h-4 w-4 shrink-0" />
                  <span>{suggestNotice}</span>
                </div>
              )}
            </div>

            {/* Result Count Header + hustly buddy Legend + Matching Shortcut */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-0.5 text-[13px] text-[#9BA3B8]">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <p>
                  {filtered.length > 0 ? (
                    <>
                      Hiển thị{" "}
                      <strong className="font-semibold tabular-nums text-white">
                        1–{filtered.length}
                      </strong>{" "}
                      trong số {competitions.length} cuộc thi
                    </>
                  ) : (
                    <>
                      Hiển thị{" "}
                      <strong className="font-semibold tabular-nums text-white">
                        0
                      </strong>{" "}
                      trong số {competitions.length} cuộc thi
                    </>
                  )}
                </p>
                <span className="inline-flex items-center gap-1.5 text-[12px] text-[#8E96AB] lg:hidden">
                  <span className="font-semibold text-purple-300">
                    • hustly buddy
                  </span>
                  <span>= đăng ký &amp; nộp bài trực tiếp</span>
                </span>
              </div>

              <Link
                href="/matching"
                className="inline-flex items-center gap-1.5 font-medium text-[#93B4FF] transition-colors hover:text-white"
              >
                <IconUsers className="h-3.5 w-3.5" />
                <span>AI Tìm đồng đội</span>
                <IconArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {/* Empty State or Horizontal Feed Cards */}
            {catalogUnavailable ? (
              <div className="rounded-2xl border border-amber-400/25 bg-[#1B1E26] px-6 py-10 text-center">
                <p className="text-[17px] font-semibold text-white">
                  Danh mục cuộc thi đang tạm thời không khả dụng
                </p>
                <p className="mt-2 text-sm text-[#9BA3B8]">
                  Dữ liệu chưa được tải từ máy chủ. Vui lòng thử lại sau.
                </p>
                <button
                  className="mt-4 rounded-full bg-white px-5 py-2 text-sm font-semibold text-[#0B0F1C]"
                  onClick={() => window.location.reload()}
                  type="button"
                >
                  Tải lại
                </button>
              </div>
            ) : filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-[#2A2E3A] bg-[#1B1E26] px-6 py-14 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#32384A] bg-[#14161A] text-[#9BA3B8]">
                  <IconSearch className="h-5 w-5" />
                </div>
                <p className="mt-4 text-[17px] font-semibold text-white">
                  Không tìm thấy cuộc thi phù hợp
                </p>
                <p className="mt-1.5 max-w-md text-[14px] text-[#9BA3B8]">
                  Thử từ khoá khác hoặc xoá bộ lọc đang chọn để xem toàn bộ{" "}
                  {competitions.length} cuộc thi hiện có.
                </p>
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-[13.5px] font-semibold text-[#0B0F1C] transition-colors hover:bg-[#EEF1FF]"
                >
                  <IconX className="h-4 w-4" />
                  <span>Xoá tất cả bộ lọc</span>
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {filtered.map((comp) => {
                  const isHosted = comp.hostMode === "hosted";
                  const isEnded = comp.status === "ended";
                  const isHostedActive =
                    isHosted &&
                    (comp.status === "open" || comp.status === "ongoing");
                  const daysLeft = daysLeftByCompId[comp.id] ?? 0;
                  const countdownLong = formatCountdownLabel(daysLeft, "long");
                  const openTeamsCount = recruitingTeamCounts[comp.id] ?? 0;
                  const chatCount = chatCounts[comp.id] ?? 0;
                  const communityParts: string[] = [];
                  if (!isEnded && openTeamsCount > 0) {
                    communityParts.push(`${openTeamsCount} đội đang tuyển`);
                  }
                  if (chatCount > 0) {
                    communityParts.push(
                      isEnded
                        ? `${chatCount} tin lưu trữ`
                        : `${chatCount} tin chat tổng`
                    );
                  }
                  const communityMetaLabel =
                    communityParts.length > 0
                      ? communityParts.join(" · ")
                      : isEnded
                        ? "Lưu trữ thảo luận"
                        : "Mở chat tổng";

                  const visibleTracks = comp.tracks?.slice(0, 2) ?? [];
                  const extraTracksCount = Math.max(
                    0,
                    (comp.tracks?.length ?? 0) - visibleTracks.length
                  );
                  const detailHref = `/competitions/${comp.slug}`;

                  return (
                    <article
                      key={comp.id}
                      className={
                        isEnded
                          ? "flex flex-col gap-3 rounded-2xl border border-[#242834] bg-[#171920] p-4 opacity-90 transition-colors hover:border-[#3A4154] sm:p-5"
                          : "flex flex-col gap-3 rounded-2xl border border-[#2A2E3A] bg-[#1B1E26] p-4 transition-colors hover:border-[#47516B] sm:p-5"
                      }
                    >
                      {/* Top Section: Square Poster + Title/Badges/Organizer/Meta */}
                      <div className="flex flex-row items-start gap-3.5 sm:gap-4">
                        {/* Clickable Square Poster Cover */}
                        <Link
                          href={detailHref}
                          aria-label={`Xem trang cuộc thi ${comp.title}`}
                          className="shrink-0 rounded-xl"
                        >
                          <CompetitionPoster
                            comp={comp}
                            size="card"
                            idPrefix="feed"
                          />
                        </Link>

                        {/* Right Header Content */}
                        <div className="flex min-w-0 flex-1 flex-col gap-2">
                          {/* Row 1: Title + Status & Host Mode Badges */}
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <h2 className="min-w-0 flex-1 text-[16.5px] font-semibold leading-snug text-white sm:text-[18px]">
                              <Link
                                href={detailHref}
                                className="transition-colors hover:text-[#93B4FF]"
                              >
                                {comp.title}
                              </Link>
                            </h2>
                            <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                              {renderStatusBadge(comp.status)}
                              <span
                                className={
                                  isHosted
                                    ? "inline-flex shrink-0 items-center gap-1 rounded-full border border-purple-400/35 bg-purple-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-purple-200"
                                    : "shrink-0 rounded-full bg-[#252935] px-2.5 py-0.5 text-[11px] font-medium text-[#A8B0C4]"
                                }
                              >
                                {isHosted ? "• hustly buddy" : "Nguồn ngoài"}
                              </span>
                              {comp.isDemo && (
                                <span className="shrink-0 rounded-full border border-amber-300/30 bg-amber-300/10 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200">
                                  Mô phỏng
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Row 2: Organizer */}
                          <div className="text-[13px] text-[#9BA3B8]">
                            {comp.organizer}
                          </div>

                          {/* Row 3: Dynamic Countdown (or Ended Archive) + Community Live Counts + Meta */}
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[#9BA3B8]">
                            {isEnded ? (
                              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#3C4357] bg-[#232733] px-2.5 py-0.5 text-xs font-medium text-[#B8C0D4]">
                                <span
                                  aria-hidden="true"
                                  className="h-1.5 w-1.5 rounded-full bg-[#8E96AB]"
                                />
                                <span>Đã kết thúc · Lưu trữ</span>
                              </span>
                            ) : (
                              <span
                                className={
                                  daysLeft < 0
                                    ? "inline-flex items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/15 px-2.5 py-0.5 text-xs font-medium text-rose-300"
                                    : daysLeft === 0
                                      ? "inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/15 px-2.5 py-0.5 text-xs font-medium text-amber-300"
                                      : "inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-300"
                                }
                              >
                                <span
                                  aria-hidden="true"
                                  className={
                                    daysLeft < 0
                                      ? "h-1.5 w-1.5 rounded-full bg-rose-400"
                                      : daysLeft === 0
                                        ? "h-1.5 w-1.5 rounded-full bg-amber-400"
                                        : "h-1.5 w-1.5 rounded-full bg-emerald-400"
                                  }
                                />
                                <span>{countdownLong}</span>
                              </span>
                            )}

                            <span
                              className={
                                isEnded
                                  ? "inline-flex items-center gap-1.5 rounded-full border border-[#32384A] bg-[#202430] px-2.5 py-0.5 text-xs font-medium text-[#9BA3B8]"
                                  : "inline-flex items-center gap-1.5 rounded-full border border-indigo-400/30 bg-indigo-500/15 px-2.5 py-0.5 text-xs font-medium text-[#C7D2FE]"
                              }
                            >
                              <IconMessageSquare
                                className={
                                  isEnded
                                    ? "h-3 w-3 shrink-0 text-[#8E96AB]"
                                    : "h-3 w-3 shrink-0 text-[#93B4FF]"
                                }
                              />
                              <span>{communityMetaLabel}</span>
                            </span>

                            <span className="inline-flex items-center gap-1">
                              <IconMapPin className="h-3.5 w-3.5 shrink-0 text-[#7E879D]" />
                              <span>{comp.location}</span>
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <IconCalendar className="h-3.5 w-3.5 shrink-0 text-[#7E879D]" />
                              <span>{comp.timeline}</span>
                            </span>
                            <span className="inline-flex items-center gap-1 tabular-nums">
                              <IconUsers className="h-3.5 w-3.5 shrink-0 text-[#7E879D]" />
                              <span>{comp.participantsCount} thí sinh</span>
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Bottom Row: Tags + Clean Link Actions */}
                      <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[#262A36] pt-3 sm:border-t-0 sm:pl-[134px] sm:pt-0">
                        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                          <span className="rounded-full bg-[#252935] px-3 py-1 text-xs font-medium text-[#D1D6E4]">
                            {TYPE_LABELS[comp.type]}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#252935] px-3 py-1 text-xs font-medium text-[#FDE68A]">
                            <IconTrophy className="h-3 w-3 shrink-0 text-[#FBBF24]" />
                            <span>{comp.prizePool}</span>
                          </span>
                          {isHosted &&
                            visibleTracks.map((tr) => (
                              <span
                                key={tr.id}
                                className="rounded-full bg-[#252935] px-2.5 py-1 text-xs text-[#C6CCE0]"
                              >
                                {tr.shortLabel}
                              </span>
                            ))}
                          {isHosted && extraTracksCount > 0 && (
                            <span className="rounded-full bg-[#252935] px-2.5 py-1 text-xs text-[#9BA3B8]">
                              +{extraTracksCount} Track
                            </span>
                          )}
                        </div>

                        <div className="flex w-full min-w-0 flex-wrap items-center gap-2 sm:w-auto">
                          {isEnded ? (
                            <Link
                              href={detailHref}
                              className="inline-flex items-center gap-1.5 rounded-full border border-[#3C4357] bg-[#222633] px-4 py-1.5 text-[12.5px] font-semibold text-[#D1D6E4] transition-colors hover:border-[#6C86FF] hover:text-white"
                            >
                              <span>Xem lưu trữ cuộc thi</span>
                              <IconArrowRight className="h-3.5 w-3.5" />
                            </Link>
                          ) : (
                            <>
                              <Link
                                href={detailHref}
                                className="inline-flex items-center gap-1.5 rounded-full border border-[#3A4154] bg-transparent px-3.5 py-1.5 text-[12.5px] font-semibold text-[#E2E8F8] transition-colors hover:border-white/70 hover:bg-white/[0.06] hover:text-white"
                              >
                                <span>Xem cuộc thi</span>
                                <IconArrowRight className="h-3.5 w-3.5" />
                              </Link>

                              <Link
                                href={`${detailHref}?tab=community`}
                                className="inline-flex items-center gap-1.5 rounded-full border border-indigo-400/40 bg-indigo-500/15 px-3.5 py-1.5 text-[12.5px] font-semibold text-[#DCE2F7] transition-colors hover:border-[#6C86FF] hover:bg-indigo-500/25 hover:text-white"
                              >
                                <IconMessageSquare className="h-3.5 w-3.5 text-[#93B4FF]" />
                                <span>Chat tổng &amp; Tìm đội</span>
                              </Link>

                              {isHostedActive && (
                                <Link
                                  href={`${detailHref}?tab=register`}
                                  className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-[12.5px] font-semibold text-[#0B0F1C] transition-colors hover:bg-[#EEF1FF]"
                                >
                                  <IconShieldCheck className="h-3.5 w-3.5" />
                                  <span>Đăng ký / Nộp bài</span>
                                </Link>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>

          {/* RIGHT SIDEBAR: Đang thịnh hành & Hạn nộp sắp tới */}
          <aside aria-label="Nổi bật và hạn nộp sắp tới" className="space-y-5">
            {/* Card 1: Đang thịnh hành (active prioritized first) */}
            <section className="rounded-2xl border border-[#2A2E3A] bg-[#1B1E26] p-4">
              <div className="mb-3 flex items-center gap-2">
                <IconFlame className="h-4 w-4 text-[#FB923C]" />
                <h2 className="text-[15.5px] font-semibold text-white">
                  Đang thịnh hành
                </h2>
              </div>

              <div className="space-y-1.5">
                {visibleTrendingCompetitions.map((comp) => {
                  const popMeta = COMPETITION_POPULARITY_META[comp.id] ?? {
                    viewsLabel: "2.1K lượt xem",
                    teamingCount: 2,
                  };
                  const isEnded = comp.status === "ended";
                  return (
                    <Link
                      key={comp.id}
                      href={`/competitions/${comp.slug}`}
                      className="group flex w-full items-center gap-3 rounded-xl p-1.5 text-left transition-colors hover:bg-white/[0.05]"
                    >
                      <CompetitionPoster
                        comp={comp}
                        size="thumb"
                        idPrefix="trend"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[13.5px] font-semibold text-white transition-colors group-hover:text-[#93B4FF]">
                          {comp.title}
                        </div>
                        <div className="mt-0.5 truncate text-[12px] text-[#9BA3B8]">
                          {isEnded
                            ? `${popMeta.viewsLabel} · Đã kết thúc`
                            : `${popMeta.viewsLabel} · ${popMeta.teamingCount} đang ghép đội`}
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>

              {allTrendingCompetitions.length > 4 && (
                <button
                  type="button"
                  onClick={() => setShowAllTrending((prev) => !prev)}
                  className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#2D3240] bg-[#14161A] py-2 text-[12.5px] font-medium text-[#C6CCE0] transition-colors hover:border-[#6C86FF] hover:text-white"
                >
                  <span>
                    {showAllTrending
                      ? "Thu gọn"
                      : `Xem tất cả (${allTrendingCompetitions.length})`}
                  </span>
                  <IconChevronDown
                    className={
                      showAllTrending
                        ? "h-3.5 w-3.5 rotate-180 transition-transform"
                        : "h-3.5 w-3.5 transition-transform"
                    }
                  />
                </button>
              )}
            </section>

            {/* Card 2: Hạn nộp sắp tới (ONLY active non-ended competitions) */}
            <section className="rounded-2xl border border-[#2A2E3A] bg-[#1B1E26] p-4">
              <div className="mb-3 flex items-center gap-2">
                <IconClock className="h-4 w-4 text-[#FBBF24]" />
                <h2 className="text-[15.5px] font-semibold text-white">
                  Hạn nộp sắp tới
                </h2>
              </div>

              <div className="space-y-2">
                {upcomingDeadlineCompetitions.map((comp) => {
                  const daysLeft = daysLeftByCompId[comp.id] ?? 0;
                  const countdownShort = formatCountdownLabel(
                    daysLeft,
                    "short"
                  );
                  return (
                    <Link
                      key={comp.id}
                      href={`/competitions/${comp.slug}`}
                      className="group flex w-full items-start gap-3 rounded-xl p-1.5 text-left transition-colors hover:bg-white/[0.05]"
                    >
                      <CompetitionPoster
                        comp={comp}
                        size="thumb"
                        idPrefix="soon"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[13.5px] font-semibold text-white transition-colors group-hover:text-[#93B4FF]">
                          {comp.title}
                        </div>
                        <div className="mt-0.5 text-[12px] text-[#9BA3B8]">
                          Đóng vào {comp.deadline}
                        </div>
                        <span
                          className={
                            daysLeft < 0
                              ? "mt-1.5 inline-flex items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/15 px-2 py-0.5 text-[11px] font-medium text-rose-300"
                              : "mt-1.5 inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-300"
                          }
                        >
                          <span
                            aria-hidden="true"
                            className={
                              daysLeft < 0
                                ? "h-1.5 w-1.5 rounded-full bg-rose-400"
                                : "h-1.5 w-1.5 rounded-full bg-amber-400"
                            }
                          />
                          <span>{countdownShort}</span>
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
}
