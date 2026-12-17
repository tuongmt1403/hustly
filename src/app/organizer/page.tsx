"use client";

import { type FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { signOut as firebaseSignOut } from "@firebase/auth";
import { getFirebaseAuth } from "@/lib/firebase/client";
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
  CompetitionSuggestion,
  Judge,
  JudgeClassification,
  JudgeEvaluation,
  TrackId,
  TrackSubmission,
} from "@/lib/types";
import {
  requestFirebasePasswordReset,
  signInStaff,
} from "@/lib/firebase/staff-login";

const HOSTED_COMPETITIONS = INITIAL_COMPETITIONS.filter(
  (c) => c.hostMode === "hosted"
);

const CLEAN_SELECT_STYLE = {
  appearance: "none" as const,
  WebkitAppearance: "none" as const,
  MozAppearance: "none" as const,
  backgroundImage: "none",
};

const TRACK_DARK_BADGE: Record<TrackId, string> = {
  "ai-tech": "border-indigo-400/35 bg-indigo-500/15 text-indigo-200",
  edtech: "border-emerald-400/35 bg-emerald-500/15 text-emerald-200",
  fintech: "border-amber-400/35 bg-amber-500/15 text-amber-200",
  "social-impact": "border-purple-400/35 bg-purple-500/15 text-purple-200",
};

