"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { signOut as firebaseSignOut } from "@firebase/auth";
import { getFirebaseAuth } from "@/lib/firebase/client";
import { INITIAL_COMPETITIONS, TRACK_MAP } from "@/lib/mock-data";
import { isJudgeClassification } from "@/lib/judging";
import { JudgeClassification, JudgeEvaluation, TrackId } from "@/lib/types";

interface JudgeSubmission {
  id: string;
  competitionId: string;
  teamName: string;
  university: string;
  trackId: TrackId;
  projectTitle: string;
  tagline: string;
  pitchDeckUrl: string;
  demoUrl: string;
  submittedAt: string;
  evaluation: JudgeEvaluation | null;
}

interface JudgeDashboardResponse {
  judge?: { id: string; email: string; name: string };
  submissions?: JudgeSubmission[];
  error?: string;
}

const CLASSIFICATION_LABELS: Record<JudgeClassification, string> = {
  advance: "Đề xuất vào vòng tiếp",
  consider: "Cân nhắc thêm",
  reject: "Không đề xuất",
};

function formatDate(value: string) {
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime())
    ? value
    : new Intl.DateTimeFormat("vi-VN", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(parsed);
}

export default function JudgePage() {
  const [judgeName, setJudgeName] = useState("");
  const [submissions, setSubmissions] = useState<JudgeSubmission[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [scores, setScores] = useState<number[]>([]);
  const [classification, setClassification] =
    useState<JudgeClassification>("consider");
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "pending" | "reviewed">("all");

  const loadSubmissions = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/judge/submissions", {
        cache: "no-store",
      });
      if (response.status === 401) {
        window.location.assign("/judge/login");
        return;
      }
      const data = (await response.json()) as JudgeDashboardResponse;
      if (!response.ok) throw new Error(data.error ?? "Không tải được dữ liệu.");
      setJudgeName(data.judge?.name ?? "");
      setSubmissions(data.submissions ?? []);
      setSelectedId((current) =>
        current && data.submissions?.some((item) => item.id === current)
          ? current
          : (data.submissions?.[0]?.id ?? null)
      );
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Không tải được danh sách bài được phân công."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSubmissions();
  }, [loadSubmissions]);

  const selectedSubmission = submissions.find(
    (submission) => submission.id === selectedId
  );
  const criteria = selectedSubmission
    ? TRACK_MAP[selectedSubmission.trackId].criteriaVi
    : [];
  const visibleSubmissions = useMemo(
    () =>
      submissions.filter((submission) => {
        if (filter === "pending") return !submission.evaluation;
        if (filter === "reviewed") return Boolean(submission.evaluation);
        return true;
      }),
    [filter, submissions]
  );

  useEffect(() => {
    if (!selectedSubmission) {
      setScores([]);
      setClassification("consider");
      setComment("");
      return;
    }
    setScores(
      selectedSubmission.evaluation?.scores ??
        TRACK_MAP[selectedSubmission.trackId].criteriaVi.map(() => 5)
    );
    setClassification(
      selectedSubmission.evaluation?.classification ?? "consider"
    );
    setComment(selectedSubmission.evaluation?.comment ?? "");
  }, [selectedSubmission]);

  async function saveEvaluation() {
    if (!selectedSubmission) return;
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const response = await fetch("/api/judge/evaluations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          submissionId: selectedSubmission.id,
          scores,
          classification,
          comment,
        }),
      });
      const data = (await response.json()) as {
        evaluation?: JudgeEvaluation;
        error?: string;
      };
      if (!response.ok || !data.evaluation) {
        throw new Error(data.error ?? "Không lưu được phiếu chấm.");
      }
      setSubmissions((current) =>
        current.map((submission) =>
          submission.id === selectedSubmission.id
            ? { ...submission, evaluation: data.evaluation ?? null }
            : submission
        )
      );
      setNotice("Đã lưu phiếu chấm. Bạn có thể cập nhật lại trước hạn chấm.");
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Không lưu được phiếu chấm."
      );
    } finally {
      setSaving(false);
    }
  }

  async function logout() {
    const response = await fetch("/api/judge/logout", { method: "POST" });
    if (!response.ok) {
      setError("Không đăng xuất được. Vui lòng thử lại.");
      return;
    }
    await firebaseSignOut(getFirebaseAuth());
    window.location.assign("/judge/login");
  }

  const reviewedCount = submissions.filter(
    (submission) => submission.evaluation
  ).length;

  return (
    <main className="min-h-screen bg-[#111318] px-4 py-6 text-white sm:px-6 sm:py-9">
      <div className="mx-auto max-w-[1380px]">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <Link
              className="text-xs font-bold uppercase tracking-[0.16em] text-[#AEBBFF]"
              href="/"
            >
              hustly.space · Cổng giám khảo
            </Link>
            <h1 className="mt-2 text-2xl font-bold tracking-[-0.03em] sm:text-3xl">
              Bài được phân công
            </h1>
            <p className="mt-1 text-sm text-[#A3ACC2]">
              Xin chào {judgeName || "Giám khảo"} · Chỉ bạn mới thấy các bài
              được phân công cho tài khoản này.
            </p>
          </div>
          <button
            className="rounded-full border border-white/15 px-4 py-2 text-sm font-semibold text-[#DCE2F7] transition hover:bg-white/[0.08]"
            onClick={() => void logout()}
            type="button"
          >
            Đăng xuất
          </button>
        </header>

        <section className="mt-5 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-[#191B21] p-4">
            <p className="text-xs text-[#A3ACC2]">Tổng bài được giao</p>
            <p className="mt-2 text-2xl font-bold">{submissions.length}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#191B21] p-4">
            <p className="text-xs text-[#A3ACC2]">Đã chấm</p>
            <p className="mt-2 text-2xl font-bold text-emerald-300">
              {reviewedCount}
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#191B21] p-4">
            <p className="text-xs text-[#A3ACC2]">Còn cần chấm</p>
            <p className="mt-2 text-2xl font-bold text-amber-200">
              {submissions.length - reviewedCount}
            </p>
          </div>
        </section>

        {error && (
          <p
            className="mt-4 rounded-xl border border-rose-400/25 bg-rose-400/10 px-4 py-3 text-sm text-rose-200"
            role="alert"
          >
            {error}
          </p>
        )}
        {notice && (
          <p
            className="mt-4 rounded-xl border border-emerald-400/25 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-200"
            role="status"
          >
            {notice}
          </p>
        )}

        <div className="mt-5 grid gap-5 lg:grid-cols-[360px_minmax(0,1fr)]">
          <aside className="rounded-2xl border border-white/10 bg-[#191B21] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-bold">Danh sách bài</h2>
              <div className="flex gap-1 rounded-full bg-[#111318] p-1">
                {(
                  [
                    ["all", "Tất cả"],
                    ["pending", "Chưa chấm"],
                    ["reviewed", "Đã chấm"],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    aria-pressed={filter === key}
                    className={
                      filter === key
                        ? "rounded-full bg-white px-2.5 py-1 text-[10px] font-bold text-[#151515]"
                        : "rounded-full px-2.5 py-1 text-[10px] text-[#A3ACC2]"
                    }
                    key={key}
                    onClick={() => setFilter(key)}
                    type="button"
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            {loading ? (
              <p className="py-10 text-center text-sm text-[#A3ACC2]">
                Đang tải danh sách...
              </p>
            ) : visibleSubmissions.length === 0 ? (
              <p className="py-10 text-center text-sm leading-6 text-[#A3ACC2]">
                Chưa có bài nào trong mục này. BTC sẽ phân công bài thi cho bạn.
              </p>
            ) : (
              <ul className="mt-4 space-y-2">
                {visibleSubmissions.map((submission) => (
                  <li key={submission.id}>
                    <button
                      aria-pressed={selectedId === submission.id}
                      className={`w-full rounded-xl border p-3 text-left transition ${
                        selectedId === submission.id
                          ? "border-[#8295FF]/55 bg-[#293258]/55"
                          : "border-white/[0.08] bg-[#13151A] hover:border-white/20"
                      }`}
                      onClick={() => setSelectedId(submission.id)}
                      type="button"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-white">
                            {submission.teamName}
                          </p>
                          <p className="mt-1 text-xs text-[#A3ACC2]">
                            {submission.projectTitle}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-full bg-white/[0.08] px-2 py-1 text-[10px] text-[#DCE2F7]">
                          {submission.evaluation ? "Đã chấm" : "Chưa chấm"}
                        </span>
                      </div>
                      <p className="mt-2 text-[10px] text-[#858DA4]">
                        {INITIAL_COMPETITIONS.find(
                          (competition) =>
                            competition.id === submission.competitionId
                        )?.title ?? submission.competitionId}
                        {" · "}
                        {TRACK_MAP[submission.trackId].shortLabel}
                      </p>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </aside>

          <section className="min-w-0 rounded-2xl border border-white/10 bg-[#191B21] p-4 sm:p-6">
            {!selectedSubmission ? (
              <div className="flex min-h-[360px] items-center justify-center text-center text-sm text-[#A3ACC2]">
                Chọn một bài ở danh sách để xem hồ sơ và chấm điểm.
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-5">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#AEBBFF]">
                      {TRACK_MAP[selectedSubmission.trackId].shortLabel} ·{" "}
                      {selectedSubmission.id}
                    </p>
                    <h2 className="mt-2 text-xl font-bold tracking-[-0.025em]">
                      {selectedSubmission.projectTitle}
                    </h2>
                    <p className="mt-1 text-sm text-[#A3ACC2]">
                      {selectedSubmission.teamName} · {selectedSubmission.university}
                    </p>
                  </div>
                  <p className="text-xs text-[#858DA4]">
                    Nộp {formatDate(selectedSubmission.submittedAt)}
                  </p>
                </div>

                {selectedSubmission.tagline && (
                  <p className="mt-4 text-sm leading-6 text-[#DCE2F7]">
                    {selectedSubmission.tagline}
                  </p>
                )}
                <div className="mt-4 flex flex-wrap gap-2">
                  {selectedSubmission.pitchDeckUrl && (
                    <a
                      className="rounded-full border border-white/15 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/[0.08]"
                      href={selectedSubmission.pitchDeckUrl}
                      rel="noopener noreferrer"
                      target="_blank"
                    >
                      Mở hồ sơ dự thi ↗
                    </a>
                  )}
                  {selectedSubmission.demoUrl && (
                    <a
                      className="rounded-full border border-white/15 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/[0.08]"
                      href={selectedSubmission.demoUrl}
                      rel="noopener noreferrer"
                      target="_blank"
                    >
                      Mở sản phẩm / demo ↗
                    </a>
                  )}
                </div>

                <div className="mt-6">
                  <h3 className="text-sm font-bold">Phiếu chấm theo tiêu chí</h3>
                  <p className="mt-1 text-xs text-[#A3ACC2]">
                    Chấm từng tiêu chí theo thang 1–10. Chỉ BTC và bạn có quyền
                    truy cập phiếu này.
                  </p>
                  <div className="mt-4 space-y-3">
                    {criteria.map((criterion, index) => (
                      <label
                        className="grid gap-2 rounded-xl border border-white/[0.08] bg-[#13151A] p-3 sm:grid-cols-[1fr_auto] sm:items-center"
                        key={`${index}-${criterion}`}
                      >
                        <span className="text-sm text-[#DCE2F7]">
                          <span className="mr-2 text-xs font-bold text-[#8998ED]">
                            {index + 1}.
                          </span>
                          {criterion}
                        </span>
                        <span className="flex items-center gap-2">
                          <span className="text-[10px] text-[#858DA4]">Điểm</span>
                          <select
                            className="rounded-lg border border-white/15 bg-[#22252C] px-2.5 py-2 text-sm text-white outline-none focus:border-[#8295FF]"
                            onChange={(event) =>
                              setScores((current) =>
                                current.map((score, scoreIndex) =>
                                  scoreIndex === index
                                    ? Number(event.target.value)
                                    : score
                                )
                              )
                            }
                            value={scores[index] ?? 5}
                          >
                            {Array.from({ length: 10 }, (_, scoreIndex) => (
                              <option key={scoreIndex + 1} value={scoreIndex + 1}>
                                {scoreIndex + 1}
                              </option>
                            ))}
                          </select>
                          <span className="text-[10px] text-[#858DA4]">/ 10</span>
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <label className="block text-xs font-semibold text-[#C7CEE0]">
                    Phân loại đề xuất
                    <select
                      className="mt-2 w-full rounded-lg border border-white/15 bg-[#22252C] px-3 py-2.5 text-sm text-white outline-none focus:border-[#8295FF]"
                      onChange={(event) => {
                        if (isJudgeClassification(event.target.value)) {
                          setClassification(event.target.value);
                        }
                      }}
                      value={classification}
                    >
                      {Object.entries(CLASSIFICATION_LABELS).map(
                        ([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        )
                      )}
                    </select>
                  </label>
                  <label className="block text-xs font-semibold text-[#C7CEE0]">
                    Nhận xét cho BTC / hội đồng
                    <textarea
                      className="mt-2 min-h-[82px] w-full resize-y rounded-lg border border-white/15 bg-[#22252C] px-3 py-2.5 text-sm text-white outline-none placeholder:text-[#777F93] focus:border-[#8295FF]"
                      maxLength={2000}
                      onChange={(event) => setComment(event.target.value)}
                      placeholder="Ghi chú điểm mạnh, rủi ro hoặc câu hỏi cần làm rõ..."
                      value={comment}
                    />
                  </label>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
                  <p className="text-xs text-[#858DA4]">
                    {selectedSubmission.evaluation
                      ? `Cập nhật lần cuối ${formatDate(selectedSubmission.evaluation.updatedAt)}`
                      : "Phiếu chấm chưa được gửi"}
                  </p>
                  <button
                    className="rounded-full bg-white px-5 py-2.5 text-sm font-bold text-[#151515] transition hover:bg-[#E9ECFF] disabled:cursor-not-allowed disabled:opacity-60"
                    disabled={saving || scores.length !== criteria.length}
                    onClick={() => void saveEvaluation()}
                    type="button"
                  >
                    {saving ? "Đang lưu..." : "Lưu phiếu chấm"}
                  </button>
                </div>
              </>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
