"use client";

import { type FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import {
  computeJudgeMetrics,
  getJudgeLoadMap,
  hasConflictOfInterest,
  shortSchoolLabel,
} from "@/lib/judge-balancer";
import {
  HACK_TRACKS,
  INITIAL_COMPETITIONS,
  TRACK_MAP,
  UNIVERSITIES_LIST,
} from "@/lib/mock-data";
import { useOrganizerSummary } from "@/lib/store";
import {
  AlertStatus,
  CloneAlert,
  Judge,
  TrackId,
  TrackSubmission,
} from "@/lib/types";

const HOSTED_COMPETITIONS = INITIAL_COMPETITIONS.filter(
  (c) => c.hostMode === "hosted"
);

const TRACK_BADGE: Record<TrackId, string> = {
  "ai-tech": "border-[#C7D2FE] bg-[#EEF2FF] text-[#3350C8]",
  edtech: "border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]",
  fintech: "border-[#FDE68A] bg-[#FEF3C7] text-[#92400E]",
  "social-impact": "border-[#E9D5FF] bg-[#F3E8FF] text-[#7E22CE]",
};

function formatIsoTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[parts.length - 2][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

export default function OrganizerPage() {
  const { refreshSummary } = useOrganizerSummary();

  const [authState, setAuthState] = useState<
    "loading" | "unauthenticated" | "authenticated"
  >("loading");
  const [passcode, setPasscode] = useState("");
  const [showPasscode, setShowPasscode] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  const [judges, setJudges] = useState<Judge[]>([]);
  const [submissions, setSubmissions] = useState<TrackSubmission[]>([]);
  const [cloneAlerts, setCloneAlerts] = useState<CloneAlert[]>([]);
  const [activeSessions, setActiveSessions] = useState(0);
  const [demoToolsEnabled, setDemoToolsEnabled] = useState(true);

  const [tab, setTab] = useState<"judging" | "ip">("judging");
  const [compFilter, setCompFilter] = useState<string>("hack-at-hustly-2026");
  const [trackFilter, setTrackFilter] = useState<"all" | TrackId>("all");
  const [simTrack, setSimTrack] = useState<TrackId>("ai-tech");
  const [simUni, setSimUni] = useState(UNIVERSITIES_LIST[0]);
  const [confirmReset, setConfirmReset] = useState(false);
  const [fillBackupsBusy, setFillBackupsBusy] = useState(false);
  const [reopenAlertId, setReopenAlertId] = useState<string | null>(null);

  const [notice, setNotice] = useState<{
    kind: "ok" | "err";
    text: string;
  } | null>(null);
  const [rowError, setRowError] = useState<{
    subId: string;
    text: string;
  } | null>(null);

  const loadDashboard = useCallback(async () => {
    try {
      const res = await fetch("/api/organizer/dashboard", {
        cache: "no-store",
      });
      if (res.status === 401) {
        setAuthState("unauthenticated");
        return;
      }
      if (!res.ok) {
        setNotice({ kind: "err", text: "Không tải được dữ liệu BTC." });
        return;
      }
      const data = (await res.json()) as {
        judges: Judge[];
        submissions: TrackSubmission[];
        cloneAlerts: CloneAlert[];
        activeSessionCount: number;
        demoToolsEnabled: boolean;
      };
      setJudges(data.judges);
      setSubmissions(data.submissions);
      setCloneAlerts(data.cloneAlerts);
      setActiveSessions(data.activeSessionCount);
      setDemoToolsEnabled(data.demoToolsEnabled);
      setAuthState("authenticated");
    } catch {
      setNotice({ kind: "err", text: "Lỗi kết nối máy chủ BTC." });
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    setAuthError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setAuthError(data.error ?? "Đăng nhập thất bại.");
      } else {
        setPasscode("");
        setShowPasscode(false);
        await loadDashboard();
        await refreshSummary();
      }
    } catch {
      setAuthError("Lỗi kết nối máy chủ xác thực.");
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setAuthState("unauthenticated");
    setJudges([]);
    setSubmissions([]);
    setCloneAlerts([]);
    await refreshSummary();
  };

  const scopedSubmissions = useMemo(
    () =>
      compFilter === "all"
        ? submissions
        : submissions.filter((s) => s.competitionId === compFilter),
    [submissions, compFilter]
  );

  const visibleSubmissions = useMemo(
    () =>
      trackFilter === "all"
        ? scopedSubmissions
        : scopedSubmissions.filter((s) => s.trackId === trackFilter),
    [scopedSubmissions, trackFilter]
  );

  const scopedAlerts = useMemo(
    () =>
      compFilter === "all"
        ? cloneAlerts
        : cloneAlerts.filter((a) => a.competitionId === compFilter),
    [cloneAlerts, compFilter]
  );

  const metrics = useMemo(
    () => computeJudgeMetrics(judges, scopedSubmissions),
    [judges, scopedSubmissions]
  );
  const loadMap = useMemo(
    () => getJudgeLoadMap(judges, scopedSubmissions),
    [judges, scopedSubmissions]
  );

  const pendingIpCount = cloneAlerts.filter(
    (a) => a.status === "PENDING"
  ).length;

  const scopedPendingCount = scopedAlerts.filter(
    (a) => a.status === "PENDING"
  ).length;
  const scopedBlockedCount = scopedAlerts.filter(
    (a) => a.status === "BLOCKED_CONFIRMED" || a.decision === "BLOCKED"
  ).length;
  const scopedApprovedCount = scopedAlerts.filter(
    (a) => a.status === "APPROVED_SHARED_WIFI"
  ).length;

  const handleSimAdd = async () => {
    setRowError(null);
    try {
      const res = await fetch("/api/organizer/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          competitionId:
            compFilter === "all" ? "hack-at-hustly-2026" : compFilter,
          trackId: simTrack,
          university: simUni,
        }),
      });
      const data = (await res.json()) as {
        created?: TrackSubmission;
        submissions?: TrackSubmission[];
        error?: string;
      };
      if (!res.ok || !data.submissions || !data.created) {
        setNotice({
          kind: "err",
          text: data.error ?? "Không thể thêm bài thử.",
        });
      } else {
        setSubmissions(data.submissions);
        setNotice({
          kind: "ok",
          text: `Đã nhận ${data.created.id} (${TRACK_MAP[simTrack].shortLabel}): ${data.created.assignmentNoteVi}`,
        });
      }
    } catch {
      setNotice({ kind: "err", text: "Lỗi kết nối máy chủ BTC." });
    }
  };

  const handleRebalance = async (resetLocks: boolean) => {
    setRowError(null);
    try {
      const res = await fetch("/api/organizer/judges/rebalance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ competitionId: compFilter, resetLocks }),
      });
      const data = (await res.json()) as {
        submissions?: TrackSubmission[];
        error?: string;
      };
      if (!res.ok || !data.submissions) {
        setNotice({
          kind: "err",
          text: data.error ?? "Không thể chia đều lại.",
        });
      } else {
        setSubmissions(data.submissions);
        setNotice({
          kind: "ok",
          text: resetLocks
            ? "Đã chia đều lại toàn bộ bài chấm (bao gồm các ca từng chỉnh tay)."
            : "Đã chia đều lại bài chấm theo Track (giữ nguyên các phân công đã khóa tay).",
        });
      }
    } catch {
      setNotice({ kind: "err", text: "Lỗi kết nối máy chủ BTC." });
    }
  };

  const handleSwapOrBackup = async (
    subId: string,
    newJudgeId: string,
    oldJudgeId?: string,
    mode: "swap" | "add_backup" = "swap"
  ) => {
    if (!newJudgeId || (mode === "swap" && newJudgeId === oldJudgeId)) return;
    try {
      const res = await fetch("/api/organizer/judges/override", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          submissionId: subId,
          oldJudgeId,
          newJudgeId,
          mode,
        }),
      });
      const data = (await res.json()) as {
        submissions?: TrackSubmission[];
        error?: string;
      };
      if (!res.ok || !data.submissions) {
        setRowError({
          subId,
          text: data.error ?? "Không thể điều chuyển giám khảo.",
        });
      } else {
        setRowError(null);
        setSubmissions(data.submissions);
        setNotice({
          kind: "ok",
          text:
            mode === "add_backup"
              ? `Đã bổ sung giám khảo dự phòng cho bài ${subId}.`
              : `Đã cập nhật và khóa tay giám khảo cho bài ${subId}.`,
        });
      }
    } catch {
      setRowError({
        subId,
        text: "Lỗi kết nối khi điều chuyển giám khảo.",
      });
    }
  };

  const handleFillBackups = async () => {
    setFillBackupsBusy(true);
    setRowError(null);
    try {
      const res = await fetch("/api/organizer/judges/fill-backups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ competitionId: compFilter }),
      });
      const data = (await res.json()) as {
        filledCount?: number;
        remainingUnderstaffed?: number;
        submissions?: TrackSubmission[];
        error?: string;
      };
      if (!res.ok || !data.submissions) {
        setNotice({
          kind: "err",
          text: data.error ?? "Không thể phân bổ giám khảo dự phòng tự động.",
        });
      } else {
        setSubmissions(data.submissions);
        const filled = data.filledCount ?? 0;
        const remaining = data.remainingUnderstaffed ?? 0;
        setNotice({
          kind: filled > 0 ? "ok" : "err",
          text:
            filled > 0
              ? remaining > 0
                ? `Đã phân bổ GK dự phòng tự động cho ${filled} bài (còn ${remaining} bài chưa đủ GK khả dụng).`
                : `Đã phân bổ GK dự phòng tự động cho ${filled} bài — toàn bộ bài nộp đã đủ 2 giám khảo.`
              : "Hiện không còn giám khảo khả dụng (không COI & chưa đầy tải) để phân bổ thêm.",
        });
      }
    } catch {
      setNotice({ kind: "err", text: "Lỗi kết nối máy chủ BTC." });
    } finally {
      setFillBackupsBusy(false);
    }
  };

  const handleResolveAlert = async (
    alertId: string,
    status: AlertStatus,
    confirmReopen = false
  ) => {
    try {
      const res = await fetch(
        `/api/organizer/alerts/${encodeURIComponent(alertId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            confirmReopen ? { status, confirmReopen: true } : { status }
          ),
        }
      );
      const data = (await res.json()) as {
        cloneAlerts?: CloneAlert[];
        activeSessionCount?: number;
        error?: string;
      };
      if (!res.ok || !data.cloneAlerts) {
        setNotice({
          kind: "err",
          text: data.error ?? "Không thể cập nhật cảnh báo.",
        });
      } else {
        setReopenAlertId(null);
        setCloneAlerts(data.cloneAlerts);
        if (typeof data.activeSessionCount === "number") {
          setActiveSessions(data.activeSessionCount);
        }
        setNotice({
          kind: "ok",
          text:
            status === "BLOCKED_CONFIRMED"
              ? `Đã chặn clone ${alertId} và thu hồi phiên đăng ký tạm khỏi hệ thống.`
              : `Đã duyệt Wi-Fi chung hợp lệ cho ${alertId}.`,
        });
        await refreshSummary();
      }
    } catch {
      setNotice({ kind: "err", text: "Lỗi kết nối máy chủ BTC." });
    }
  };

  const handleConfirmReset = async () => {
    try {
      const res = await fetch("/api/organizer/reset", { method: "POST" });
      const data = (await res.json()) as {
        judges?: Judge[];
        submissions?: TrackSubmission[];
        cloneAlerts?: CloneAlert[];
        activeSessionCount?: number;
        error?: string;
      };
      setConfirmReset(false);
      if (!res.ok || !data.submissions) {
        setNotice({
          kind: "err",
          text: data.error ?? "Không thể đặt lại dữ liệu.",
        });
        return;
      }
      setJudges(data.judges ?? []);
      setSubmissions(data.submissions);
      setCloneAlerts(data.cloneAlerts ?? []);
      setActiveSessions(data.activeSessionCount ?? 0);
      setRowError(null);
      setReopenAlertId(null);
      setNotice({
        kind: "ok",
        text: "Đã khôi phục dữ liệu mẫu trên máy chủ.",
      });
      await refreshSummary();
    } catch {
      setConfirmReset(false);
      setNotice({ kind: "err", text: "Lỗi kết nối máy chủ BTC." });
    }
  };

  if (authState === "loading") {
    return (
      <div className="min-h-full bg-[#F8FAFC] px-6 py-24">
        <div className="light-card mx-auto flex max-w-md flex-col items-center gap-3 p-10 text-center">
          <div
            className="h-7 w-7 animate-spin rounded-full border-2 border-[#E2E8F0] border-t-[#3350C8]"
            aria-hidden="true"
          />
          <p className="text-[15px] font-medium text-[#52596E]">
            Đang kiểm tra phiên làm việc BTC...
          </p>
        </div>
      </div>
    );
  }

  if (authState === "unauthenticated") {
    return (
      <div className="min-h-full bg-[#F8FAFC]">
        <section className="dark-surface subhero-sky py-12 text-white">
          <div className="mx-auto max-w-[1160px] px-6">
            <div className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-white/15 bg-white/[0.07] px-3 py-1 text-[12px] font-medium tracking-[0.04em] text-[#DCE2F7]">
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
                <path d="M8 1.8l5 2v3.8c0 3.2-2.1 5.9-5 6.8-2.9-.9-5-3.6-5-6.8V3.8l5-2z" />
              </svg>
              <span>BTC Control Tower</span>
            </div>
            <h1 className="mt-3 text-[34px] font-semibold tracking-tight text-white sm:text-[38px]">
              Điều phối BTC
            </h1>
            <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-[#DCE2F7]">
              Khu vực bảo vệ bằng phiên đăng nhập HttpOnly dành riêng cho Ban tổ
              chức (bảo mật thông tin IP thí sinh và phân công giám khảo).
            </p>
          </div>
        </section>

        <div className="mx-auto max-w-[448px] px-6 py-14">
          <form
            onSubmit={handleLogin}
            className="light-card overflow-hidden shadow-[0_1px_2px_rgba(11,15,28,0.04),0_14px_34px_-22px_rgba(15,28,86,0.22)]"
          >
            <div className="border-b border-[#EAEDF4] bg-[#FAFBFF] px-7 py-6">
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[12px] bg-[#EEF2FF] text-[#3350C8] ring-1 ring-[#3350C8]/15">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.8}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-6 w-6"
                    aria-hidden="true"
                  >
                    <path d="M12 2.5l7.5 3v5.5c0 4.8-3.2 8.9-7.5 10.5C7.7 19.9 4.5 15.8 4.5 11V5.5l7.5-3z" />
                    <rect x="9" y="10.5" width="6" height="4.8" rx="1" />
                    <path d="M10.2 10.5V9a1.8 1.8 0 0 1 3.6 0v1.5" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-[20px] font-semibold text-[#0B0F1C]">
                    Đăng nhập quyền BTC
                  </h2>
                  <p className="mt-0.5 text-[13px] text-[#52596E]">
                    Xác thực phiên quản trị bằng cookie HMAC bảo mật
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-5 p-7">
              <p className="text-[14px] leading-relaxed text-[#52596E]">
                Nhập mã truy cập BTC được cấu hình trên máy chủ để mở bảng chia
                bài chấm chéo theo Track và duyệt cảnh báo IP chống clone.
              </p>

              <div>
                <label
                  htmlFor="org-passcode"
                  className="block text-[13px] font-semibold text-[#334155]"
                >
                  Mã truy cập BTC
                </label>
                <div className="relative mt-1.5">
                  <svg
                    viewBox="0 0 20 20"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.75}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
                    aria-hidden="true"
                  >
                    <circle cx="7.5" cy="10" r="3.5" />
                    <path d="M11 10h6.5" />
                    <path d="M15 10v2.5" />
                    <path d="M17.5 10v2" />
                  </svg>
                  <input
                    id="org-passcode"
                    type={showPasscode ? "text" : "password"}
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value)}
                    required
                    autoComplete="current-password"
                    placeholder="Nhập mã truy cập BTC được cấu hình trên máy chủ"
                    className="field-input pl-9 pr-11"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasscode((prev) => !prev)}
                    aria-label={
                      showPasscode ? "Ẩn mã truy cập" : "Hiện mã truy cập"
                    }
                    aria-pressed={showPasscode}
                    className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-[#52596E] transition-colors hover:bg-[#F1F5F9] hover:text-[#0B0F1C]"
                  >
                    {showPasscode ? (
                      <svg
                        viewBox="0 0 20 20"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={1.75}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="h-4 w-4"
                        aria-hidden="true"
                      >
                        <path d="M3 3l14 14" />
                        <path d="M8.5 8.6a2.3 2.3 0 0 0 3 3" />
                        <path d="M6.4 6.5C4.5 7.6 3.2 9.2 2.5 10c1.4 2.3 4.2 4.5 7.5 4.5 1.3 0 2.5-.3 3.6-.9" />
                        <path d="M10 5.5c3.3 0 6.1 2.2 7.5 4.5-.5.8-1.2 1.7-2.2 2.5" />
                      </svg>
                    ) : (
                      <svg
                        viewBox="0 0 20 20"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={1.75}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="h-4 w-4"
                        aria-hidden="true"
                      >
                        <path d="M2.5 10c1.4-2.4 4.2-4.5 7.5-4.5s6.1 2.1 7.5 4.5c-1.4 2.4-4.2 4.5-7.5 4.5S3.9 12.4 2.5 10z" />
                        <circle cx="10" cy="10" r="2.3" />
                      </svg>
                    )}
                  </button>
                </div>
                <p className="mt-2 text-[12px] text-[#52596E]">
                  Mã truy cập được xác thực trực tiếp trên máy chủ qua biến môi
                  trường và lưu phiên bằng cookie HttpOnly đã ký HMAC.
                </p>
              </div>

              {authError && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-[8px] border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-[13px] font-medium text-[#991B1B]"
                >
                  <svg
                    viewBox="0 0 20 20"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]"
                    aria-hidden="true"
                  >
                    <circle cx="10" cy="10" r="8" />
                    <line x1="10" y1="6.5" x2="10" y2="10.5" />
                    <circle cx="10" cy="13.5" r="0.6" fill="currentColor" />
                  </svg>
                  <span>{authError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={authBusy}
                className="btn-cobalt w-full py-2.5 disabled:opacity-60"
              >
                {authBusy ? "Đang xác thực..." : "Đăng nhập BTC"}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-[#F8FAFC]">
      {/* Elevated Deep-Navy Control Tower Header & KPI Tiles */}
      <section className="dark-surface subhero-sky py-11 text-white">
        <div className="mx-auto max-w-[1160px] px-6">
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-white/15 bg-white/[0.07] px-3 py-1 text-[12px] font-medium tracking-[0.04em] text-[#DCE2F7]">
                <span
                  className="h-2 w-2 rounded-full bg-[#34D399]"
                  aria-hidden="true"
                />
                <span>BTC Control Tower · Đã xác thực</span>
              </div>
              <h1 className="mt-3 text-[34px] font-semibold tracking-tight text-white sm:text-[38px]">
                Điều phối BTC
              </h1>
              <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-[#DCE2F7]">
                Phân công chấm chéo theo Track (có giới hạn tải &amp; né COI) và
                duyệt cảnh báo IP chống clone theo thời gian thực.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 lg:shrink-0 lg:flex-nowrap">
              <label htmlFor="org-comp-filter" className="sr-only">
                Chọn sự kiện quản lý
              </label>
              <div className="relative flex items-center">
                <select
                  id="org-comp-filter"
                  value={compFilter}
                  onChange={(e) => {
                    setCompFilter(e.target.value);
                    setTrackFilter("all");
                    setRowError(null);
                  }}
                  style={{
                    appearance: "none",
                    WebkitAppearance: "none",
                    MozAppearance: "none",
                    backgroundImage: "none",
                  }}
                  className="h-[40px] max-w-[230px] appearance-none bg-none truncate rounded-[8px] border border-white/25 bg-[#0D1336] pl-3.5 pr-9 text-[14px] font-medium text-white transition-colors hover:border-white/45"
                >
                  <option value="all">Tất cả sự kiện Hosted</option>
                  {HOSTED_COMPETITIONS.map((c) => (
                    <option key={c.id} value={c.id}>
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
                  className="pointer-events-none absolute right-3 h-3.5 w-3.5 text-[#C7CDE2]"
                  aria-hidden="true"
                >
                  <polyline points="4 6 8 10 12 6" />
                </svg>
              </div>

              {demoToolsEnabled &&
                (confirmReset ? (
                  <div className="flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-[8px] border border-[#F59E0B]/70 bg-[#231B0E] px-3.5 py-2 text-[13px]">
                    <span className="font-medium text-[#FDE68A]">
                      Đặt lại dữ liệu?
                    </span>
                    <button
                      type="button"
                      onClick={handleConfirmReset}
                      className="rounded bg-[#F59E0B] px-2.5 py-0.5 text-[12px] font-semibold text-[#04071A] hover:bg-[#FBBF24]"
                    >
                      Xác nhận
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="text-[12px] font-medium text-[#DCE2F7] hover:text-white"
                    >
                      Hủy
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="btn-outline-on-dark h-[40px] shrink-0 whitespace-nowrap px-3.5 py-0 text-[13px]"
                  >
                    <svg
                      viewBox="0 0 16 16"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={1.75}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-3.5 w-3.5"
                      aria-hidden="true"
                    >
                      <path d="M2.5 8a5.5 5.5 0 0 1 9.5-3.8L13.5 5.7" />
                      <polyline points="13.5 2.5 13.5 5.7 10.3 5.7" />
                      <path d="M13.5 8a5.5 5.5 0 0 1-9.5 3.8L2.5 10.3" />
                      <polyline points="2.5 13.5 2.5 10.3 5.7 10.3" />
                    </svg>
                    <span>Khôi phục mẫu</span>
                  </button>
                ))}

              <button
                type="button"
                onClick={handleLogout}
                className="btn-outline-on-dark h-[40px] shrink-0 whitespace-nowrap px-3.5 py-0 text-[13px]"
              >
                <svg
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.75}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-3.5 w-3.5"
                  aria-hidden="true"
                >
                  <path d="M6 13.5H3.5a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1H6" />
                  <polyline points="10 11 13.5 8 10 5" />
                  <line x1="13.5" y1="8" x2="6" y2="8" />
                </svg>
                <span>Đăng xuất</span>
              </button>
            </div>
          </div>

          {/* 4 Icon-Backed KPI Metric Tiles */}
          <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-3.5 lg:grid-cols-4">
            <div className="glass-dark-card p-3.5 sm:p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-medium leading-snug text-[#D7DEF5] sm:text-[13px]">
                  Bài nộp Hosted
                </span>
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] bg-[#3350C8]/30 text-[#A5B8FF] sm:h-8 sm:w-8">
                  <svg
                    viewBox="0 0 20 20"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.75}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-4 w-4"
                    aria-hidden="true"
                  >
                    <path d="M5 3.5h6.5L15.5 7.5v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-12a1 1 0 0 1 1-1z" />
                    <polyline points="11.5 3.5 11.5 7.5 15.5 7.5" />
                    <line x1="7" y1="11" x2="12.5" y2="11" />
                    <line x1="7" y1="14" x2="11" y2="14" />
                  </svg>
                </span>
              </div>
              <div className="font-display mt-2 text-[24px] font-bold leading-none tracking-tight text-white tabular-nums sm:text-[28px]">
                {metrics.totalSubmissions}
              </div>
              <div className="mt-1.5 text-[11px] text-[#C7CDE2] sm:text-[12px]">
                {metrics.totalAssignments} lượt chấm đang gán
              </div>
            </div>

            <div className="glass-dark-card p-3.5 sm:p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-medium leading-snug text-[#D7DEF5] sm:text-[13px]">
                  Độ lệch tải GK
                </span>
                <span
                  className={
                    metrics.loadSpread <= 1
                      ? "flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] bg-[#059669]/25 text-[#6EE7B7] sm:h-8 sm:w-8"
                      : "flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] bg-[#D97706]/25 text-[#FCD34D] sm:h-8 sm:w-8"
                  }
                >
                  <svg
                    viewBox="0 0 20 20"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.75}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-4 w-4"
                    aria-hidden="true"
                  >
                    <line x1="10" y1="3.5" x2="10" y2="16.5" />
                    <line x1="4" y1="6.5" x2="16" y2="6.5" />
                    <path d="M4 6.5L2.5 11h3L4 6.5z" />
                    <path d="M16 6.5L14.5 11h3L16 6.5z" />
                    <line x1="7" y1="16.5" x2="13" y2="16.5" />
                  </svg>
                </span>
              </div>
              <div className="font-display mt-2 text-[24px] font-bold leading-none tracking-tight text-white tabular-nums sm:text-[28px]">
                ±{metrics.loadSpread} bài
              </div>
              <div className="mt-1.5 text-[11px] text-[#C7CDE2] sm:text-[12px]">
                Tải từ {metrics.minLoad} đến {metrics.maxLoad} bài/GK
              </div>
            </div>

            <div className="glass-dark-card p-3.5 sm:p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-medium leading-snug text-[#D7DEF5] sm:text-[13px]">
                  COI đã tự né
                </span>
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] bg-[#7E22CE]/30 text-[#D8B4FE] sm:h-8 sm:w-8">
                  <svg
                    viewBox="0 0 20 20"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.75}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-4 w-4"
                    aria-hidden="true"
                  >
                    <path d="M10 2.5l6 2.4v4.6c0 3.7-2.5 6.8-6 8-3.5-1.2-6-4.3-6-8V4.9l6-2.4z" />
                    <polyline points="7.3 10.2 9.2 12.1 13 8.2" />
                  </svg>
                </span>
              </div>
              <div className="font-display mt-2 text-[24px] font-bold leading-none tracking-tight text-white tabular-nums sm:text-[28px]">
                {metrics.totalCoiAvoided}
              </div>
              <div className="mt-1.5 text-[11px] text-[#C7CDE2] sm:text-[12px]">
                Xung đột trường &amp; Mentor
              </div>
            </div>

            <div className="glass-dark-card p-3.5 sm:p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-medium leading-snug text-[#D7DEF5] sm:text-[13px]">
                  Wi-Fi chờ duyệt
                </span>
                <span
                  className={
                    pendingIpCount > 0
                      ? "flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] bg-[#D97706]/30 text-[#FCD34D] sm:h-8 sm:w-8"
                      : "flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] bg-[#059669]/25 text-[#6EE7B7] sm:h-8 sm:w-8"
                  }
                >
                  <svg
                    viewBox="0 0 20 20"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.75}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-4 w-4"
                    aria-hidden="true"
                  >
                    <path d="M3 8.2a10 10 0 0 1 14 0" />
                    <path d="M5.8 11a6.2 6.2 0 0 1 8.4 0" />
                    <path d="M8.5 13.7a2.4 2.4 0 0 1 3 0" />
                    <circle cx="10" cy="16" r="0.8" fill="currentColor" />
                  </svg>
                </span>
              </div>
              <div className="mt-2 flex items-baseline gap-1.5 leading-none tabular-nums">
                <span className="font-display text-[24px] font-bold tracking-tight text-white sm:text-[28px]">
                  {pendingIpCount}
                </span>
                <span className="text-[13px] font-normal text-[#C7CDE2] sm:text-[14px]">
                  / {activeSessions} phiên IP
                </span>
              </div>
              <div className="mt-1.5 text-[11px] text-[#C7CDE2] sm:text-[12px]">
                {pendingIpCount > 0
                  ? "Có ca Wi-Fi chung cần duyệt"
                  : "Không có ca tồn đọng"}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Light Workspace Canvas */}
      <div className="mx-auto max-w-[1160px] px-6 py-9">
        {/* WAI-ARIA Tablist Navigation */}
        <div
          role="tablist"
          aria-label="Khu vực điều phối BTC"
          className="flex flex-wrap gap-6 border-b border-[#E2E8F0] text-[15px]"
        >
          <button
            id="org-tab-judging"
            type="button"
            role="tab"
            aria-selected={tab === "judging"}
            aria-controls="org-panel-judging"
            onClick={() => {
              setTab("judging");
              setNotice(null);
            }}
            className={
              tab === "judging"
                ? "inline-flex items-center gap-2 border-b-2 border-[#3350C8] pb-3.5 font-semibold text-[#3350C8]"
                : "inline-flex items-center gap-2 border-b-2 border-transparent pb-3.5 font-medium text-[#52596E] transition-colors hover:text-[#0B0F1C]"
            }
          >
            <svg
              viewBox="0 0 18 18"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.75}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4"
              aria-hidden="true"
            >
              <rect x="2.5" y="2.5" width="5.5" height="5.5" rx="1" />
              <rect x="10" y="2.5" width="5.5" height="5.5" rx="1" />
              <rect x="2.5" y="10" width="5.5" height="5.5" rx="1" />
              <rect x="10" y="10" width="5.5" height="5.5" rx="1" />
            </svg>
            <span>Chia bài theo Track</span>
            <span
              className={
                tab === "judging"
                  ? "rounded-full bg-[#EEF2FF] px-2 py-0.5 font-mono text-[12px] font-semibold text-[#3350C8]"
                  : "rounded-full bg-[#EEF1F7] px-2 py-0.5 font-mono text-[12px] font-medium text-[#52596E]"
              }
            >
              {scopedSubmissions.length}
            </span>
          </button>

          <button
            id="org-tab-ip"
            type="button"
            role="tab"
            aria-selected={tab === "ip"}
            aria-controls="org-panel-ip"
            onClick={() => {
              setTab("ip");
              setNotice(null);
              setRowError(null);
            }}
            className={
              tab === "ip"
                ? "inline-flex items-center gap-2 border-b-2 border-[#3350C8] pb-3.5 font-semibold text-[#3350C8]"
                : "inline-flex items-center gap-2 border-b-2 border-transparent pb-3.5 font-medium text-[#52596E] transition-colors hover:text-[#0B0F1C]"
            }
          >
            <svg
              viewBox="0 0 18 18"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.75}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4"
              aria-hidden="true"
            >
              <path d="M9 2.2l5.5 2.2v4.1c0 3.4-2.3 6.2-5.5 7.3-3.2-1.1-5.5-3.9-5.5-7.3V4.4L9 2.2z" />
              <line x1="9" y1="6.5" x2="9" y2="9.6" />
              <circle cx="9" cy="12" r="0.6" fill="currentColor" />
            </svg>
            <span>Kiểm soát IP &amp; Clone</span>
            {pendingIpCount > 0 && (
              <span className="rounded-full border border-[#FDE68A] bg-[#FEF3C7] px-2.5 py-0.5 text-[12px] font-semibold text-[#92400E]">
                {pendingIpCount} chờ duyệt
              </span>
            )}
          </button>
        </div>

        {/* Status / Alert Notice Banner */}
        {notice && (
          <div
            role={notice.kind === "err" ? "alert" : "status"}
            className={
              notice.kind === "ok"
                ? "mt-6 flex items-center justify-between gap-4 rounded-[10px] border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-3 text-[14px] text-[#065F46] shadow-sm"
                : "mt-6 flex items-center justify-between gap-4 rounded-[10px] border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-[14px] text-[#991B1B] shadow-sm"
            }
          >
            <div className="flex items-center gap-2.5">
              {notice.kind === "ok" ? (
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
              <span className="font-medium">{notice.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="shrink-0 font-semibold underline underline-offset-2 hover:opacity-80"
            >
              Đóng
            </button>
          </div>
        )}

        {/* TAB 1: TRACK JUDGE BALANCER */}
        {tab === "judging" && (
          <div
            id="org-panel-judging"
            role="tabpanel"
            aria-labelledby="org-tab-judging"
            className="mt-7 space-y-9"
          >
            {/* Demo Simulator & Rebalance Action Toolbar */}
            {demoToolsEnabled && (
              <div className="light-card flex flex-col justify-between gap-4 p-4 shadow-[0_1px_2px_rgba(11,15,28,0.04)] lg:flex-row lg:items-center lg:px-5">
                <div className="flex flex-wrap items-center gap-2.5 text-[14px]">
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-[#F1F5F9] px-2.5 py-1 text-[12px] font-semibold uppercase tracking-[0.04em] text-[#52596E]">
                    <svg
                      viewBox="0 0 16 16"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={1.75}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-3.5 w-3.5 text-[#3350C8]"
                      aria-hidden="true"
                    >
                      <polygon points="5 3 13 8 5 13 5 3" />
                    </svg>
                    Mô phỏng
                  </span>
                  <select
                    value={simTrack}
                    onChange={(e) => setSimTrack(e.target.value as TrackId)}
                    className="field-input w-auto py-2 text-[13px]"
                    aria-label="Chọn Track nộp thử"
                  >
                    {HACK_TRACKS.map((t) => (
                      <option key={t.id} value={t.id}>
                        Track: {t.shortLabel}
                      </option>
                    ))}
                  </select>
                  <select
                    value={simUni}
                    onChange={(e) => setSimUni(e.target.value)}
                    className="field-input w-auto py-2 text-[13px]"
                    aria-label="Chọn trường đội nộp thử"
                  >
                    {UNIVERSITIES_LIST.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleSimAdd}
                    className="btn-cobalt py-2 text-[13px]"
                  >
                    + Nộp thử 1 bài
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-[#EAEDF4] pt-3 lg:border-t-0 lg:pt-0">
                  <button
                    type="button"
                    onClick={() => handleRebalance(false)}
                    className="btn-light-outline py-2 text-[13px]"
                  >
                    <svg
                      viewBox="0 0 16 16"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={1.75}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-3.5 w-3.5 text-[#3350C8]"
                      aria-hidden="true"
                    >
                      <polyline points="11 2.5 13.5 5 11 7.5" />
                      <path d="M2.5 5h11" />
                      <polyline points="5 13.5 2.5 11 5 8.5" />
                      <path d="M13.5 11h-11" />
                    </svg>
                    <span>Chia đều lại (giữ khóa tay)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRebalance(true)}
                    className="btn-light-outline py-2 text-[13px] text-[#52596E]"
                  >
                    Chia lại tất cả
                  </button>
                </div>
              </div>
            )}

            {/* Judge Workload Cards Grid */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <h2 className="text-[18px] font-semibold text-[#0B0F1C]">
                    Tải chấm của Hội đồng Giám khảo
                  </h2>
                  <span className="rounded-full bg-[#EEF2FF] px-2.5 py-0.5 font-mono text-[12px] font-semibold text-[#3350C8]">
                    {judges.length}
                  </span>
                </div>
                <div className="flex items-center gap-4 text-[12px] text-[#52596E]">
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="h-2 w-2 rounded-full bg-[#3350C8]"
                      aria-hidden="true"
                    />
                    Khả dụng
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="h-2 w-2 rounded-full bg-[#DC2626]"
                      aria-hidden="true"
                    />
                    Đạt trần tải
                  </span>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4">
                {judges.map((j) => {
                  const count = loadMap[j.id] ?? 0;
                  const atCapacity = count >= j.maxCapacity;
                  const pct = Math.min(
                    100,
                    Math.round((count / j.maxCapacity) * 100)
                  );
                  const assigned = scopedSubmissions.filter((s) =>
                    s.assignedJudgeIds.includes(j.id)
                  );
                  const initials = j.initials || getInitials(j.name);

                  return (
                    <div
                      key={j.id}
                      className={
                        atCapacity
                          ? "rounded-[12px] border border-[#FECACA] bg-white p-4 shadow-[0_1px_2px_rgba(11,15,28,0.04)]"
                          : "light-card p-4 shadow-[0_1px_2px_rgba(11,15,28,0.04)] transition-colors hover:border-[#CBD5E1]"
                      }
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 items-start gap-2.5">
                          <div
                            className={
                              atCapacity
                                ? "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FEE2E2] text-[12px] font-bold text-[#B91C1C] ring-1 ring-[#FCA5A5]"
                                : "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EEF2FF] text-[12px] font-bold text-[#3350C8] ring-1 ring-[#C7D2FE]"
                            }
                            aria-hidden="true"
                          >
                            {initials}
                          </div>
                          <div className="min-w-0">
                            <div className="text-[14px] font-semibold leading-snug text-[#0B0F1C]">
                              {j.name}
                            </div>
                            <div className="mt-0.5 text-[12px] leading-snug text-[#52596E]">
                              {j.organization} ·{" "}
                              {shortSchoolLabel(j.affiliationUniversity)}
                            </div>
                          </div>
                        </div>

                        <span
                          className={
                            atCapacity
                              ? "shrink-0 rounded-full border border-[#FECACA] bg-[#FEE2E2] px-2 py-0.5 font-mono text-[12px] font-semibold text-[#B91C1C] tabular-nums"
                              : "shrink-0 rounded-full border border-[#C7D2FE] bg-[#EEF2FF] px-2 py-0.5 font-mono text-[12px] font-semibold text-[#3350C8] tabular-nums"
                          }
                        >
                          {count}/{j.maxCapacity}
                        </span>
                      </div>

                      {/* Track Tags */}
                      <div className="mt-3.5 flex flex-wrap gap-1.5">
                        {j.tracks.map((tr) => (
                          <span
                            key={tr}
                            className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${TRACK_BADGE[tr]}`}
                          >
                            {TRACK_MAP[tr].shortLabel}
                          </span>
                        ))}
                      </div>

                      {/* Smooth Capacity Progress Bar */}
                      <div
                        role="progressbar"
                        aria-label={`Tải chấm của giám khảo ${j.name}`}
                        aria-valuenow={pct}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        className="mt-3.5 h-2 overflow-hidden rounded-full bg-[#E8ECF4]"
                      >
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: atCapacity ? "#DC2626" : "#3350C8",
                          }}
                        />
                      </div>

                      {/* Compact Assigned Submission ID Chips */}
                      <div className="mt-3.5 flex flex-wrap gap-1.5">
                        {assigned.length > 0 ? (
                          assigned.map((a) => (
                            <span
                              key={a.id}
                              className="rounded border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 font-mono text-[11px] font-medium text-[#334155]"
                            >
                              {a.id}
                            </span>
                          ))
                        ) : (
                          <span className="text-[12px] text-[#52596E]">
                            Chưa có bài phân công
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Submissions Assignment Table */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-[18px] font-semibold text-[#0B0F1C]">
                    Phân công chấm chéo (2 giám khảo / bài)
                  </h2>
                </div>

                <div className="flex flex-wrap gap-1.5 text-[13px]">
                  <button
                    type="button"
                    aria-pressed={trackFilter === "all"}
                    onClick={() => setTrackFilter("all")}
                    className={
                      trackFilter === "all"
                        ? "rounded-[7px] bg-[#0B0F1C] px-3 py-1.5 font-semibold text-white shadow-sm"
                        : "rounded-[7px] border border-[#D8DCE8] bg-white px-3 py-1.5 font-medium text-[#52596E] transition-colors hover:border-[#3350C8]/50 hover:text-[#0B0F1C]"
                    }
                  >
                    Tất cả ({scopedSubmissions.length})
                  </button>
                  {HACK_TRACKS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      aria-pressed={trackFilter === t.id}
                      onClick={() => setTrackFilter(t.id)}
                      className={
                        trackFilter === t.id
                          ? "rounded-[7px] bg-[#0B0F1C] px-3 py-1.5 font-semibold text-white shadow-sm"
                          : "rounded-[7px] border border-[#D8DCE8] bg-white px-3 py-1.5 font-medium text-[#52596E] transition-colors hover:border-[#3350C8]/50 hover:text-[#0B0F1C]"
                      }
                    >
                      {t.shortLabel} ({metrics.perTrackCounts[t.id]})
                    </button>
                  ))}
                </div>
              </div>

              {metrics.understaffedCount > 0 && (
                <div className="mt-3.5 flex flex-col justify-between gap-3 rounded-[10px] border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 sm:flex-row sm:items-center">
                  <div className="flex items-start gap-2.5 text-[13px] font-medium text-[#92400E]">
                    <svg
                      viewBox="0 0 20 20"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={1.9}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]"
                      aria-hidden="true"
                    >
                      <path d="M10 3L2.6 16.2a1 1 0 0 0 .86 1.5h13.08a1 1 0 0 0 .86-1.5L10 3z" />
                      <line x1="10" y1="8.2" x2="10" y2="12" />
                      <circle cx="10" cy="14.5" r="0.6" fill="currentColor" />
                    </svg>
                    <span>
                      <strong>{metrics.understaffedCount} bài</strong> đang thiếu
                      giám khảo trong Track (do COI hoặc đầy tải) — có thể chọn
                      thủ công ở cột dự phòng hoặc để hệ thống bù chéo Track tự
                      động.
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={fillBackupsBusy}
                    onClick={() => void handleFillBackups()}
                    className="btn-cobalt shrink-0 whitespace-nowrap py-2 text-[13px] disabled:opacity-60"
                  >
                    {fillBackupsBusy
                      ? "Đang phân bổ..."
                      : "Phân bổ GK dự phòng tự động"}
                  </button>
                </div>
              )}

              {visibleSubmissions.length === 0 ? (
                <div className="light-card mt-4 p-12 text-center">
                  <p className="text-[15px] font-semibold text-[#0B0F1C]">
                    Chưa có bài nộp nào cho bộ lọc này
                  </p>
                  <button
                    type="button"
                    onClick={() => setTrackFilter("all")}
                    className="btn-light-outline mt-4"
                  >
                    Xem tất cả Track
                  </button>
                </div>
              ) : (
                <div className="light-card mt-4 overflow-x-auto shadow-[0_1px_2px_rgba(11,15,28,0.04)]">
                  <table className="w-full min-w-[820px] text-left text-[14px]">
                    <thead>
                      <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[12px] uppercase tracking-[0.04em] text-[#52596E]">
                        <th className="px-5 py-3.5 font-semibold">
                          Đội &amp; Dự án
                        </th>
                        <th className="px-5 py-3.5 font-semibold">Track</th>
                        <th className="px-5 py-3.5 font-semibold">
                          2 Giám khảo
                        </th>
                        <th className="px-5 py-3.5 font-semibold">
                          Kiểm tra COI
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EAEDF4] bg-white">
                      {visibleSubmissions.map((sub) => {
                        const compTitle =
                          INITIAL_COMPETITIONS.find(
                            (c) => c.id === sub.competitionId
                          )?.title ?? sub.competitionId;
                        const pool = judges.filter((j) =>
                          j.tracks.includes(sub.trackId)
                        );
                        const backupPool = judges.filter((j) => {
                          if (sub.assignedJudgeIds.includes(j.id)) return false;
                          if ((loadMap[j.id] ?? 0) >= j.maxCapacity)
                            return false;
                          return !hasConflictOfInterest(
                            j,
                            sub.teamId,
                            sub.university,
                            sub.memberUniversityIds
                          ).hasCoi;
                        });

                        return (
                          <tr
                            key={sub.id}
                            className="align-top transition-colors hover:bg-[#FAFBFF]"
                          >
                            <td className="px-5 py-4">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="rounded bg-[#EEF2FF] px-2 py-0.5 font-mono text-[12px] font-semibold text-[#3350C8]">
                                  {sub.id}
                                </span>
                                <span className="text-[15px] font-semibold text-[#0B0F1C]">
                                  {sub.teamName}
                                </span>
                                <span className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-medium text-[#52596E]">
                                  {compTitle}
                                </span>
                                {sub.isManualLocked && (
                                  <span className="inline-flex items-center gap-1 rounded-full border border-[#FDE68A] bg-[#FEF3C7] px-2 py-0.5 text-[11px] font-semibold text-[#92400E]">
                                    <svg
                                      viewBox="0 0 14 14"
                                      fill="none"
                                      stroke="currentColor"
                                      strokeWidth={1.7}
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      className="h-3 w-3"
                                      aria-hidden="true"
                                    >
                                      <rect
                                        x="3"
                                        y="6.2"
                                        width="8"
                                        height="5.8"
                                        rx="1.2"
                                      />
                                      <path d="M4.8 6.2V4.7a2.2 2.2 0 0 1 4.4 0v1.5" />
                                    </svg>
                                    Khóa tay
                                  </span>
                                )}
                              </div>
                              <div className="mt-1 text-[14px] font-medium text-[#1E293B]">
                                {sub.projectTitle}
                              </div>
                              <div className="mt-1 flex flex-wrap items-center gap-x-2 text-[12px] text-[#52596E]">
                                <span>{sub.university}</span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono">
                                  {formatIsoTime(sub.submittedAt)}
                                </span>
                              </div>
                            </td>

                            <td className="px-5 py-4">
                              <span
                                className={`inline-block whitespace-nowrap rounded-md border px-2.5 py-1 text-[12px] font-semibold ${TRACK_BADGE[sub.trackId]}`}
                              >
                                {TRACK_MAP[sub.trackId].shortLabel}
                              </span>
                            </td>

                            <td className="px-5 py-4">
                              <div className="space-y-2">
                                {sub.assignedJudgeIds.map((jid, i) => {
                                  const selectedOutsidePool = !pool.some(
                                    (pj) => pj.id === jid
                                  )
                                    ? judges.find((j) => j.id === jid)
                                    : undefined;

                                  return (
                                    <div
                                      key={`${sub.id}-${i}`}
                                      className="flex items-center gap-2"
                                    >
                                      <span
                                        className="w-7 shrink-0 font-mono text-[11px] font-semibold text-[#52596E]"
                                        aria-hidden="true"
                                      >
                                        GK{i + 1}
                                      </span>
                                      <select
                                        value={jid}
                                        onChange={(e) =>
                                          handleSwapOrBackup(
                                            sub.id,
                                            e.target.value,
                                            jid,
                                            "swap"
                                          )
                                        }
                                        className="field-input w-[240px] truncate whitespace-nowrap py-1.5 text-[13px]"
                                        aria-label={`Giám khảo ${i + 1} cho bài ${sub.id}`}
                                      >
                                        {selectedOutsidePool && (
                                          <option
                                            key={selectedOutsidePool.id}
                                            value={selectedOutsidePool.id}
                                          >
                                            {selectedOutsidePool.name} ·{" "}
                                            {shortSchoolLabel(
                                              selectedOutsidePool.affiliationUniversity
                                            )}{" "}
                                            (
                                            {loadMap[selectedOutsidePool.id] ??
                                              0}
                                            /{selectedOutsidePool.maxCapacity})
                                            (Dự phòng)
                                          </option>
                                        )}
                                        {pool.map((pj) => (
                                          <option key={pj.id} value={pj.id}>
                                            {pj.name} ·{" "}
                                            {shortSchoolLabel(
                                              pj.affiliationUniversity
                                            )}{" "}
                                            ({loadMap[pj.id] ?? 0}/
                                            {pj.maxCapacity})
                                          </option>
                                        ))}
                                      </select>
                                    </div>
                                  );
                                })}

                                {/* Backup judge slot when Track hit COI/capacity saturation */}
                                {sub.assignedJudgeIds.length < 2 && (
                                  <div className="flex items-center gap-2">
                                    <span
                                      className="w-7 shrink-0 font-mono text-[11px] font-semibold text-[#B45309]"
                                      aria-hidden="true"
                                    >
                                      DP
                                    </span>
                                    <select
                                      defaultValue=""
                                      onChange={(e) => {
                                        if (e.target.value) {
                                          void handleSwapOrBackup(
                                            sub.id,
                                            e.target.value,
                                            undefined,
                                            "add_backup"
                                          );
                                          e.target.value = "";
                                        }
                                      }}
                                      className="field-input w-[240px] truncate whitespace-nowrap border-[#F59E0B] bg-[#FFFBEB] py-1.5 text-[13px] font-medium text-[#92400E]"
                                      aria-label={`Thêm giám khảo dự phòng cho bài ${sub.id}`}
                                    >
                                      <option value="">
                                        + Thêm giám khảo dự phòng...
                                      </option>
                                      {backupPool.map((bj) => (
                                        <option key={bj.id} value={bj.id}>
                                          {bj.name} ·{" "}
                                          {shortSchoolLabel(
                                            bj.affiliationUniversity
                                          )}{" "}
                                          ({loadMap[bj.id] ?? 0}/
                                          {bj.maxCapacity})
                                        </option>
                                      ))}
                                    </select>
                                  </div>
                                )}

                                {rowError?.subId === sub.id && (
                                  <div
                                    role="alert"
                                    className="flex max-w-[276px] items-start gap-2 rounded-[7px] border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-[12px] font-medium text-[#991B1B]"
                                  >
                                    <svg
                                      viewBox="0 0 16 16"
                                      fill="none"
                                      stroke="currentColor"
                                      strokeWidth={1.9}
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#DC2626]"
                                      aria-hidden="true"
                                    >
                                      <path d="M8 2.2L1.8 13a.8.8 0 0 0 .7 1.2h11a.8.8 0 0 0 .7-1.2L8 2.2z" />
                                      <line x1="8" y1="6.3" x2="8" y2="9.3" />
                                      <circle
                                        cx="8"
                                        cy="11.5"
                                        r="0.5"
                                        fill="currentColor"
                                      />
                                    </svg>
                                    <span>{rowError.text}</span>
                                  </div>
                                )}
                              </div>
                            </td>

                            <td className="px-5 py-4 text-[13px]">
                              {sub.coiAvoidedNames.length > 0 ? (
                                <div className="inline-flex max-w-[230px] items-start gap-1.5 rounded-[8px] border border-[#E9D5FF] bg-[#F3E8FF] px-2.5 py-1.5 font-medium text-[#6B21A8]">
                                  <svg
                                    viewBox="0 0 16 16"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth={1.8}
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#7E22CE]"
                                    aria-hidden="true"
                                  >
                                    <path d="M8 1.8l5 2v3.8c0 3.2-2.1 5.9-5 6.8-2.9-.9-5-3.6-5-6.8V3.8l5-2z" />
                                    <polyline points="5.8 8.2 7.3 9.7 10.4 6.5" />
                                  </svg>
                                  <span className="leading-snug">
                                    Đã né: {sub.coiAvoidedNames.join(", ")}
                                  </span>
                                </div>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-1 font-medium text-[#047857]">
                                  <svg
                                    viewBox="0 0 16 16"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth={1.9}
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    className="h-3.5 w-3.5 text-[#059669]"
                                    aria-hidden="true"
                                  >
                                    <circle cx="8" cy="8" r="6" />
                                    <polyline points="5.5 8.1 7.2 9.8 10.8 6.2" />
                                  </svg>
                                  Hợp lệ
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: IP & DEVICE ANTI-CLONE CONTROL */}
        {tab === "ip" && (
          <div
            id="org-panel-ip"
            role="tabpanel"
            aria-labelledby="org-tab-ip"
            className="mt-7 space-y-5"
          >
            {/* Policy & Queue Summary Banner */}
            <div className="light-card flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[9px] bg-[#EEF2FF] text-[#3350C8]">
                  <svg
                    viewBox="0 0 20 20"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.75}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-5 w-5"
                    aria-hidden="true"
                  >
                    <path d="M10 2.5l6 2.4v4.6c0 3.7-2.5 6.8-6 8-3.5-1.2-6-4.3-6-8V4.9l6-2.4z" />
                    <line x1="10" y1="7.5" x2="10" y2="10.8" />
                    <circle cx="10" cy="13.2" r="0.6" fill="currentColor" />
                  </svg>
                </div>
                <p className="text-[14px] leading-relaxed text-[#52596E]">
                  Các ca trùng{" "}
                  <strong className="font-semibold text-[#0B0F1C]">
                    IP + cùng thiết bị
                  </strong>{" "}
                  hoặc lách email alias đã được chặn cứng tự động. Chỉ các ca{" "}
                  <strong className="font-semibold text-[#0B0F1C]">
                    trùng IP nhưng khác thiết bị
                  </strong>{" "}
                  (Wi-Fi KTX / trường học) mới cần BTC duyệt hoặc thu hồi phiên
                  tạm.
                </p>
              </div>

              <div className="flex shrink-0 flex-wrap gap-2 text-[12px] font-semibold">
                <span className="rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-3 py-1 text-[#92400E]">
                  {scopedPendingCount} chờ duyệt
                </span>
                <span className="rounded-full border border-[#FECACA] bg-[#FEF2F2] px-3 py-1 text-[#B91C1C]">
                  {scopedBlockedCount} đã chặn
                </span>
                <span className="rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-1 text-[#047857]">
                  {scopedApprovedCount} đã duyệt
                </span>
              </div>
            </div>

            {scopedAlerts.length === 0 ? (
              <div className="light-card p-12 text-center text-[15px] text-[#52596E]">
                Chưa có cảnh báo IP nào cho sự kiện này.
              </div>
            ) : (
              <div className="space-y-4">
                {scopedAlerts.map((alert) => {
                  const isSharedWifi = alert.decision === "SHARED_WIFI_REVIEW";
                  const isApproved = alert.status === "APPROVED_SHARED_WIFI";
                  const isBlocked =
                    !isSharedWifi || alert.status === "BLOCKED_CONFIRMED";
                  const sameDevice =
                    alert.deviceLabel === alert.matchedDeviceLabel;

                  const accentBorderClass = isApproved
                    ? "border-l-4 border-l-[#059669]"
                    : isBlocked
                      ? "border-l-4 border-l-[#DC2626]"
                      : "border-l-4 border-l-[#D97706]";

                  return (
                    <article
                      key={alert.id}
                      className={`light-card overflow-hidden p-5 shadow-[0_1px_2px_rgba(11,15,28,0.04)] sm:p-6 ${accentBorderClass}`}
                    >
                      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
                        <div className="min-w-0 flex-1 space-y-3.5">
                          {/* Status Metadata Row */}
                          <div className="flex flex-wrap items-center gap-2 text-[12px]">
                            <span className="rounded bg-[#EEF2FF] px-2 py-0.5 font-mono font-semibold text-[#3350C8]">
                              {alert.id}
                            </span>
                            <span
                              className={
                                !isSharedWifi
                                  ? "rounded-full border border-[#FECACA] bg-[#FEE2E2] px-2.5 py-0.5 font-semibold text-[#B91C1C]"
                                  : "rounded-full border border-[#FDE68A] bg-[#FEF3C7] px-2.5 py-0.5 font-semibold text-[#92400E]"
                              }
                            >
                              {!isSharedWifi
                                ? "Chặn tự động"
                                : "Trùng IP Wi-Fi chung"}
                            </span>
                            <span
                              className={
                                isApproved
                                  ? "rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-0.5 font-semibold text-[#047857]"
                                  : alert.status === "BLOCKED_CONFIRMED"
                                    ? "rounded-full border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-0.5 font-semibold text-[#B91C1C]"
                                    : "rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-0.5 font-semibold text-[#92400E]"
                              }
                            >
                              {alert.status === "PENDING"
                                ? "Chờ duyệt"
                                : alert.status === "BLOCKED_CONFIRMED"
                                  ? "Đã chặn & thu hồi"
                                  : "Đã duyệt Wi-Fi chung"}
                            </span>
                            {alert.attemptsCount && alert.attemptsCount > 1 && (
                              <span className="rounded-full border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-0.5 font-mono font-semibold text-[#B91C1C]">
                                ×{alert.attemptsCount} lần thử
                              </span>
                            )}
                            <span className="font-mono text-[#52596E]">
                              · {formatIsoTime(alert.createdAt)}
                            </span>
                          </div>

                          {/* Suspect Headline */}
                          <div className="text-[16px] font-semibold text-[#0B0F1C]">
                            {alert.suspectName}{" "}
                            <span className="break-all font-mono text-[13px] font-normal text-[#52596E]">
                              ({alert.suspectEmail})
                            </span>{" "}
                            <span
                              className="text-[#52596E]"
                              aria-hidden="true"
                            >
                              →
                            </span>{" "}
                            đội{" "}
                            <span className="text-[#3350C8]">
                              {alert.targetTeamName}
                            </span>
                          </div>

                          {/* Side-by-Side IP / Device Comparison Panel */}
                          <div className="grid gap-3 sm:grid-cols-2">
                            <div className="rounded-[9px] border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-[13px]">
                              <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-[0.04em] text-[#52596E]">
                                <span>Phiên bị gắn cờ</span>
                                <span className="shrink-0 font-mono text-[#0B0F1C]">
                                  {alert.ipAddress}
                                </span>
                              </div>
                              <div className="mt-2 space-y-1 text-[#334155]">
                                <div>
                                  <span className="text-[#52596E]">Mạng: </span>
                                  <strong className="font-medium text-[#0B0F1C]">
                                    {alert.networkLabel}
                                  </strong>
                                </div>
                                <div>
                                  <span className="text-[#52596E]">
                                    Thiết bị:{" "}
                                  </span>
                                  <span className="font-mono text-[12px] font-medium text-[#0B0F1C]">
                                    {alert.deviceLabel}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="rounded-[9px] border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-[13px]">
                              <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-[0.04em] text-[#52596E]">
                                <span>Phiên gốc khớp tín hiệu</span>
                                <span
                                  className={
                                    sameDevice
                                      ? "shrink-0 whitespace-nowrap rounded bg-[#FEE2E2] px-1.5 py-0.5 text-[10px] font-semibold text-[#B91C1C]"
                                      : "shrink-0 whitespace-nowrap rounded bg-[#ECFDF5] px-1.5 py-0.5 text-[10px] font-semibold text-[#047857]"
                                  }
                                >
                                  {sameDevice
                                    ? "Trùng thiết bị"
                                    : "Khác thiết bị"}
                                </span>
                              </div>
                              <div className="mt-2 space-y-1 text-[#334155]">
                                <div>
                                  <span className="text-[#52596E]">
                                    Thí sinh gốc:{" "}
                                  </span>
                                  <strong className="font-medium text-[#0B0F1C]">
                                    {alert.matchedOriginalName}
                                  </strong>{" "}
                                  <span className="text-[#52596E]">
                                    ({alert.matchedOriginalTeam})
                                  </span>
                                </div>
                                <div>
                                  <span className="text-[#52596E]">
                                    Thiết bị gốc:{" "}
                                  </span>
                                  <span className="font-mono text-[12px] font-medium text-[#0B0F1C]">
                                    {alert.matchedDeviceLabel}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>

                          <p className="text-[14px] leading-relaxed text-[#52596E]">
                            {alert.reasonVi}
                          </p>
                        </div>

                        {/* Moderation Actions */}
                        <div className="flex shrink-0 flex-wrap items-center gap-2.5 text-[14px] lg:flex-col lg:items-stretch">
                          {isSharedWifi ? (
                            alert.status === "BLOCKED_CONFIRMED" ? (
                              <>
                                <span className="inline-flex items-center justify-center gap-1.5 rounded-[7px] border border-[#FECACA] bg-[#FEF2F2] px-4 py-2 font-semibold text-[#B91C1C]">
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
                                    <circle cx="8" cy="8" r="6" />
                                    <line x1="3.8" y1="3.8" x2="12.2" y2="12.2" />
                                  </svg>
                                  <span>Đã chặn &amp; thu hồi</span>
                                </span>

                                {reopenAlertId === alert.id ? (
                                  <div className="space-y-2 rounded-[8px] border border-[#FDE68A] bg-[#FFFBEB] p-2.5 text-[12px]">
                                    <div className="font-medium text-[#92400E]">
                                      Mở lại và khôi phục phiên Wi-Fi chung?
                                    </div>
                                    <div className="flex flex-wrap gap-1.5">
                                      <button
                                        type="button"
                                        aria-label={`Xác nhận duyệt Wi-Fi chung cho ${alert.suspectName} (${alert.id})`}
                                        onClick={() =>
                                          void handleResolveAlert(
                                            alert.id,
                                            "APPROVED_SHARED_WIFI",
                                            true
                                          )
                                        }
                                        className="btn-cobalt px-3 py-1.5 text-[12px]"
                                      >
                                        Xác nhận duyệt Wi-Fi chung
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setReopenAlertId(null)}
                                        className="btn-light-outline px-3 py-1.5 text-[12px]"
                                      >
                                        Hủy
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    aria-label={`Mở lại duyệt Wi-Fi chung cho ${alert.suspectName} (${alert.id})`}
                                    onClick={() => setReopenAlertId(alert.id)}
                                    className="btn-light-outline py-2 text-[13px] text-[#52596E]"
                                  >
                                    Mở lại duyệt
                                  </button>
                                )}
                              </>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  aria-label={`Chặn clone và thu hồi phiên của ${alert.suspectName} (${alert.id})`}
                                  onClick={() =>
                                    void handleResolveAlert(
                                      alert.id,
                                      "BLOCKED_CONFIRMED"
                                    )
                                  }
                                  className="inline-flex items-center justify-center gap-1.5 rounded-[7px] border border-[#C9CFDE] bg-white px-4 py-2 font-medium text-[#52596E] transition-colors hover:border-[#DC2626] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                                >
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
                                    <circle cx="8" cy="8" r="6" />
                                    <line x1="3.8" y1="3.8" x2="12.2" y2="12.2" />
                                  </svg>
                                  <span>Chặn clone</span>
                                </button>

                                <button
                                  type="button"
                                  disabled={
                                    alert.status === "APPROVED_SHARED_WIFI"
                                  }
                                  aria-label={`Duyệt Wi-Fi chung cho ${alert.suspectName} (${alert.id})`}
                                  onClick={() =>
                                    void handleResolveAlert(
                                      alert.id,
                                      "APPROVED_SHARED_WIFI"
                                    )
                                  }
                                  className={
                                    alert.status === "APPROVED_SHARED_WIFI"
                                      ? "inline-flex cursor-default items-center justify-center gap-1.5 rounded-[7px] border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-2 font-semibold text-[#047857]"
                                      : "btn-cobalt py-2"
                                  }
                                >
                                  <svg
                                    viewBox="0 0 16 16"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth={1.9}
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                  >
                                    <polyline points="3.5 8.2 6.5 11.2 12.5 4.8" />
                                  </svg>
                                  <span>
                                    {alert.status === "APPROVED_SHARED_WIFI"
                                      ? "Đã duyệt Wi-Fi chung"
                                      : "Duyệt Wi-Fi chung"}
                                  </span>
                                </button>
                              </>
                            )
                          ) : (
                            <span className="inline-flex items-center gap-1.5 rounded-[7px] border border-[#FECACA] bg-[#FEF2F2] px-4 py-2 font-semibold text-[#B91C1C]">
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
                                <path d="M8 1.8l5 2v3.8c0 3.2-2.1 5.9-5 6.8-2.9-.9-5-3.6-5-6.8V3.8l5-2z" />
                                <line x1="5.8" y1="5.8" x2="10.2" y2="10.2" />
                                <line x1="10.2" y1="5.8" x2="5.8" y2="10.2" />
                              </svg>
                              <span>Đã chặn tự động</span>
                            </span>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
