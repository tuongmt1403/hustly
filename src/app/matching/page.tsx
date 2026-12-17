"use client";

import { type FormEvent, useEffect, useMemo, useState } from "react";
import { TRIBES } from "@/lib/mock-data";
import {
  analyzeMembers,
  COMPETITION_BLUEPRINTS,
  rankCandidatesForTeam,
  ROLE_PILLAR_META,
} from "@/lib/smart-matching";
import {
  Candidate,
  CompetitionType,
  RolePillar,
  Team,
  TribeId,
} from "@/lib/types";

const PILLARS: RolePillar[] = ["tech", "design", "business", "product"];
const TRIBE_ORDER: TribeId[] = ["ocea", "ferno", "jade", "aura"];

const TRIBE_STYLE: Record<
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
    pill: "bg-[#E0F2FE] text-[#0369A1] border-[#BAE6FD]",
    avatarBg: "bg-[#E0F2FE]",
    avatarRing: "ring-[#0284C7]/45",
    avatarText: "text-[#0369A1]",
    border: "border-[#0284C7]/60",
    dot: "#0284C7",
  },
  ferno: {
    pill: "bg-[#FFEDD5] text-[#C2410C] border-[#FED7AA]",
    avatarBg: "bg-[#FFEDD5]",
    avatarRing: "ring-[#EA580C]/45",
    avatarText: "text-[#C2410C]",
    border: "border-[#EA580C]/60",
    dot: "#EA580C",
  },
  jade: {
    pill: "bg-[#D1FAE5] text-[#047857] border-[#A7F3D0]",
    avatarBg: "bg-[#D1FAE5]",
    avatarRing: "ring-[#059669]/45",
    avatarText: "text-[#047857]",
    border: "border-[#059669]/60",
    dot: "#059669",
  },
  aura: {
    pill: "bg-[#F3E8FF] text-[#7E22CE] border-[#E9D5FF]",
    avatarBg: "bg-[#F3E8FF]",
    avatarRing: "ring-[#9333EA]/45",
    avatarText: "text-[#7E22CE]",
    border: "border-[#9333EA]/60",
    dot: "#9333EA",
  },
};

const PILLAR_ICON_BG: Record<RolePillar, string> = {
  tech: "bg-[#EEF2FF] text-[#3350C8]",
  design: "bg-[#F3E8FF] text-[#7E22CE]",
  business: "bg-[#FEF3C7] text-[#B45309]",
  product: "bg-[#ECFDF5] text-[#047857]",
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
      ? "#059669"
      : status === "warning"
        ? "#D97706"
        : "#DC2626";

  const trackTint =
    status === "balanced"
      ? "#D1FAE5"
      : status === "warning"
        ? "#FEF3C7"
        : "#FEE2E2";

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
          stroke={trackTint}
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
        <span className="font-display text-[24px] font-bold leading-none tracking-tight text-[#0B0F1C] tabular-nums">
          {clamped}%
        </span>
        <span className="mt-1 text-[11px] font-medium text-[#52596E]">
          cân bằng
        </span>
      </div>
    </div>
  );
}

interface ParticipantSession {
  email: string;
  fullName: string;
  teamId: string;
  teamName: string;
  competitionId: string;
}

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