const JUDGE_CLASSIFICATION_LABELS: Record<JudgeClassification, string> = {
  advance: "Vào vòng tiếp",
  consider: "Cân nhắc",
  reject: "Không đề xuất",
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

function isHttpUrl(value: string): boolean {
  return /^https?:\/\/\S+$/i.test(value.trim());
}

export default function OrganizerPage() {
  const { refreshSummary } = useOrganizerSummary();

  const [authState, setAuthState] = useState<
    "loading" | "unauthenticated" | "authenticated"
  >("loading");
  const [organizerEmail, setOrganizerEmail] = useState("");
  const [organizerPassword, setOrganizerPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  const [judges, setJudges] = useState<Judge[]>([]);
  const [submissions, setSubmissions] = useState<TrackSubmission[]>([]);
  const [evaluations, setEvaluations] = useState<JudgeEvaluation[]>([]);
  const [cloneAlerts, setCloneAlerts] = useState<CloneAlert[]>([]);
  const [suggestions, setSuggestions] = useState<CompetitionSuggestion[]>([]);
  const [activeSessions, setActiveSessions] = useState(0);
  const [demoToolsEnabled, setDemoToolsEnabled] = useState(true);

  const [tab, setTab] = useState<"judging" | "ip" | "suggestions">("judging");
  const [compFilter, setCompFilter] = useState<string>("hack-at-hustly-2026");
  const [trackFilter, setTrackFilter] = useState<"all" | TrackId>("all");
  const [simTrack, setSimTrack] = useState<TrackId>("ai-tech");
  const [simUni, setSimUni] = useState(UNIVERSITIES_LIST[0]);
  const [confirmReset, setConfirmReset] = useState(false);
  const [fillBackupsBusy, setFillBackupsBusy] = useState(false);
  const [reopenAlertId, setReopenAlertId] = useState<string | null>(null);
  const [judgeEmailDrafts, setJudgeEmailDrafts] = useState<
    Record<string, string>
  >({});
  const [invitingJudgeId, setInvitingJudgeId] = useState<string | null>(null);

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
        setJudges([]);
        setSubmissions([]);
        setEvaluations([]);
        setCloneAlerts([]);
        setSuggestions([]);
        return;
      }
      if (!res.ok) {
        setNotice({ kind: "err", text: "Không tải được dữ liệu Ban tổ chức." });
        return;
      }
      const data = (await res.json()) as {
        judges: Judge[];
        submissions: TrackSubmission[];
        evaluations?: JudgeEvaluation[];
        cloneAlerts: CloneAlert[];
        suggestions?: CompetitionSuggestion[];
        activeSessionCount: number;
        demoToolsEnabled: boolean;
      };
      setJudges(data.judges ?? []);
      setSubmissions(data.submissions ?? []);
      setEvaluations(data.evaluations ?? []);
      setCloneAlerts(data.cloneAlerts ?? []);
      setSuggestions(data.suggestions ?? []);
      setActiveSessions(data.activeSessionCount ?? 0);
      setDemoToolsEnabled(Boolean(data.demoToolsEnabled));
      setAuthState("authenticated");
    } catch {
      setNotice({ kind: "err", text: "Lỗi kết nối máy chủ Ban tổ chức." });
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("error") === "unauthorized") {
      setAuthError("Email này chưa được cấp quyền Ban tổ chức.");
    }
  }, []);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    setAuthError(null);
    setAuthNotice(null);
    try {
      await signInStaff(organizerEmail, organizerPassword, "organizer");
      window.location.assign("/organizer");
    } catch (caught) {
      setAuthError(
        caught instanceof Error
          ? caught.message
          : "Không thể đăng nhập Ban tổ chức."
      );
    } finally {
      setAuthBusy(false);
    }
  };

  const handlePasswordReset = async () => {
    setAuthError(null);
    setAuthNotice(null);
    if (!organizerEmail.trim()) {
      setAuthError("Nhập email BTC trước khi yêu cầu đặt lại mật khẩu.");
      return;
    }
    try {
      await requestFirebasePasswordReset(organizerEmail);
      setAuthNotice("Nếu tài khoản tồn tại, Firebase sẽ gửi email đặt lại mật khẩu.");
    } catch (caught) {
      setAuthError(
        caught instanceof Error
          ? caught.message
          : "Không gửi được yêu cầu đặt lại mật khẩu."
      );
    }
  };

  const handleLogout = async () => {
    const response = await fetch("/api/auth/logout", { method: "POST" });
    if (!response.ok) {
      setNotice({ kind: "err", text: "Không đăng xuất được. Vui lòng thử lại." });
      return;
    }
    await firebaseSignOut(getFirebaseAuth());
    setAuthState("unauthenticated");
    setJudges([]);
    setSubmissions([]);
    setEvaluations([]);
    setCloneAlerts([]);
    setSuggestions([]);
    setReopenAlertId(null);
    await refreshSummary();
  };

  const handleInviteJudge = async (judge: Judge) => {
    setInvitingJudgeId(judge.id);
    setNotice(null);
    try {
      const response = await fetch("/api/organizer/judges/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          judgeId: judge.id,
          email: judgeEmailDrafts[judge.id] ?? judge.email ?? "",
        }),
      });
      const data = (await response.json()) as {
        message?: string;
        error?: string;
      };
      if (!response.ok) {
        throw new Error(data.error ?? "Không lưu được email giám khảo.");
      }
      setNotice({
        kind: "ok",
        text: data.message ?? "Đã lưu email giám khảo.",
      });
      await loadDashboard();
    } catch (caught) {
      setNotice({
        kind: "err",
        text:
          caught instanceof Error
            ? caught.message
            : "Không lưu được email giám khảo.",
      });
    } finally {
      setInvitingJudgeId(null);
    }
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
      setNotice({ kind: "err", text: "Lỗi kết nối máy chủ Ban tổ chức." });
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
      setNotice({ kind: "err", text: "Lỗi kết nối máy chủ Ban tổ chức." });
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
              : "Hiện không còn giám khảo khả dụng (không trùng trường/cố vấn và chưa đầy tải) để phân bổ thêm.",
        });
      }
    } catch {
      setNotice({ kind: "err", text: "Lỗi kết nối máy chủ Ban tổ chức." });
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
              ? `Đã xác nhận chặn ${alertId} và thu hồi phiên đăng ký tạm khỏi hệ thống.`
              : `Đã duyệt Wi-Fi chung hợp lệ cho ${alertId}.`,
        });
        await refreshSummary();
      }
    } catch {
      setNotice({ kind: "err", text: "Lỗi kết nối máy chủ Ban tổ chức." });
    }
  };

  const handleConfirmReset = async () => {
    try {
      const res = await fetch("/api/organizer/reset", { method: "POST" });
      const data = (await res.json()) as {
        judges?: Judge[];
        submissions?: TrackSubmission[];
        cloneAlerts?: CloneAlert[];
        suggestions?: CompetitionSuggestion[];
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
      setSuggestions(data.suggestions ?? []);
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
      setNotice({ kind: "err", text: "Lỗi kết nối máy chủ Ban tổ chức." });
    }
  };

  if (authState === "loading") {
    return (
      <div className="dark-surface min-h-full bg-[#14161A] px-6 py-24 text-white">
        <div className="dark-card mx-auto flex max-w-md flex-col items-center gap-3 p-10 text-center">
          <div
            className="h-7 w-7 animate-spin rounded-full border-2 border-[#2A2E3A] border-t-[#6C86FF]"
            aria-hidden="true"
          />
          <p className="text-[15px] font-medium text-[#A8B0C4]">
            Đang kiểm tra phiên làm việc Ban tổ chức...
          </p>
        </div>
      </div>
    );
  }

  if (authState === "unauthenticated") {
    return (
      <div
        className="dark-surface min-h-full bg-[#14161A] text-white"
        style={{
          backgroundImage:
            "radial-gradient(ellipse 80% 340px at 50% 0%, rgba(28, 63, 148, 0.36), rgba(45, 29, 98, 0.16) 45%, transparent 75%)",
          backgroundRepeat: "no-repeat",
        }}
      >
        <div className="mx-auto max-w-[480px] px-4 py-14 sm:px-6 sm:py-20">
          <div className="text-center">
            <div className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-[12px] font-medium tracking-[0.04em] text-[#C6D2FF]">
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
                <path d="M8 1.8l5 2v3.8c0 3.2-2.1 5.9-5 6.8-2.9-.9-5-3.6-5-6.8V3.8l5-2z" />
              </svg>
              <span>Cổng Ban tổ chức</span>
            </div>
            <h1 className="mt-3 text-[30px] font-bold tracking-tight text-white sm:text-[34px]">
              Đăng nhập Ban tổ chức
            </h1>
            <p className="mt-2 text-[14px] leading-relaxed text-[#A8B0C4]">
              Khu vực dành riêng cho BTC sự kiện hustly buddy để điều phối chấm
              bài theo Track, duyệt cảnh báo trùng lặp và xem đề xuất cuộc thi.
            </p>
          </div>

          <form
            onSubmit={handleLogin}
            className="dark-card mt-7 overflow-hidden"
          >
            <div className="border-b border-[#262A36] bg-[#171A22] px-6 py-5">
              <div className="flex items-center gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#6C86FF]/35 bg-[#3350C8]/25 text-[#C6D2FF]">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.8}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-5 w-5"
                    aria-hidden="true"
                  >
                    <path d="M12 2.5l7.5 3v5.5c0 4.8-3.2 8.9-7.5 10.5C7.7 19.9 4.5 15.8 4.5 11V5.5l7.5-3z" />
                    <rect x="9" y="10.5" width="6" height="4.8" rx="1" />
                    <path d="M10.2 10.5V9a1.8 1.8 0 0 1 3.6 0v1.5" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-[17px] font-semibold text-white">
                    Đăng nhập bằng tài khoản Firebase
                  </h2>
                  <p className="mt-0.5 text-[13px] text-[#9BA3B8]">
                    BTC và Admin được cấp quyền riêng
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-5 p-6">
              <label
                htmlFor="org-email"
                className="block text-[13px] font-semibold text-[#C6CCE0]"
              >
                Email Ban tổ chức
                <input
                  autoComplete="email"
                  className="dark-input mt-1.5"
                  id="org-email"
                  onChange={(event) => setOrganizerEmail(event.target.value)}
                  placeholder="ten@donvi.edu.vn"
                  required
                  type="email"
                  value={organizerEmail}
                />
                <p className="mt-2 text-[12px] text-[#8E96AB]">
                  Dùng email đã được Admin cấp quyền và mật khẩu Firebase. Không
                  dùng mật khẩu chung.
                </p>
              </label>
              <label
                htmlFor="org-password"
                className="block text-[13px] font-semibold text-[#C6CCE0]"
              >
                Mật khẩu
                <input
                  autoComplete="current-password"
                  className="dark-input mt-1.5"
                  id="org-password"
                  onChange={(event) => setOrganizerPassword(event.target.value)}
                  required
                  type="password"
                  value={organizerPassword}
                />
              </label>
              <button
                className="text-[12px] font-medium text-[#AEBBFF] hover:underline"
                disabled={authBusy}
                onClick={() => void handlePasswordReset()}
                type="button"
              >
                Quên mật khẩu?
              </button>

              {authError && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2.5 text-[13px] font-medium text-rose-200"
                >
                  <svg
                    viewBox="0 0 20 20"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="mt-0.5 h-4 w-4 shrink-0 text-rose-300"
                    aria-hidden="true"
                  >
                    <circle cx="10" cy="10" r="8" />
                    <line x1="10" y1="6.5" x2="10" y2="10.5" />
                    <circle cx="10" cy="13.5" r="0.6" fill="currentColor" />
                  </svg>
                  <span>{authError}</span>
                </div>
              )}
              {authNotice && (
                <p
                  className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-[13px] leading-5 text-emerald-200"
                  role="status"
                >
                  {authNotice}
                </p>
              )}
              <button
                type="submit"
                disabled={authBusy}
                className="dark-btn-primary w-full py-2.5"
              >
                {authBusy ? "Đang đăng nhập..." : "Đăng nhập"}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div
      className="dark-surface min-h-full bg-[#14161A] text-white"
      style={{
        backgroundImage:
          "radial-gradient(ellipse 80% 340px at 50% 0%, rgba(28, 63, 148, 0.36), rgba(45, 29, 98, 0.16) 45%, transparent 75%)",
        backgroundRepeat: "no-repeat",
      }}
    >
      <div className="mx-auto max-w-[1240px] px-4 py-7 sm:px-6 sm:py-9">
        {/* Control Tower Header */}
        <header className="space-y-5">
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-[12px] font-medium tracking-[0.04em] text-[#C6D2FF]">
                <span
                  className="h-2 w-2 rounded-full bg-emerald-400"
                  aria-hidden="true"
                />
                <span>Cổng Ban tổ chức · Đã xác thực</span>
              </div>
              <h1 className="mt-3 text-[30px] font-bold tracking-tight text-white sm:text-[36px]">
                Điều phối Ban tổ chức
              </h1>
              <p className="mt-1.5 max-w-xl text-[15px] leading-relaxed text-[#A8B0C4]">
                Phân công chấm chéo theo Track (giới hạn tải &amp; tránh trùng
                trường/cố vấn), duyệt cảnh báo đăng ký trùng và xem đề xuất cuộc
                thi.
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
                  style={CLEAN_SELECT_STYLE}
                  className="dark-input h-[40px] max-w-[235px] appearance-none truncate pl-3.5 pr-9 text-[13px] font-medium"
                >
                  <option value="all" className="bg-[#12141A] text-white">
                    Tất cả sự kiện hustly buddy
                  </option>
                  {HOSTED_COMPETITIONS.map((c) => (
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
                  className="pointer-events-none absolute right-3 h-3.5 w-3.5 text-[#9BA3B8]"
                  aria-hidden="true"
                >
                  <polyline points="4 6 8 10 12 6" />
                </svg>
              </div>

              {demoToolsEnabled &&
                (confirmReset ? (
                  <div className="flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-[10px] border border-amber-500/60 bg-amber-500/15 px-3.5 py-2 text-[13px]">
                    <span className="font-medium text-amber-200">
                      Đặt lại dữ liệu?
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleConfirmReset()}
                      className="rounded bg-amber-400 px-2.5 py-0.5 text-[12px] font-semibold text-[#0B0F1C] hover:bg-amber-300"
                    >
                      Xác nhận
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="text-[12px] font-medium text-[#D1D6E4] hover:text-white"
                    >
                      Hủy
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="dark-btn-outline h-[40px] shrink-0 whitespace-nowrap px-3.5 py-0 text-[13px]"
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
                onClick={() => void handleLogout()}
                className="dark-btn-outline h-[40px] shrink-0 whitespace-nowrap px-3.5 py-0 text-[13px]"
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

          {/* Discreet Presentation Shortcuts (only when demoToolsEnabled) */}
          {demoToolsEnabled && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#262A36] bg-[#1B1E26]/80 px-4 py-2.5 text-[12px]">
              <span className="font-semibold uppercase tracking-wider text-[#8E96AB]">
                Chế độ thử nghiệm:
              </span>
              <Link
                href="/competitions?demo=1"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#323746] bg-[#14161A] px-3 py-1 font-medium text-[#C6D2FF] transition-colors hover:border-[#6C86FF] hover:text-white"
              >
                <span>Thử nghiệm Cuộc thi (IP kịch bản)</span>
                <span aria-hidden="true">→</span>
              </Link>
              <Link
                href="/matching?demo=1"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#323746] bg-[#14161A] px-3 py-1 font-medium text-[#C6D2FF] transition-colors hover:border-[#6C86FF] hover:text-white"
              >
                <span>Thử nghiệm Ghép đội (tài khoản mẫu)</span>
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          )}

          {/* 4 Dark-Slate KPI Metric Tiles */}
          <div className="grid grid-cols-2 gap-3 sm:gap-3.5 lg:grid-cols-4">
            <div className="dark-card p-3.5 sm:p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-medium leading-snug text-[#A8B0C4] sm:text-[13px]">
                  Bài nộp hustly buddy
                </span>
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-500/20 text-indigo-300 sm:h-8 sm:w-8">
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
              <div className="mt-1.5 text-[11px] text-[#8E96AB] sm:text-[12px]">
                {metrics.totalAssignments} lượt chấm đang gán
              </div>
            </div>

            <div className="dark-card p-3.5 sm:p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-medium leading-snug text-[#A8B0C4] sm:text-[13px]">
                  Độ lệch tải GK
                </span>
                <span
                  className={
                    metrics.loadSpread <= 1
                      ? "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-300 sm:h-8 sm:w-8"
                      : "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-500/20 text-amber-300 sm:h-8 sm:w-8"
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
              <div className="mt-1.5 text-[11px] text-[#8E96AB] sm:text-[12px]">
                Tải từ {metrics.minLoad} đến {metrics.maxLoad} bài/GK
              </div>
            </div>

            <div className="dark-card p-3.5 sm:p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-medium leading-snug text-[#A8B0C4] sm:text-[13px]">
                  Trùng trường / cố vấn đã né
                </span>
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-purple-500/20 text-purple-300 sm:h-8 sm:w-8">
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
              <div className="mt-1.5 text-[11px] text-[#8E96AB] sm:text-[12px]">
                Tự động bảo vệ chấm công bằng
              </div>
            </div>

            <div className="dark-card p-3.5 sm:p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-medium leading-snug text-[#A8B0C4] sm:text-[13px]">
                  Wi-Fi chờ duyệt
                </span>
                <span
                  className={
                    pendingIpCount > 0
                      ? "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-500/20 text-amber-300 sm:h-8 sm:w-8"
                      : "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-300 sm:h-8 sm:w-8"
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
                <span className="text-[13px] font-normal text-[#8E96AB] sm:text-[14px]">
                  / {activeSessions} phiên
                </span>
              </div>
              <div className="mt-1.5 text-[11px] text-[#8E96AB] sm:text-[12px]">
                {pendingIpCount > 0
                  ? "Có ca Wi-Fi chung cần duyệt"
                  : "Không có ca tồn đọng"}
              </div>
            </div>
          </div>
        </header>

        {/* 3-Tab WAI-ARIA Tablist Navigation */}
        <div
          role="tablist"
          aria-label="Khu vực điều phối Ban tổ chức"
          className="mt-8 flex flex-wrap gap-6 border-b border-[#262A36] text-[15px]"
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
                ? "inline-flex items-center gap-2 border-b-2 border-white pb-3.5 font-semibold text-white"
                : "inline-flex items-center gap-2 border-b-2 border-transparent pb-3.5 font-medium text-[#9BA3B8] transition-colors hover:text-white"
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
                  ? "rounded-full bg-white/15 px-2 py-0.5 font-mono text-[12px] font-semibold text-white"
                  : "rounded-full bg-[#252935] px-2 py-0.5 font-mono text-[12px] font-medium text-[#9BA3B8]"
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
                ? "inline-flex items-center gap-2 border-b-2 border-white pb-3.5 font-semibold text-white"
                : "inline-flex items-center gap-2 border-b-2 border-transparent pb-3.5 font-medium text-[#9BA3B8] transition-colors hover:text-white"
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
            <span>Kiểm soát IP &amp; trùng lặp</span>
            {pendingIpCount > 0 && (
              <span className="rounded-full border border-amber-500/35 bg-amber-500/15 px-2.5 py-0.5 text-[12px] font-semibold text-amber-300">
                {pendingIpCount} chờ duyệt
              </span>
            )}
          </button>

          <button
            id="org-tab-suggestions"
            type="button"
            role="tab"
            aria-selected={tab === "suggestions"}
            aria-controls="org-panel-suggestions"
            onClick={() => {
              setTab("suggestions");
              setNotice(null);
              setRowError(null);
            }}
            className={
              tab === "suggestions"
                ? "inline-flex items-center gap-2 border-b-2 border-white pb-3.5 font-semibold text-white"
                : "inline-flex items-center gap-2 border-b-2 border-transparent pb-3.5 font-medium text-[#9BA3B8] transition-colors hover:text-white"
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
              <path d="M9 2.5a5 5 0 0 0-3 9v1.5a1 1 0 0 0 1 1h4a1 1 0 0 0 1-1V11.5a5 5 0 0 0-3-9z" />
              <line x1="7.2" y1="16" x2="10.8" y2="16" />
            </svg>
            <span>Đề xuất cuộc thi</span>
            <span
              className={
                tab === "suggestions"
                  ? "rounded-full bg-white/15 px-2 py-0.5 font-mono text-[12px] font-semibold text-white"
                  : "rounded-full bg-[#252935] px-2 py-0.5 font-mono text-[12px] font-medium text-[#9BA3B8]"
              }
            >
              {suggestions.length}
            </span>
          </button>
        </div>

        {/* Status / Alert Notice Banner */}
        {notice && (
          <div
            role={notice.kind === "err" ? "alert" : "status"}
            className={
              notice.kind === "ok"
                ? "mt-6 flex items-center justify-between gap-4 rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-4 py-3 text-[14px] text-emerald-200"
                : "mt-6 flex items-center justify-between gap-4 rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-[14px] text-rose-200"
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
            {/* Simulator & Rebalance Action Toolbar */}
            {demoToolsEnabled && (
              <div className="dark-card flex flex-col justify-between gap-4 p-4 lg:flex-row lg:items-center lg:px-5">
                <div className="flex flex-wrap items-center gap-2.5 text-[14px]">
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-[#252935] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#C6CCE0]">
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
                      <polygon points="5 3 13 8 5 13 5 3" />
                    </svg>
                    Mô phỏng
                  </span>

                  <div className="relative flex items-center">
                    <select
                      value={simTrack}
                      onChange={(e) => setSimTrack(e.target.value as TrackId)}
                      style={CLEAN_SELECT_STYLE}
                      className="dark-input w-auto appearance-none py-2 pr-9 text-[13px]"
                      aria-label="Chọn Track nộp thử"
                    >
                      {HACK_TRACKS.map((t) => (
                        <option
                          key={t.id}
                          value={t.id}
                          className="bg-[#12141A] text-white"
                        >
                          Track: {t.shortLabel}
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
                      className="pointer-events-none absolute right-3 h-3.5 w-3.5 text-[#9BA3B8]"
                      aria-hidden="true"
                    >
                      <polyline points="4 6 8 10 12 6" />
                    </svg>
                  </div>

                  <div className="relative flex items-center">
                    <select
                      value={simUni}
                      onChange={(e) => setSimUni(e.target.value)}
                      style={CLEAN_SELECT_STYLE}
                      className="dark-input w-auto appearance-none py-2 pr-9 text-[13px]"
                      aria-label="Chọn trường đội nộp thử"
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
                      className="pointer-events-none absolute right-3 h-3.5 w-3.5 text-[#9BA3B8]"
                      aria-hidden="true"
                    >
                      <polyline points="4 6 8 10 12 6" />
                    </svg>
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleSimAdd()}
                    className="dark-btn-primary py-2 text-[13px]"
                  >
                    + Nộp thử 1 bài
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-[#262A36] pt-3 lg:border-t-0 lg:pt-0">
                  <button
                    type="button"
                    onClick={() => void handleRebalance(false)}
                    className="dark-btn-outline py-2 text-[13px]"
                  >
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
                      <polyline points="11 2.5 13.5 5 11 7.5" />
                      <path d="M2.5 5h11" />
                      <polyline points="5 13.5 2.5 11 5 8.5" />
                      <path d="M13.5 11h-11" />
                    </svg>
                    <span>Chia đều lại (giữ khóa tay)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleRebalance(true)}
                    className="dark-btn-outline py-2 text-[13px] text-[#A8B0C4]"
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
                  <h2 className="text-[18px] font-semibold text-white">
                    Tải chấm của Hội đồng Giám khảo
                  </h2>
                  <span className="rounded-full border border-[#6C86FF]/35 bg-[#3350C8]/25 px-2.5 py-0.5 font-mono text-[12px] font-semibold text-[#C6D2FF]">
                    {judges.length}
                  </span>
                </div>
                <div className="flex items-center gap-4 text-[12px] text-[#9BA3B8]">
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="h-2 w-2 rounded-full bg-[#6C86FF]"
                      aria-hidden="true"
                    />
                    Khả dụng
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="h-2 w-2 rounded-full bg-rose-500"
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
                          ? "rounded-2xl border border-rose-500/45 bg-[#1B1E26] p-4"
                          : "dark-card p-4 transition-colors hover:border-[#47516B]"
                      }
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 items-start gap-2.5">
                          <div
                            className={
                              atCapacity
                                ? "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rose-500/20 text-[12px] font-bold text-rose-200 ring-1 ring-rose-400/45"
                                : "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-500/20 text-[12px] font-bold text-indigo-200 ring-1 ring-indigo-400/40"
                            }
                            aria-hidden="true"
                          >
                            {initials}
                          </div>
                          <div className="min-w-0">
                            <div className="text-[14px] font-semibold leading-snug text-white">
                              {j.name}
                            </div>
                            <div className="mt-0.5 text-[12px] leading-snug text-[#9BA3B8]">
                              {j.organization} ·{" "}
                              {shortSchoolLabel(j.affiliationUniversity)}
                            </div>
                          </div>
                        </div>

                        <span
                          className={
                            atCapacity
                              ? "shrink-0 rounded-full border border-rose-500/40 bg-rose-500/15 px-2 py-0.5 font-mono text-[12px] font-semibold text-rose-300 tabular-nums"
                              : "shrink-0 rounded-full border border-[#6C86FF]/35 bg-[#3350C8]/25 px-2 py-0.5 font-mono text-[12px] font-semibold text-[#C6D2FF] tabular-nums"
                          }
                        >
                          {count}/{j.maxCapacity}
                        </span>
                      </div>

                      <div className="mt-3.5 flex flex-wrap gap-1.5">
                        {j.tracks.map((tr) => (
                          <span
                            key={tr}
                            className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${TRACK_DARK_BADGE[tr]}`}
                          >
                            {TRACK_MAP[tr].shortLabel}
                          </span>
                        ))}
                      </div>

                      <div className="mt-3.5 border-t border-[#262A36] pt-3">
                        <label className="block text-[11px] font-medium text-[#A8B0C4]">
                          Tài khoản email giám khảo
                          <input
                            autoComplete="email"
                            className="mt-1.5 w-full rounded-lg border border-[#343A4A] bg-[#14161A] px-3 py-2 text-[12px] text-white outline-none placeholder:text-[#777F93] focus:border-[#6C86FF]"
                            onChange={(event) =>
                              setJudgeEmailDrafts((current) => ({
                                ...current,
                                [j.id]: event.target.value,
                              }))
                            }
                            placeholder="ten@donvi.edu.vn"
                            type="email"
                            value={judgeEmailDrafts[j.id] ?? j.email ?? ""}
                          />
                        </label>
                        <button
                          className="mt-2 inline-flex min-h-9 w-full items-center justify-center rounded-lg border border-[#6C86FF]/40 bg-[#3350C8]/20 px-3 py-2 text-[11px] font-semibold text-[#DCE2F7] transition hover:bg-[#3350C8]/35 disabled:cursor-not-allowed disabled:opacity-50"
                          disabled={
                            invitingJudgeId === j.id ||
                            !(
                              judgeEmailDrafts[j.id] ??
                              j.email ??
                              ""
                            ).trim()
                          }
                          onClick={() => void handleInviteJudge(j)}
                          type="button"
                        >
                          {invitingJudgeId === j.id
                            ? "Đang lưu..."
                            : j.email
                              ? "Cập nhật email giám khảo"
                              : "Gắn email với hồ sơ giám khảo"}
                        </button>
                        {j.email && (
                          <p className="mt-1.5 text-[10px] text-emerald-300">
                            Đã gắn email · Tạo tài khoản Firebase riêng cho giám khảo. Bài được giao sẽ hiện trong{" "}
                            <Link className="underline" href="/judge">
                              cổng giám khảo
                            </Link>
                          </p>
                        )}
                      </div>

                      <div
                        role="progressbar"
                        aria-label={`Tải chấm của giám khảo ${j.name}`}
                        aria-valuenow={pct}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        className="mt-3.5 h-2 overflow-hidden rounded-full bg-[#262B38]"
                      >
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: atCapacity ? "#F43F5E" : "#6C86FF",
                          }}
                        />
                      </div>

                      <div className="mt-3.5 flex flex-wrap gap-1.5">
                        {assigned.length > 0 ? (
                          assigned.map((a) => (
                            <span
                              key={a.id}
                              className="rounded border border-[#2D3240] bg-[#14161A] px-2 py-0.5 font-mono text-[11px] font-medium text-[#C6CCE0]"
                            >
                              {a.id}
                            </span>
                          ))
                        ) : (
                          <span className="text-[12px] text-[#8E96AB]">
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
                  <h2 className="text-[18px] font-semibold text-white">
                    Phân công chấm chéo (2 giám khảo / bài)
                  </h2>
                  <p className="mt-1 text-[12px] text-[#9BA3B8]">
                    Gắn email giám khảo ở hồ sơ bên trên; kết quả sẽ hiện tại
                    đây sau khi họ lưu phiếu chấm.
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5 text-[13px]">
                  <Link
                    className="dark-btn-outline py-1.5 text-[12px]"
                    href="/judge/login"
                  >
                    Mở cổng giám khảo
                  </Link>
                  <button
                    className="dark-btn-outline py-1.5 text-[12px]"
                    onClick={() => void loadDashboard()}
                    type="button"
                  >
                    Làm mới kết quả
                  </button>
                  <button
                    type="button"
                    aria-pressed={trackFilter === "all"}
                    onClick={() => setTrackFilter("all")}
                    className={
                      trackFilter === "all"
                        ? "rounded-lg bg-white px-3 py-1.5 font-semibold text-[#0B0F1C]"
                        : "rounded-lg border border-[#2D3240] bg-[#1B1E26] px-3 py-1.5 font-medium text-[#A8B0C4] transition-colors hover:border-[#4B556F] hover:text-white"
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
                          ? "rounded-lg bg-white px-3 py-1.5 font-semibold text-[#0B0F1C]"
                          : "rounded-lg border border-[#2D3240] bg-[#1B1E26] px-3 py-1.5 font-medium text-[#A8B0C4] transition-colors hover:border-[#4B556F] hover:text-white"
                      }
                    >
                      {t.shortLabel} ({metrics.perTrackCounts[t.id]})
                    </button>
                  ))}
                </div>
              </div>

              {metrics.understaffedCount > 0 && (
                <div className="mt-3.5 flex flex-col justify-between gap-3 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 sm:flex-row sm:items-center">
                  <div className="flex items-start gap-2.5 text-[13px] font-medium text-amber-200">
                    <svg
                      viewBox="0 0 20 20"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={1.9}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="mt-0.5 h-4 w-4 shrink-0 text-amber-300"
                      aria-hidden="true"
                    >
                      <path d="M10 3L2.6 16.2a1 1 0 0 0 .86 1.5h13.08a1 1 0 0 0 .86-1.5L10 3z" />
                      <line x1="10" y1="8.2" x2="10" y2="12" />
                      <circle cx="10" cy="14.5" r="0.6" fill="currentColor" />
                    </svg>
                    <span>
                      <strong>{metrics.understaffedCount} bài</strong> đang thiếu
                      giám khảo trong Track (do trùng trường/cố vấn hoặc đầy
                      tải) — có thể chọn thủ công ở cột dự phòng hoặc để hệ
                      thống bù chéo Track tự động.
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={fillBackupsBusy}
                    onClick={() => void handleFillBackups()}
                    className="dark-btn-primary shrink-0 whitespace-nowrap py-2 text-[13px]"
                  >
                    {fillBackupsBusy
                      ? "Đang phân bổ..."
                      : "Phân bổ GK dự phòng tự động"}
                  </button>
                </div>
              )}

              {visibleSubmissions.length === 0 ? (
                <div className="dark-card mt-4 p-12 text-center">
                  <p className="text-[15px] font-semibold text-white">
                    Chưa có bài nộp nào cho bộ lọc này
                  </p>
                  <button
                    type="button"
                    onClick={() => setTrackFilter("all")}
                    className="dark-btn-outline mt-4"
                  >
                    Xem tất cả Track
                  </button>
                </div>
              ) : (
                <div className="dark-card mt-4 overflow-x-auto">
                  <table className="w-full min-w-[840px] text-left text-[14px]">
                    <thead>
                      <tr className="border-b border-[#262A36] bg-[#171A22] text-[11px] uppercase tracking-wider text-[#8E96AB]">
                        <th className="px-5 py-3.5 font-semibold">
                          Đội &amp; Dự án
                        </th>
                        <th className="px-5 py-3.5 font-semibold">Track</th>
                        <th className="px-5 py-3.5 font-semibold">
                          2 Giám khảo
                        </th>
                        <th className="px-5 py-3.5 font-semibold">
                          Trùng trường / cố vấn
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#262A36]">
                      {visibleSubmissions.map((sub) => {
                        const compTitle =
                          INITIAL_COMPETITIONS.find(
                            (c) => c.id === sub.competitionId
                          )?.title ?? sub.competitionId;
                        const submittedEvaluations = evaluations.filter(
                          (evaluation) =>
                            evaluation.submissionId === sub.id
                        );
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
                            className="align-top transition-colors hover:bg-white/[0.02]"
                          >
                            <td className="px-5 py-4">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="rounded bg-[#3350C8]/25 px-2 py-0.5 font-mono text-[12px] font-semibold text-[#C6D2FF]">
                                  {sub.id}
                                </span>
                                <span className="text-[15px] font-semibold text-white">
                                  {sub.teamName}
                                </span>
                                <span className="rounded-md border border-[#2D3240] bg-[#14161A] px-2 py-0.5 text-[11px] font-medium text-[#A8B0C4]">
                                  {compTitle}
                                </span>
                                {sub.isManualLocked && (
                                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/35 bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-200">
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
                              <div className="mt-1 text-[14px] font-medium text-[#D1D6E4]">
                                {sub.projectTitle}
                              </div>
                              {submittedEvaluations.length > 0 && (
                                <div className="mt-2 rounded-lg border border-[#2D3240] bg-[#14161A] px-3 py-2">
                                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
                                    <span className="font-semibold text-[#DCE2F7]">
                                      {submittedEvaluations.length}/
                                      {sub.assignedJudgeIds.length} phiếu chấm
                                    </span>
                                    <span className="text-[#A8B0C4]">
                                      Điểm TB tiêu chí:{" "}
                                      {(
                                        submittedEvaluations.reduce(
                                          (total, evaluation) =>
                                            total +
                                            evaluation.scores.reduce(
                                              (sum, score) => sum + score,
                                              0
                                            ) /
                                              Math.max(
                                                evaluation.scores.length,
                                                1
                                              ),
                                          0
                                        ) / submittedEvaluations.length
                                      ).toFixed(1)}
                                      /10
                                    </span>
                                  </div>
                                  <div className="mt-2 flex flex-wrap gap-1.5">
                                    {submittedEvaluations.map((evaluation) => {
                                      const judge = judges.find(
                                        (candidate) =>
                                          candidate.id === evaluation.judgeId
                                      );
                                      return (
                                        <div
                                          className="rounded-lg border border-[#3A4154] bg-[#1B1E26] px-2.5 py-1.5 text-[10px] text-[#C6CCE0]"
                                          key={evaluation.id}
                                        >
                                          <p>
                                            {judge?.name ?? "Giám khảo"}:{" "}
                                            {
                                              JUDGE_CLASSIFICATION_LABELS[
                                                evaluation.classification
                                              ]
                                            }
                                          </p>
                                          {evaluation.comment && (
                                            <p className="mt-1 max-w-[360px] whitespace-normal text-[#9BA3B8]">
                                              {evaluation.comment}
                                            </p>
                                          )}
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}
                              <div className="mt-1 flex flex-wrap items-center gap-x-2 text-[12px] text-[#8E96AB]">
                                <span>{sub.university}</span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono">
                                  {formatIsoTime(sub.submittedAt)}
                                </span>
                              </div>
                            </td>

                            <td className="px-5 py-4">
                              <span
                                className={`inline-block whitespace-nowrap rounded-md border px-2.5 py-1 text-[12px] font-semibold ${TRACK_DARK_BADGE[sub.trackId]}`}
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
                                        className="w-7 shrink-0 font-mono text-[11px] font-semibold text-[#8E96AB]"
                                        aria-hidden="true"
                                      >
                                        GK{i + 1}
                                      </span>
                                      <div className="relative flex items-center">
                                        <select
                                          value={jid}
                                          onChange={(e) =>
                                            void handleSwapOrBackup(
                                              sub.id,
                                              e.target.value,
                                              jid,
                                              "swap"
                                            )
                                          }
                                          style={CLEAN_SELECT_STYLE}
                                          className="dark-input w-[240px] appearance-none truncate whitespace-nowrap py-1.5 pr-8 text-[13px]"
                                          aria-label={`Giám khảo ${i + 1} cho bài ${sub.id}`}
                                        >
                                          {selectedOutsidePool && (
                                            <option
                                              key={selectedOutsidePool.id}
                                              value={selectedOutsidePool.id}
                                              className="bg-[#12141A] text-white"
                                            >
                                              {selectedOutsidePool.name} ·{" "}
                                              {shortSchoolLabel(
                                                selectedOutsidePool.affiliationUniversity
                                              )}{" "}
                                              (
                                              {loadMap[
                                                selectedOutsidePool.id
                                              ] ?? 0}
                                              /
                                              {selectedOutsidePool.maxCapacity})
                                              (Dự phòng)
                                            </option>
                                          )}
                                          {pool.map((pj) => (
                                            <option
                                              key={pj.id}
                                              value={pj.id}
                                              className="bg-[#12141A] text-white"
                                            >
                                              {pj.name} ·{" "}
                                              {shortSchoolLabel(
                                                pj.affiliationUniversity
                                              )}{" "}
                                              ({loadMap[pj.id] ?? 0}/
                                              {pj.maxCapacity})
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
                                          className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-[#9BA3B8]"
                                          aria-hidden="true"
                                        >
                                          <polyline points="4 6 8 10 12 6" />
                                        </svg>
                                      </div>
                                    </div>
                                  );
                                })}

                                {/* Backup judge slot */}
                                {sub.assignedJudgeIds.length < 2 && (
                                  <div className="flex items-center gap-2">
                                    <span
                                      className="w-7 shrink-0 font-mono text-[11px] font-semibold text-amber-300"
                                      aria-hidden="true"
                                    >
                                      DP
                                    </span>
                                    <div className="relative flex items-center">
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
                                        style={CLEAN_SELECT_STYLE}
                                        className="dark-input w-[240px] appearance-none truncate whitespace-nowrap border-amber-500/60 bg-amber-500/10 py-1.5 pr-8 text-[13px] font-medium text-amber-200"
                                        aria-label={`Thêm giám khảo dự phòng cho bài ${sub.id}`}
                                      >
                                        <option
                                          value=""
                                          className="bg-[#12141A] text-amber-200"
                                        >
                                          + Thêm giám khảo dự phòng...
                                        </option>
                                        {backupPool.map((bj) => (
                                          <option
                                            key={bj.id}
                                            value={bj.id}
                                            className="bg-[#12141A] text-white"
                                          >
                                            {bj.name} ·{" "}
                                            {shortSchoolLabel(
                                              bj.affiliationUniversity
                                            )}{" "}
                                            ({loadMap[bj.id] ?? 0}/
                                            {bj.maxCapacity})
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
                                        className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-amber-300"
                                        aria-hidden="true"
                                      >
                                        <polyline points="4 6 8 10 12 6" />
                                      </svg>
                                    </div>
                                  </div>
                                )}

                                {rowError?.subId === sub.id && (
                                  <div
                                    role="alert"
                                    className="flex max-w-[276px] items-start gap-2 rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-[12px] font-medium text-rose-200"
                                  >
                                    <svg
                                      viewBox="0 0 16 16"
                                      fill="none"
                                      stroke="currentColor"
                                      strokeWidth={1.9}
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-300"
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
                                <div className="inline-flex max-w-[240px] items-start gap-1.5 rounded-lg border border-purple-400/35 bg-purple-500/15 px-2.5 py-1.5 font-medium text-purple-200">
                                  <svg
                                    viewBox="0 0 16 16"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth={1.8}
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-purple-300"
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
                                <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/15 px-2.5 py-1 font-medium text-emerald-200">
                                  <svg
                                    viewBox="0 0 16 16"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth={1.9}
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    className="h-3.5 w-3.5 text-emerald-300"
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
            <div className="dark-card flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-300">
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
                <p className="text-[14px] leading-relaxed text-[#A8B0C4]">
                  Các ca trùng{" "}
                  <strong className="font-semibold text-white">
                    IP + cùng thiết bị
                  </strong>{" "}
                  hoặc trùng email đăng ký đã được chặn tự động. Chỉ các ca{" "}
                  <strong className="font-semibold text-white">
                    trùng IP nhưng khác thiết bị
                  </strong>{" "}
                  (Wi-Fi KTX / trường học) mới cần BTC duyệt hoặc thu hồi phiên
                  tạm.
                </p>
              </div>

              <div className="flex shrink-0 flex-wrap gap-2 text-[12px] font-semibold">
                <span className="rounded-full border border-amber-500/35 bg-amber-500/15 px-3 py-1 text-amber-200">
                  {scopedPendingCount} chờ duyệt
                </span>
                <span className="rounded-full border border-rose-500/35 bg-rose-500/15 px-3 py-1 text-rose-200">
                  {scopedBlockedCount} đã chặn
                </span>
                <span className="rounded-full border border-emerald-500/35 bg-emerald-500/15 px-3 py-1 text-emerald-200">
                  {scopedApprovedCount} đã duyệt
                </span>
              </div>
            </div>

            {scopedAlerts.length === 0 ? (
              <div className="dark-card p-12 text-center text-[15px] text-[#9BA3B8]">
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
                    ? "border-l-4 border-l-emerald-500"
                    : isBlocked
                      ? "border-l-4 border-l-rose-500"
                      : "border-l-4 border-l-amber-500";

                  return (
                    <article
                      key={alert.id}
                      className={`dark-card overflow-hidden p-5 sm:p-6 ${accentBorderClass}`}
                    >
                      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
                        <div className="min-w-0 flex-1 space-y-3.5">
                          <div className="flex flex-wrap items-center gap-2 text-[12px]">
                            <span className="rounded bg-[#3350C8]/25 px-2 py-0.5 font-mono font-semibold text-[#C6D2FF]">
                              {alert.id}
                            </span>
                            <span
                              className={
                                !isSharedWifi
                                  ? "rounded-full border border-rose-500/35 bg-rose-500/15 px-2.5 py-0.5 font-semibold text-rose-200"
                                  : "rounded-full border border-amber-500/35 bg-amber-500/15 px-2.5 py-0.5 font-semibold text-amber-200"
                              }
                            >
                              {!isSharedWifi
                                ? "Chặn tự động"
                                : "Trùng IP Wi-Fi chung"}
                            </span>
                            <span
                              className={
                                isApproved
                                  ? "rounded-full border border-emerald-500/35 bg-emerald-500/15 px-2.5 py-0.5 font-semibold text-emerald-200"
                                  : alert.status === "BLOCKED_CONFIRMED"
                                    ? "rounded-full border border-rose-500/35 bg-rose-500/15 px-2.5 py-0.5 font-semibold text-rose-200"
                                    : "rounded-full border border-amber-500/35 bg-amber-500/15 px-2.5 py-0.5 font-semibold text-amber-200"
                              }
                            >
                              {alert.status === "PENDING"
                                ? "Chờ duyệt"
                                : alert.status === "BLOCKED_CONFIRMED"
                                  ? "Đã chặn & thu hồi"
                                  : "Đã duyệt Wi-Fi chung"}
                            </span>
                            {alert.attemptsCount && alert.attemptsCount > 1 && (
                              <span className="rounded-full border border-rose-500/40 bg-rose-500/15 px-2.5 py-0.5 font-mono font-semibold text-rose-200">
                                ×{alert.attemptsCount} lần thử
                              </span>
                            )}
                            <span className="font-mono text-[#8E96AB]">
                              · {formatIsoTime(alert.createdAt)}
                            </span>
                          </div>

                          <div className="text-[16px] font-semibold text-white">
                            {alert.suspectName}{" "}
                            <span className="break-all font-mono text-[13px] font-normal text-[#9BA3B8]">
                              ({alert.suspectEmail})
                            </span>{" "}
                            <span
                              className="text-[#8E96AB]"
                              aria-hidden="true"
                            >
                              →
                            </span>{" "}
                            đội{" "}
                            <span className="text-[#93B4FF]">
                              {alert.targetTeamName}
                            </span>
                          </div>

                          {/* Side-by-Side IP / Device Comparison Panel */}
                          <div className="grid gap-3 sm:grid-cols-2">
                            <div className="rounded-xl border border-[#262A36] bg-[#14161A] p-3.5 text-[13px]">
                              <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wider text-[#8E96AB]">
                                <span>Phiên bị gắn cờ</span>
                                <span className="shrink-0 font-mono text-white">
                                  {alert.ipAddress}
                                </span>
                              </div>
                              <div className="mt-2 space-y-1 text-[#C6CCE0]">
                                <div>
                                  <span className="text-[#8E96AB]">Mạng: </span>
                                  <strong className="font-medium text-white">
                                    {alert.networkLabel}
                                  </strong>
                                </div>
                                <div>
                                  <span className="text-[#8E96AB]">
                                    Thiết bị:{" "}
                                  </span>
                                  <span className="font-mono text-[12px] font-medium text-white">
                                    {alert.deviceLabel}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="rounded-xl border border-[#262A36] bg-[#14161A] p-3.5 text-[13px]">
                              <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wider text-[#8E96AB]">
                                <span>Phiên gốc khớp tín hiệu</span>
                                <span
                                  className={
                                    sameDevice
                                      ? "shrink-0 whitespace-nowrap rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-rose-200"
                                      : "shrink-0 whitespace-nowrap rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-200"
                                  }
                                >
                                  {sameDevice
                                    ? "Trùng thiết bị"
                                    : "Khác thiết bị"}
                                </span>
                              </div>
                              <div className="mt-2 space-y-1 text-[#C6CCE0]">
                                <div>
                                  <span className="text-[#8E96AB]">
                                    Thí sinh gốc:{" "}
                                  </span>
                                  <strong className="font-medium text-white">
                                    {alert.matchedOriginalName}
                                  </strong>{" "}
                                  <span className="text-[#8E96AB]">
                                    ({alert.matchedOriginalTeam})
                                  </span>
                                </div>
                                <div>
                                  <span className="text-[#8E96AB]">
                                    Thiết bị gốc:{" "}
                                  </span>
                                  <span className="font-mono text-[12px] font-medium text-white">
                                    {alert.matchedDeviceLabel}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>

                          <p className="text-[14px] leading-relaxed text-[#A8B0C4]">
                            {alert.reasonVi}
                          </p>
                        </div>

                        {/* Moderation Actions */}
                        <div className="flex shrink-0 flex-wrap items-center gap-2.5 text-[14px] lg:flex-col lg:items-stretch">
                          {isSharedWifi ? (
                            alert.status === "BLOCKED_CONFIRMED" ? (
                              <>
                                <span className="inline-flex items-center justify-center gap-1.5 rounded-[10px] border border-rose-500/40 bg-rose-500/15 px-4 py-2 font-semibold text-rose-200">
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
                                  <div className="space-y-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-[12px]">
                                    <div className="font-medium text-amber-200">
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
                                        className="dark-btn-primary px-3 py-1.5 text-[12px]"
                                      >
                                        Xác nhận duyệt Wi-Fi chung
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setReopenAlertId(null)}
                                        className="dark-btn-outline px-3 py-1.5 text-[12px]"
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
                                    className="dark-btn-outline py-2 text-[13px] text-[#C6CCE0]"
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
                                  className="inline-flex items-center justify-center gap-1.5 rounded-[10px] border border-[#323746] bg-[#14161A] px-4 py-2 font-medium text-[#D1D6E4] transition-colors hover:border-rose-500/60 hover:bg-rose-500/15 hover:text-rose-200"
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
                                  <span>Chặn tài khoản trùng</span>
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
                                      ? "inline-flex cursor-default items-center justify-center gap-1.5 rounded-[10px] border border-emerald-500/40 bg-emerald-500/15 px-4 py-2 font-semibold text-emerald-200"
                                      : "dark-btn-primary py-2"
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
                            <span className="inline-flex items-center gap-1.5 rounded-[10px] border border-rose-500/40 bg-rose-500/15 px-4 py-2 font-semibold text-rose-200">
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

        {/* TAB 3: USER COMPETITION SUGGESTIONS */}
        {tab === "suggestions" && (
          <div
            id="org-panel-suggestions"
            role="tabpanel"
            aria-labelledby="org-tab-suggestions"
            className="mt-7 space-y-5"
          >
            <div className="dark-card flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-[18px] font-semibold text-white">
                  Đề xuất cuộc thi từ cộng đồng ({suggestions.length})
                </h2>
                <p className="mt-1 text-[14px] text-[#A8B0C4]">
                  Các đường dẫn và tên cuộc thi do học sinh, sinh viên gửi từ
                  trang Cuộc thi để đội ngũ nội dung kiểm duyệt và đăng tải
                  trong 24 giờ.
                </p>
              </div>
            </div>

            {suggestions.length === 0 ? (
              <div className="dark-card flex flex-col items-center p-12 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#252935] text-[#93B4FF]">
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
                    <path d="M12 3a6.5 6.5 0 0 0-3.8 11.7V17a1 1 0 0 0 1 1h5.6a1 1 0 0 0 1-1v-2.3A6.5 6.5 0 0 0 12 3z" />
                    <line x1="9.5" y1="21" x2="14.5" y2="21" />
                  </svg>
                </div>
                <p className="mt-4 text-[16px] font-semibold text-white">
                  Chưa có đề xuất cuộc thi nào
                </p>
                <p className="mt-1 max-w-md text-[14px] text-[#9BA3B8]">
                  Khi người dùng gửi tên hoặc đường dẫn cuộc thi mới ở mục
                  &ldquo;Không thấy cuộc thi bạn quan tâm?&rdquo;, danh sách sẽ
                  hiển thị ngay tại đây.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {suggestions.map((sug) => {
                  const linkable = isHttpUrl(sug.input);
                  return (
                    <article
                      key={sug.id}
                      className="dark-card flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2 text-[12px]">
                          <span className="rounded bg-[#3350C8]/25 px-2 py-0.5 font-mono font-semibold text-[#C6D2FF]">
                            {sug.id}
                          </span>
                          <span
                            className={
                              sug.status === "reviewed"
                                ? "rounded-full border border-emerald-500/35 bg-emerald-500/15 px-2.5 py-0.5 font-semibold text-emerald-200"
                                : "rounded-full border border-amber-500/35 bg-amber-500/15 px-2.5 py-0.5 font-semibold text-amber-200"
                            }
                          >
                            {sug.status === "reviewed"
                              ? "Đã xem xét"
                              : "Chờ kiểm duyệt"}
                          </span>
                          <span className="font-mono text-[#8E96AB]">
                            · {formatIsoTime(sug.submittedAt)}
                          </span>
                        </div>

                        <div className="break-words text-[15px] font-medium text-white">
                          {linkable ? (
                            <a
                              href={sug.input.trim()}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 text-[#93B4FF] underline underline-offset-2 hover:text-white"
                            >
                              <span className="break-all">{sug.input}</span>
                              <svg
                                viewBox="0 0 16 16"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth={1.8}
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                className="h-3.5 w-3.5 shrink-0"
                                aria-hidden="true"
                              >
                                <path d="M6.5 3.5H3.5v9h9v-3" />
                                <polyline points="9 2.5 13.5 2.5 13.5 7" />
                                <line x1="7" y1="9" x2="13.5" y2="2.5" />
                              </svg>
                            </a>
                          ) : (
                            <span>{sug.input}</span>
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