export default function SmartMatchingPage() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [teamId, setTeamId] = useState("");
  const [compOverride, setCompOverride] = useState<CompetitionType | null>(
    null
  );
  const [onlyGaps, setOnlyGaps] = useState(false);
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
          { teams: Team[]; candidates: Candidate[] },
          { participant: ParticipantSession | null },
        ]) => {
          if (!active) return;
          setTeams(teamsData.teams ?? []);
          setCandidates(teamsData.candidates ?? []);
          setParticipant(authData.participant ?? null);
          if (teamsData.teams?.[0]) setTeamId(teamsData.teams[0].id);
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
  }, []);

  const team = teams.find((t) => t.id === teamId) ?? teams[0] ?? null;
  const compType: CompetitionType =
    compOverride ?? team?.competitionType ?? "hackathon";
  const blueprint = COMPETITION_BLUEPRINTS[compType];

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
          !i.alreadyInOtherTeamName
      ).length,
    [allRanked]
  );

  const distinctTribesCount = useMemo(
    () => TRIBE_ORDER.filter((t) => analysis.tribeCounts[t] > 0).length,
    [analysis.tribeCounts]
  );

  const isFull = team ? team.members.length >= team.maxSize : false;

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
        if (teams.some((t) => t.id === data.participant?.teamId)) {
          setTeamId(data.participant.teamId);
          setCompOverride(null);
        }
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
      setToast({ kind: "ok", text: "Đã đăng xuất phiên trưởng nhóm." });
    } catch {
      setToast({ kind: "err", text: "Không thể đăng xuất phiên hiện tại." });
    } finally {
      setAuthBusy(false);
    }
  };

  const handleInvite = async (candidate: Candidate) => {
    if (!team) return;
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
    if (!team) return;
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

  return (
    <div className="min-h-full bg-[#F8FAFC]">
      {/* Deep-Navy Smart Matching Studio Header */}
      <section className="dark-surface subhero-sky py-11 text-white">
        <div className="mx-auto flex max-w-[1160px] flex-col justify-between gap-6 px-6 lg:flex-row lg:items-end">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-3 py-1 text-[12px] font-medium tracking-[0.04em] text-[#DCE2F7]">
              <svg
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.75}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-3.5 w-3.5 text-[#93A8FF]"
                aria-hidden="true"
              >
                <circle cx="5" cy="5.5" r="2.2" />
                <circle cx="11.5" cy="5.5" r="2.2" />
                <path d="M1.8 13.2a3.4 3.4 0 0 1 6.4 0" />
                <path d="M8.5 13.2a3.3 3.3 0 0 1 5.8 0" />
              </svg>
              <span>SMART MATCHING STUDIO · HUSTLY TRIBES</span>
            </div>

            <h1 className="mt-3 text-[34px] font-semibold tracking-tight text-white sm:text-[38px]">
              Ghép đội thông minh
            </h1>
            <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-[#DCE2F7]">
              Chẩn đoán lỗ hổng kỹ năng theo thể lệ từng cuộc thi và đề xuất
              đồng đội bù đúng mảng còn thiếu.
            </p>
          </div>

          {teams.length > 0 && team && (
            <div className="flex flex-wrap items-center gap-2.5 text-[14px]">
              <div
                className="inline-flex flex-wrap items-center gap-1.5 rounded-[10px] border border-white/15 bg-white/[0.06] p-1"
                role="group"
                aria-label="Chuyển đổi đội thi"
              >
                {teams.map((t) => {
                  const active = team.id === t.id;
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
                          ? "inline-flex items-center gap-2 rounded-[7px] bg-white px-3 py-1.5 font-semibold text-[#04071A] shadow-sm transition-all"
                          : "inline-flex items-center gap-2 rounded-[7px] px-3 py-1.5 font-medium text-[#DCE2F7] transition-colors hover:bg-white/[0.1] hover:text-white"
                      }
                    >
                      <span
                        className={
                          active
                            ? "flex h-6 w-6 items-center justify-center rounded-full bg-[#3350C8] text-[11px] font-bold text-white"
                            : "flex h-6 w-6 items-center justify-center rounded-full bg-white/15 text-[11px] font-semibold text-white"
                        }
                        aria-hidden="true"
                      >
                        {getMonogram(t.name)}
                      </span>
                      <span>{t.name}</span>
                      <span
                        className={
                          active
                            ? "rounded-full bg-[#EEF2FF] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#3350C8]"
                            : "rounded-full bg-white/10 px-1.5 py-0.5 font-mono text-[11px] text-[#DCE2F7]"
                        }
                      >
                        {t.members.length}/{t.maxSize}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="relative flex items-center">
                <svg
                  viewBox="0 0 18 18"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.7}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="pointer-events-none absolute left-3 h-4 w-4 text-[#93A8FF]"
                  aria-hidden="true"
                >
                  <path d="M5.5 3.5h7v4a3.5 3.5 0 0 1-7 0v-4z" />
                  <path d="M5.5 5H3.2a1.5 1.5 0 0 0 0 3h2.3" />
                  <path d="M12.5 5h2.3a1.5 1.5 0 0 1 0 3h-2.3" />
                  <path d="M9 11v3.5" />
                  <path d="M6.2 14.5h5.6" />
                </svg>
                <select
                  value={compType}
                  onChange={(e) =>
                    setCompOverride(e.target.value as CompetitionType)
                  }
                  style={{
                    appearance: "none",
                    WebkitAppearance: "none",
                    MozAppearance: "none",
                    backgroundImage: "none",
                  }}
                  className="h-[42px] appearance-none bg-none rounded-[10px] border border-white/20 bg-[#0D1336] pl-9 pr-9 text-[14px] font-medium text-white transition-colors hover:border-white/40"
                  aria-label="Chọn thể loại cuộc thi"
                >
                  <option value="hackathon">Hackathon</option>
                  <option value="case">Case Competition</option>
                  <option value="pitch">Startup Pitch</option>
                  <option value="research">Research / Paper</option>
                </select>
                <svg
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.8}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="pointer-events-none absolute right-3 h-3.5 w-3.5 text-[#C7CDE2]"
                  aria-hidden="true"
                >
                  <polyline points="4 6 8 10 12 6" />
                </svg>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Main Studio Workspace */}
      <div className="mx-auto max-w-[1160px] px-6 py-9">
        {/* Compact Team-Leader Participant Session Bar */}
        <div className="light-card mb-6 px-5 py-3.5">
          {participant ? (
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div className="flex flex-wrap items-center gap-2.5 text-[13px]">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-0.5 font-semibold text-[#047857]">
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-[#059669]"
                    aria-hidden="true"
                  />
                  Phiên trưởng nhóm
                </span>
                <span className="font-semibold text-[#0B0F1C]">
                  {participant.fullName}
                </span>
                <span className="break-all font-mono text-[12px] text-[#52596E]">
                  ({participant.email})
                </span>
                <span className="rounded-md bg-[#EEF2FF] px-2 py-0.5 text-[12px] font-semibold text-[#3350C8]">
                  Đội {participant.teamName}
                </span>
                {team && participant.teamId !== team.id && (
                  <span className="rounded-md border border-[#FDE68A] bg-[#FFFBEB] px-2 py-0.5 text-[12px] font-medium text-[#92400E]">
                    Đang xem đội {team.name} (cần phiên đúng đội để mời/gỡ)
                  </span>
                )}
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                {team &&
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
                      className="rounded-[7px] border border-[#C7D2FE] bg-[#EEF2FF] px-3 py-1.5 text-[12px] font-semibold text-[#3350C8] transition-colors hover:border-[#3350C8] disabled:opacity-50"
                    >
                      Chuyển sang {DEMO_LEADER_PRESETS[team.id].label}
                    </button>
                  )}
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => void handleParticipantLogout()}
                  className="btn-light-outline px-3 py-1.5 text-[12px]"
                >
                  Đăng xuất phiên
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
              <div className="flex items-start gap-2.5 text-[13px] text-[#52596E]">
                <svg
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.75}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#3350C8]"
                  aria-hidden="true"
                >
                  <path d="M10 2.5l6 2.4v4.6c0 3.7-2.5 6.8-6 8-3.5-1.2-6-4.3-6-8V4.9l6-2.4z" />
                  <rect x="7.5" y="9" width="5" height="4" rx="0.8" />
                  <path d="M8.7 9V7.8a1.3 1.3 0 0 1 2.6 0V9" />
                </svg>
                <span>
                  <strong className="font-semibold text-[#0B0F1C]">
                    Xác thực phiên trưởng nhóm
                  </strong>{" "}
                  để mời hoặc gỡ thành viên (cookie HttpOnly bảo vệ đội hình).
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
                    className="field-input h-[36px] min-w-[190px] py-1 text-[13px] sm:w-[210px]"
                  />
                  <button
                    type="submit"
                    disabled={authBusy}
                    className="btn-cobalt h-[36px] shrink-0 px-3.5 py-0 text-[13px]"
                  >
                    {authBusy ? "Đang vào..." : "Đăng nhập"}
                  </button>
                </form>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={() =>
                      void signInParticipant(
                        DEMO_LEADER_PRESETS["team-orbit-zero"].email,
                        "team-orbit-zero",
                        DEMO_LEADER_PRESETS["team-orbit-zero"].competitionId
                      )
                    }
                    className="rounded-[7px] border border-[#C7D2FE] bg-[#EEF2FF] px-2.5 py-1.5 text-[12px] font-semibold text-[#3350C8] transition-colors hover:border-[#3350C8] disabled:opacity-50"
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
                    className="rounded-[7px] border border-[#C7D2FE] bg-[#EEF2FF] px-2.5 py-1.5 text-[12px] font-semibold text-[#3350C8] transition-colors hover:border-[#3350C8] disabled:opacity-50"
                  >
                    Demo NovaCase
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {toast && (
          <div
            role={toast.kind === "err" ? "alert" : "status"}
            className={
              toast.kind === "ok"
                ? "mb-6 flex items-center justify-between gap-4 rounded-[10px] border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-3 text-[14px] text-[#065F46] shadow-sm"
                : "mb-6 flex items-center justify-between gap-4 rounded-[10px] border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-[14px] text-[#991B1B] shadow-sm"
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
                  className="h-4 w-4 shrink-0 text-[#059669]"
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
                  className="h-4 w-4 shrink-0 text-[#DC2626]"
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
          <div className="light-card flex flex-col items-center justify-center gap-3 p-14 text-center">
            <div
              className="h-7 w-7 animate-spin rounded-full border-2 border-[#E2E8F0] border-t-[#3350C8]"
              aria-hidden="true"
            />
            <p className="text-[15px] font-medium text-[#52596E]">
              Đang tải dữ liệu đội hình và danh sách ứng viên...
            </p>
          </div>
        ) : !team ? (
          <div className="light-card p-12 text-center text-[15px] text-[#52596E]">
            Chưa có đội nào khả dụng.
          </div>
        ) : (
          <div className="grid gap-7 lg:grid-cols-12">
            {/* LEFT: Hero Team Diagnostic & Current Roster */}
            <section className="space-y-6 lg:col-span-5">
              {/* Hero Team Diagnostic Card */}
              <div className="light-card overflow-hidden shadow-[0_1px_2px_rgba(11,15,28,0.04),0_10px_28px_-20px_rgba(15,28,86,0.18)]">
                <div className="p-6 sm:p-7">
                  {/* Radial Gauge + Team Meta + Tribes Row */}
                  <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
                    <BalanceRingGauge
                      score={analysis.balanceScore}
                      status={analysis.status}
                    />

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-[#EEF2FF] px-2.5 py-0.5 text-[12px] font-semibold text-[#3350C8]">
                          {blueprint.labelVi}
                        </span>
                        <span className="rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-0.5 font-mono text-[12px] font-medium text-[#52596E]">
                          {team.members.length}/{team.maxSize} người
                        </span>
                      </div>

                      <h2 className="mt-2 truncate text-[22px] font-semibold tracking-tight text-[#0B0F1C]">
                        Đội {team.name}
                      </h2>

                      <div className="mt-1.5 flex items-center gap-1.5 text-[13px] font-medium">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{
                            backgroundColor:
                              analysis.status === "balanced"
                                ? "#059669"
                                : analysis.status === "warning"
                                  ? "#D97706"
                                  : "#DC2626",
                          }}
                          aria-hidden="true"
                        />
                        <span
                          className={
                            analysis.status === "balanced"
                              ? "text-[#047857]"
                              : analysis.status === "warning"
                                ? "text-[#B45309]"
                                : "text-[#B91C1C]"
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

                  {/* Tribes Coverage Visual Row */}
                  <div className="mt-5 rounded-[10px] border border-[#E6E9F2] bg-[#F8FAFC] p-3.5">
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="font-semibold text-[#3B4256]">
                        Độ phủ Hustly Tribes
                      </span>
                      <span className="font-mono font-semibold text-[#52596E]">
                        {distinctTribesCount}/4 Tribes
                      </span>
                    </div>
                    <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {TRIBE_ORDER.map((tId) => {
                        const tribe = TRIBES[tId];
                        const count = analysis.tribeCounts[tId];
                        const active = count > 0;
                        const style = TRIBE_STYLE[tId];
                        return (
                          <div
                            key={tId}
                            title={`${tribe.name} — ${tribe.titleVi}: ${active ? `${count} thành viên` : "Chưa có"}`}
                            className={
                              active
                                ? `flex items-center justify-between gap-1.5 rounded-[8px] border px-2.5 py-1.5 text-[12px] font-semibold ${style.pill}`
                                : "flex items-center justify-between gap-1.5 rounded-[8px] border border-dashed border-[#CBD5E1] bg-white px-2.5 py-1.5 text-[12px] font-medium text-[#52596E]"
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
                                    : "1.5px solid #94A3B8",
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
                  </div>

                  {/* Diagnostic Status Banner */}
                  <div
                    role="status"
                    className={
                      analysis.status === "balanced"
                        ? "mt-5 flex gap-3 rounded-[10px] border border-[#A7F3D0] bg-[#ECFDF5] p-4 text-[14px] text-[#065F46]"
                        : analysis.status === "warning"
                          ? "mt-5 flex gap-3 rounded-[10px] border border-[#FDE68A] bg-[#FFFBEB] p-4 text-[14px] text-[#92400E]"
                          : "mt-5 flex gap-3 rounded-[10px] border border-[#FECACA] bg-[#FEF2F2] p-4 text-[14px] text-[#991B1B]"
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
                          className="h-5 w-5 text-[#059669]"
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
                              ? "h-5 w-5 text-[#D97706]"
                              : "h-5 w-5 text-[#DC2626]"
                          }
                        >
                          <path d="M10 3L2.6 16.2a1 1 0 0 0 .86 1.5h13.08a1 1 0 0 0 .86-1.5L10 3z" />
                          <line x1="10" y1="8.2" x2="10" y2="12" />
                          <circle cx="10" cy="14.5" r="0.6" fill="currentColor" />
                        </svg>
                      )}
                    </div>
                    <div>
                      <div className="font-semibold leading-snug">
                        {analysis.headlineVi}
                      </div>
                      <p className="mt-1 text-[13px] leading-relaxed">
                        {analysis.detailVi}
                      </p>
                    </div>
                  </div>

                  {/* 4-Pillar Progress Bars with Role Icons & WAI-ARIA */}
                  <div className="mt-6">
                    <div className="flex items-center justify-between text-[12px] font-semibold uppercase tracking-[0.04em] text-[#52596E]">
                      <span>4 Trụ cột kỹ năng</span>
                      <span>Hiện có / Mục tiêu</span>
                    </div>

                    <div className="mt-3.5 space-y-4">
                      {PILLARS.map((p) => {
                        const meta = ROLE_PILLAR_META[p];
                        const cur = analysis.counts[p];
                        const target = blueprint.target[p];
                        const missing = analysis.criticalGaps.includes(p);
                        const secondaryGap = analysis.secondaryGaps.includes(p);
                        const satisfied = target > 0 && cur >= target;
                        const pct =
                          target === 0
                            ? cur > 0
                              ? 100
                              : 0
                            : Math.min(100, Math.round((cur / target) * 100));

                        const fillColor = missing
                          ? "#DC2626"
                          : target === 0
                            ? "#64748B"
                            : satisfied
                              ? "#059669"
                              : "#3350C8";

                        return (
                          <div key={p}>
                            <div className="flex items-center justify-between gap-2 text-[14px]">
                              <div className="flex min-w-0 items-center gap-2.5">
                                <span
                                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-[7px] ${PILLAR_ICON_BG[p]}`}
                                >
                                  <PillarIcon pillar={p} className="h-3.5 w-3.5" />
                                </span>
                                <span className="truncate font-medium text-[#0B0F1C]">
                                  {meta.labelVi}
                                </span>
                                {missing && (
                                  <span className="shrink-0 rounded-full bg-[#FEE2E2] px-2 py-0.5 text-[11px] font-semibold text-[#B91C1C]">
                                    Thiếu
                                  </span>
                                )}
                                {!missing && secondaryGap && (
                                  <span className="shrink-0 rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[11px] font-semibold text-[#92400E]">
                                    Bổ sung
                                  </span>
                                )}
                                {!missing && satisfied && (
                                  <span className="shrink-0 rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[11px] font-semibold text-[#047857]">
                                    Đủ
                                  </span>
                                )}
                              </div>
                              <span
                                className={
                                  target === 0
                                    ? "shrink-0 whitespace-nowrap text-[12px] font-medium text-[#52596E]"
                                    : "shrink-0 font-mono text-[13px] font-semibold text-[#52596E] tabular-nums"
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
                                missing ? "bg-[#FEE2E2]" : "bg-[#E8ECF4]"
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
              </div>

              {/* Current Team Roster Card */}
              <div className="light-card p-6 shadow-[0_1px_2px_rgba(11,15,28,0.04)] sm:p-7">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-[17px] font-semibold text-[#0B0F1C]">
                      Thành viên hiện tại
                    </h2>
                    <p className="mt-0.5 text-[13px] text-[#52596E]">
                      Còn trống {Math.max(0, team.maxSize - team.members.length)}{" "}
                      vị trí trong đội hình
                    </p>
                  </div>

                  {/* Visual Slot Indicators */}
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
                            ? "h-2.5 w-2.5 rounded-full bg-[#3350C8]"
                            : "h-2.5 w-2.5 rounded-full border border-dashed border-[#94A3B8] bg-white"
                        }
                        aria-hidden="true"
                      />
                    ))}
                  </div>
                </div>

                <div className="mt-5 divide-y divide-[#EAEDF4]">
                  {team.members.map((m) => {
                    const tStyle = TRIBE_STYLE[m.tribe];
                    const initials = m.initials || getMonogram(m.name);
                    return (
                      <div
                        key={m.id}
                        className="flex items-start justify-between gap-3 py-3.5 first:pt-0 last:pb-0"
                      >
                        <div className="flex min-w-0 flex-1 items-start gap-3.5">
                          <div
                            className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[13px] font-bold ring-2 ring-offset-2 ring-offset-white ${tStyle.avatarBg} ${tStyle.avatarText} ${tStyle.avatarRing}`}
                            aria-hidden="true"
                          >
                            {initials}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-[15px] font-semibold text-[#0B0F1C]">
                                {m.name}
                              </span>
                              {m.isLeader && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF2FF] px-2 py-0.5 text-[11px] font-semibold text-[#3350C8]">
                                  <svg
                                    viewBox="0 0 16 16"
                                    fill="currentColor"
                                    className="h-3 w-3"
                                    aria-hidden="true"
                                  >
                                    <path d="M8 1.8l1.8 3.6 4 .6-2.9 2.8.7 4L8 10.9 4.4 12.8l.7-4-2.9-2.8 4-.6L8 1.8z" />
                                  </svg>
                                  Trưởng nhóm
                                </span>
                              )}
                              <span
                                className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${tStyle.pill}`}
                              >
                                {TRIBES[m.tribe].name}
                              </span>
                            </div>
                            <div className="mt-0.5 text-[13px] font-medium leading-snug text-[#334155]">
                              {m.roleTitle}
                            </div>
                            <div className="text-[12px] leading-snug text-[#52596E]">
                              {m.university}
                            </div>
                          </div>
                        </div>

                        {!m.isLeader && (
                          <button
                            type="button"
                            disabled={busyId === m.id}
                            aria-label={`Gỡ ${m.name} khỏi đội ${team.name}`}
                            onClick={() => handleRemove(m.id, m.name)}
                            className="mt-1 inline-flex shrink-0 items-center gap-1 rounded-[7px] border border-[#D4DAE7] bg-white px-2.5 py-1.5 text-[12px] font-medium text-[#52596E] transition-colors hover:border-[#DC2626] hover:bg-[#FEF2F2] hover:text-[#DC2626] disabled:opacity-50"
                          >
                            <svg
                              viewBox="0 0 16 16"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth={1.8}
                              strokeLinecap="round"
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            >
                              <line x1="4.5" y1="4.5" x2="11.5" y2="11.5" />
                              <line x1="11.5" y1="4.5" x2="4.5" y2="11.5" />
                            </svg>
                            <span>Gỡ</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* RIGHT: Candidate Suggestions */}
            <section className="lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#E4E7F0] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(11,15,28,0.03)]">
                <div>
                  <div className="flex items-center gap-2.5">
                    <h2 className="text-[18px] font-semibold text-[#0B0F1C]">
                      Đề xuất đồng đội
                    </h2>
                    <span className="rounded-full bg-[#EEF2FF] px-2.5 py-0.5 font-mono text-[12px] font-semibold text-[#3350C8]">
                      {ranked.length}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[13px] text-[#52596E]">
                    {gapFillerCount > 0
                      ? `${gapFillerCount} ứng viên khả dụng bù trực tiếp mảng đội đang thiếu.`
                      : "Đội đã phủ các mảng trọng yếu — bạn vẫn có thể mời thêm thành viên phù hợp."}
                  </p>
                </div>

                <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#D8DDE9] bg-[#F8FAFC] px-3.5 py-1.5 text-[13px] font-medium text-[#3B4256] transition-colors hover:border-[#3350C8]/50 hover:bg-[#F5F7FF]">
                  <input
                    type="checkbox"
                    checked={onlyGaps}
                    onChange={(e) => setOnlyGaps(e.target.checked)}
                    className="h-4 w-4 rounded accent-[#3350C8]"
                  />
                  <span>Chỉ hiện người bù lỗ hổng</span>
                </label>
              </div>

              {ranked.length === 0 ? (
                <div className="light-card mt-4 flex flex-col items-center p-12 text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#ECFDF5] text-[#059669]">
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-6 w-6"
                      aria-hidden="true"
                    >
                      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                      <polyline points="22 4 12 14.01 9 11.01" />
                    </svg>
                  </div>
                  <p className="mt-4 text-[16px] font-semibold text-[#0B0F1C]">
                    Đội đã đủ tất cả vai trò cần bù
                  </p>
                  <p className="mt-1 max-w-md text-[14px] text-[#52596E]">
                    Không còn ứng viên nào thuộc lỗ hổng trống ở khung{" "}
                    {blueprint.labelVi}.
                  </p>
                  {onlyGaps && (
                    <button
                      type="button"
                      onClick={() => setOnlyGaps(false)}
                      className="btn-light-outline mt-5"
                    >
                      Hiện tất cả ứng viên
                    </button>
                  )}
                </div>
              ) : (
                <div className="mt-4 space-y-4">
                  {ranked.map((item) => {
                    const c = item.candidate;
                    const tStyle = TRIBE_STYLE[c.tribe];
                    const initials = c.initials || getMonogram(c.name);
                    const isRecommended =
                      item.fillsCriticalGap || item.fillsSecondaryGap;
                    const blockedByOtherTeam = Boolean(
                      item.alreadyInOtherTeamName
                    );
                    const isHighlightCard =
                      isRecommended && !blockedByOtherTeam;
                    const disabled =
                      isFull || blockedByOtherTeam || busyId === c.id;

                    return (
                      <article
                        key={c.id}
                        className={
                          blockedByOtherTeam
                            ? "rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] p-5 opacity-90 sm:p-6"
                            : isHighlightCard
                              ? "rounded-[12px] border border-[#3350C8]/35 bg-gradient-to-br from-white via-white to-[#F4F7FF] p-5 shadow-[0_1px_2px_rgba(11,15,28,0.04),0_10px_24px_-18px_rgba(51,80,200,0.28)] transition-all hover:border-[#3350C8]/65 sm:p-6"
                              : "rounded-[12px] border border-[#E4E6EC] bg-white p-5 shadow-[0_1px_2px_rgba(11,15,28,0.03)] transition-colors hover:border-[#CBD5E1] sm:p-6"
                        }
                      >
                        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
                          <div className="flex min-w-0 flex-1 items-start gap-4">
                            {/* Circular Initials Avatar with Tribe Accent Border */}
                            <div
                              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 text-[14px] font-bold shadow-sm ${tStyle.avatarBg} ${tStyle.avatarText} ${tStyle.border}`}
                              aria-hidden="true"
                            >
                              {initials}
                            </div>

                            <div className="min-w-0 flex-1">
                              {/* Name + Role + Tribe + Priority Badge */}
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="text-[17px] font-semibold text-[#0B0F1C]">
                                  {c.name}
                                </h3>
                                <span
                                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${tStyle.pill}`}
                                >
                                  {TRIBES[c.tribe].name} ·{" "}
                                  {TRIBES[c.tribe].titleVi}
                                </span>
                                {item.fillsCriticalGap &&
                                  !blockedByOtherTeam && (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF2FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#3350C8]">
                                      <span
                                        className="h-1.5 w-1.5 rounded-full bg-[#3350C8]"
                                        aria-hidden="true"
                                      />
                                      Bù mảng cốt lõi
                                    </span>
                                  )}
                              </div>

                              {/* Role Title, University, Experience */}
                              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-[#52596E]">
                                <span className="inline-flex items-center gap-1.5 font-medium text-[#334155]">
                                  <PillarIcon
                                    pillar={c.rolePillar}
                                    className="h-3.5 w-3.5 shrink-0 text-[#3350C8]"
                                  />
                                  {c.roleTitle}
                                </span>
                                <span>{c.university}</span>
                                <span className="whitespace-nowrap rounded bg-[#F1F5F9] px-2 py-0.5 text-[12px] font-medium text-[#475569]">
                                  {c.pastCompetitions} cuộc thi
                                </span>
                              </div>

                              {/* Bio */}
                              <p className="mt-2.5 text-[14px] leading-relaxed text-[#3B4256]">
                                {c.bioVi}
                              </p>

                              {/* Clean Skill Tags (#F1F5F9 pills) */}
                              <div className="mt-3 flex flex-wrap gap-1.5">
                                {c.skills.map((skill) => (
                                  <span
                                    key={skill}
                                    className="rounded-md border border-[#E2E8F0] bg-[#F1F5F9] px-2.5 py-0.5 text-[12px] font-medium text-[#334155]"
                                  >
                                    {skill}
                                  </span>
                                ))}
                              </div>

                              {/* Match Diagnostic + Balance Delta Pill */}
                              <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-[#EAEDF4] pt-3 text-[13px]">
                                <span
                                  className={
                                    isHighlightCard
                                      ? "font-medium text-[#0B0F1C]"
                                      : "text-[#52596E]"
                                  }
                                >
                                  {item.reasonVi}
                                </span>

                                {item.balanceDelta > 0 &&
                                  !blockedByOtherTeam && (
                                    <span className="inline-flex items-center gap-1 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-0.5 text-[12px] font-semibold text-[#047857]">
                                      <svg
                                        viewBox="0 0 14 14"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth={2}
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        className="h-3 w-3"
                                        aria-hidden="true"
                                      >
                                        <line x1="7" y1="11" x2="7" y2="3" />
                                        <polyline points="3.5 6.5 7 3 10.5 6.5" />
                                      </svg>
                                      +{item.balanceDelta}% cân bằng
                                    </span>
                                  )}

                                {item.alreadyInOtherTeamName && (
                                  <span className="rounded-full border border-[#CBD5E1] bg-[#F1F5F9] px-2.5 py-0.5 text-[12px] font-medium text-[#475569]">
                                    Đã thuộc đội {item.alreadyInOtherTeamName}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Invite Action Button */}
                          <div className="flex shrink-0 sm:flex-col sm:items-end">
                            <button
                              type="button"
                              disabled={disabled}
                              aria-label={`Mời ${c.name} vào đội ${team.name}`}
                              onClick={() => handleInvite(c)}
                              className={
                                disabled
                                  ? "inline-flex w-full cursor-not-allowed items-center justify-center gap-1.5 rounded-[7px] border border-[#E2E8F0] bg-[#F1F5F9] px-4 py-2.5 text-[14px] font-medium text-[#52596E] sm:w-auto"
                                  : isRecommended
                                    ? "btn-cobalt w-full sm:w-auto"
                                    : "btn-light-outline w-full sm:w-auto"
                              }
                            >
                              {!disabled && busyId !== c.id && (
                                <svg
                                  viewBox="0 0 16 16"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth={1.8}
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  className="h-4 w-4"
                                  aria-hidden="true"
                                >
                                  <line x1="8" y1="3.5" x2="8" y2="12.5" />
                                  <line x1="3.5" y1="8" x2="12.5" y2="8" />
                                </svg>
                              )}
                              <span>
                                {blockedByOtherTeam
                                  ? "Đã có đội"
                                  : isFull
                                    ? "Đội đã đầy"
                                    : busyId === c.id
                                      ? "Đang thêm..."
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
    </div>
  );
}
