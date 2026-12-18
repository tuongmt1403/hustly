"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { signOut as firebaseSignOut } from "@firebase/auth";
import { HACK_TRACKS } from "@/lib/mock-data";
import { getFirebaseAuth } from "@/lib/firebase/client";
import { TrackId } from "@/lib/types";

type Competition = {
  id: string;
  slug: string;
  title: string;
  organizer: string;
  hostMode: "hosted" | "external";
  type: "hackathon" | "case" | "pitch" | "research";
  status: "open" | "ongoing" | "upcoming" | "ended";
  location: string;
  timeline: string;
  deadline: string;
  prizePool: string;
  participantsCount: number;
  summaryVi: string;
  externalUrl?: string;
  isPublished: boolean;
};

type Inquiry = {
  id: string;
  company_name: string;
  contact_name: string;
  email: string;
  message: string;
  status: string;
  created_at: string;
};

type Overview = {
  activeParticipants: number;
  teams: number;
  submissions: number;
  pendingReview: number;
  progressByCompetition: Record<
    string,
    { participants: number; teams: number; submissions: number; pendingReview: number }
  >;
};

const EMPTY_FORM = {
  slug: "",
  title: "",
  organizer: "",
  hostMode: "hosted",
  type: "hackathon",
  status: "upcoming",
  location: "",
  timeline: "",
  deadline: "",
  prizePool: "",
  summaryVi: "",
  externalUrl: "",
  externalSourceLabel: "",
};

async function readJson<T>(response: Response): Promise<T> {
  const data = (await response.json()) as T & { error?: string };
  if (!response.ok) throw new Error(data.error ?? "Có lỗi xảy ra.");
  return data;
}

export default function AdminPage() {
  const [email, setEmail] = useState<string | null>(null);
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [overview, setOverview] = useState<Overview | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [selectedTracks, setSelectedTracks] = useState<TrackId[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<"overview" | "competitions" | "inquiries">("overview");
  const [competitionQuery, setCompetitionQuery] = useState("");
  const [competitionFilter, setCompetitionFilter] = useState("all");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const sessionRes = await fetch("/api/admin/session", { cache: "no-store" });
      const session = await readJson<{ authenticated: boolean; email: string | null }>(sessionRes);
      if (!session.authenticated) {
        window.location.assign("/admin/login");
        return;
      }
      const [competitionsRes, inquiriesRes, overviewRes] = await Promise.all([
        fetch("/api/admin/competitions", { cache: "no-store" }),
        fetch("/api/admin/sponsor-inquiries", { cache: "no-store" }),
        fetch("/api/admin/overview", { cache: "no-store" }),
      ]);
      const competitionsData = await readJson<{ competitions: Competition[] }>(competitionsRes);
      const inquiriesData = await readJson<{ inquiries: Inquiry[] }>(inquiriesRes);
      const overviewData = await readJson<Overview>(overviewRes);
      setEmail(session.email);
      setCompetitions(competitionsData.competitions);
      setInquiries(inquiriesData.inquiries);
      setOverview(overviewData);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Không tải được dữ liệu Admin.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const publishedCount = useMemo(
    () => competitions.filter((competition) => competition.isPublished).length,
    [competitions]
  );
  const activeCount = useMemo(
    () => competitions.filter((competition) => competition.status === "ongoing").length,
    [competitions]
  );
  const newInquiries = useMemo(
    () => inquiries.filter((inquiry) => inquiry.status === "new").length,
    [inquiries]
  );
  const filteredCompetitions = useMemo(() => {
    const query = competitionQuery.trim().toLowerCase();
    return competitions.filter((competition) => {
      const matchesQuery =
        !query ||
        [competition.title, competition.organizer, competition.slug].some((value) =>
          value.toLowerCase().includes(query)
        );
      const matchesFilter =
        competitionFilter === "all" ||
        (competitionFilter === "published" && competition.isPublished) ||
        (competitionFilter === "draft" && !competition.isPublished) ||
        competition.status === competitionFilter;
      return matchesQuery && matchesFilter;
    });
  }, [competitionFilter, competitionQuery, competitions]);

  async function createCompetition(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const response = await fetch("/api/admin/competitions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, tracks: selectedTracks, isPublished: false }),
      });
      await readJson<{ competition: Competition }>(response);
      setForm(EMPTY_FORM);
      setSelectedTracks([]);
      setNotice("Đã tạo bản nháp cuộc thi.");
      await loadData();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Không tạo được cuộc thi.");
    } finally {
      setBusy(false);
    }
  }

  async function updateCompetition(id: string, updates: { isPublished?: boolean; status?: string }) {
    setError(null);
    try {
      await readJson(
        await fetch(`/api/admin/competitions/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updates),
        })
      );
      await loadData();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Không cập nhật được cuộc thi.");
    }
  }

  async function updateInquiry(id: string, status: string) {
    setError(null);
    try {
      await readJson(
        await fetch("/api/admin/sponsor-inquiries", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id, status }),
        })
      );
      await loadData();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Không cập nhật được yêu cầu.");
    }
  }

  async function logout() {
    const response = await fetch("/api/admin/logout", { method: "POST" });
    if (!response.ok) {
      setError("Không đăng xuất được. Vui lòng thử lại.");
      return;
    }
    await firebaseSignOut(getFirebaseAuth());
    window.location.assign("/admin/login");
  }

  async function openOrganizerTools() {
    setError(null);
    try {
      const response = await fetch("/api/admin/organizer-session", {
        method: "POST",
      });
      await readJson(response);
      window.location.assign("/organizer");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Không thể mở nghiệp vụ BTC.");
    }
  }

  if (loading) {
    return <div className="min-h-[60vh] px-6 py-16 text-center text-[#5A6278]">Đang tải bảng điều khiển...</div>;
  }

  return (
    <section className="min-h-screen bg-[#F6F7FB] px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#3350C8]">Platform Admin</p>
            <h1 className="mt-2 font-display text-3xl font-bold text-[#0B0F1C]">Quản trị Hustly</h1>
            <p className="mt-2 text-sm text-[#5A6278]">{email ?? "Tài khoản Admin"}</p>
          </div>
          <div className="flex gap-2">
            <button className="rounded-lg border border-[#D5D9E5] bg-white px-4 py-2 text-sm font-semibold text-[#22283A]" onClick={openOrganizerTools} type="button">
              Nghiệp vụ BTC
            </button>
            <button className="rounded-lg border border-[#D5D9E5] bg-white px-4 py-2 text-sm font-semibold text-[#22283A]" onClick={logout} type="button">
              Đăng xuất
            </button>
          </div>
        </header>

        <nav aria-label="Khu vực quản trị" className="mt-8 flex flex-wrap gap-2 rounded-xl border border-[#E3E6EF] bg-white p-2">
          {([
            ["overview", "Tổng quan"],
            ["competitions", "Quản lý cuộc thi"],
            ["inquiries", `Yêu cầu hợp tác${newInquiries ? ` (${newInquiries})` : ""}`],
          ] as const).map(([view, label]) => (
            <button
              className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${activeView === view ? "bg-[#3350C8] text-white" : "text-[#5A6278] hover:bg-[#F0F2F8]"}`}
              key={view}
              onClick={() => setActiveView(view)}
              type="button"
            >
              {label}
            </button>
          ))}
        </nav>

        {error && <p className="mt-5 rounded-lg bg-red-50 p-3 text-sm text-red-800" role="alert">{error}</p>}
        {notice && <p className="mt-5 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800" role="status">{notice}</p>}

        {activeView === "overview" && <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {[
            ["Người tham gia", overview?.activeParticipants ?? 0],
            ["Đội thi", overview?.teams ?? 0],
            ["Bài dự thi", overview?.submissions ?? 0],
            ["Chờ BTC duyệt", overview?.pendingReview ?? 0],
            ["Tổng cuộc thi", competitions.length],
            ["Đang diễn ra", activeCount],
            ["Yêu cầu tài trợ mới", newInquiries],
          ].map(([label, value]) => (
            <div className="rounded-xl border border-[#E3E6EF] bg-white p-5" key={label}>
              <p className="text-sm text-[#5A6278]">{label}</p>
              <p className="mt-2 text-3xl font-bold text-[#0B0F1C]">{value}</p>
            </div>
          ))}
        </div>}

        {activeView === "competitions" && <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(320px,0.7fr)]">
          <section className="rounded-xl border border-[#E3E6EF] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-[#0B0F1C]">Cuộc thi</h2>
                <p className="mt-1 text-sm text-[#5A6278]">{publishedCount} đã xuất bản · chỉ hiển thị dữ liệu từ Firestore.</p>
              </div>
            </div>
            <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_180px]">
              <input
                aria-label="Tìm cuộc thi"
                className="admin-input"
                onChange={(event) => setCompetitionQuery(event.target.value)}
                placeholder="Tìm theo tên, đơn vị hoặc slug"
                value={competitionQuery}
              />
              <select aria-label="Lọc cuộc thi" className="admin-input" onChange={(event) => setCompetitionFilter(event.target.value)} value={competitionFilter}>
                <option value="all">Tất cả</option>
                <option value="draft">Bản nháp</option>
                <option value="published">Đã xuất bản</option>
                <option value="upcoming">Sắp diễn ra</option>
                <option value="open">Mở đăng ký</option>
                <option value="ongoing">Đang diễn ra</option>
                <option value="ended">Đã kết thúc</option>
              </select>
            </div>
            <div className="mt-5 space-y-3">
              {filteredCompetitions.length === 0 && <p className="text-sm text-[#5A6278]">Không tìm thấy cuộc thi phù hợp.</p>}
              {filteredCompetitions.map((competition) => (
                <article className="rounded-lg border border-[#E7EAF1] p-4" key={competition.id}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-semibold text-[#0B0F1C]">{competition.title}</h3>
                      <p className="mt-1 text-sm text-[#5A6278]">{competition.organizer} · deadline {competition.deadline}</p>
                      <p className="mt-1 text-xs text-[#737B8F]">/{competition.slug} · {competition.isPublished ? "Đã xuất bản" : "Bản nháp"}</p>
                      <p className="mt-2 text-xs text-[#5A6278]">
                        {overview?.progressByCompetition[competition.id]?.participants ?? 0} người tham gia ·{" "}
                        {overview?.progressByCompetition[competition.id]?.teams ?? 0} đội ·{" "}
                        {overview?.progressByCompetition[competition.id]?.submissions ?? 0} bài nộp ·{" "}
                        {overview?.progressByCompetition[competition.id]?.pendingReview ?? 0} chờ duyệt
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        aria-label={`Trạng thái ${competition.title}`}
                        className="rounded-md border border-[#D5D9E5] bg-white px-2 py-1.5 text-sm"
                        onChange={(event) => void updateCompetition(competition.id, { status: event.target.value })}
                        value={competition.status}
                      >
                        <option value="upcoming">Sắp diễn ra</option>
                        <option value="open">Mở đăng ký</option>
                        <option value="ongoing">Đang diễn ra</option>
                        <option value="ended">Đã kết thúc</option>
                      </select>
                      <button
                        className="rounded-md bg-[#3350C8] px-3 py-1.5 text-sm font-semibold text-white"
                        onClick={() => void updateCompetition(competition.id, { isPublished: !competition.isPublished })}
                        type="button"
                      >
                        {competition.isPublished ? "Ẩn" : "Xuất bản"}
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <form className="space-y-3 rounded-xl border border-[#E3E6EF] bg-white p-5" onSubmit={createCompetition}>
            <div>
              <h2 className="text-xl font-bold text-[#0B0F1C]">Tạo cuộc thi</h2>
              <p className="mt-1 text-sm text-[#5A6278]">Cuộc thi tạo mới ở trạng thái nháp cho đến khi xuất bản.</p>
            </div>
            <label className="block text-sm font-medium text-[#22283A]">Tên cuộc thi<input aria-label="Tên cuộc thi" className="admin-input mt-1" placeholder="Tên cuộc thi" required value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></label>
            <label className="block text-sm font-medium text-[#22283A]">Đường dẫn<input aria-label="Slug cuộc thi" className="admin-input mt-1" placeholder="Slug (vd: hackathon-2027)" required value={form.slug} onChange={(event) => setForm({ ...form, slug: event.target.value })} /></label>
            <label className="block text-sm font-medium text-[#22283A]">Đơn vị tổ chức<input aria-label="Đơn vị tổ chức" className="admin-input mt-1" placeholder="Đơn vị tổ chức" required value={form.organizer} onChange={(event) => setForm({ ...form, organizer: event.target.value })} /></label>
            <div className="grid grid-cols-2 gap-3">
              <select aria-label="Hình thức tổ chức" className="admin-input" value={form.hostMode} onChange={(event) => setForm({ ...form, hostMode: event.target.value })}>
                <option value="hosted">Hustly tổ chức</option>
                <option value="external">Cuộc thi bên ngoài</option>
              </select>
              <select aria-label="Loại cuộc thi" className="admin-input" value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}>
                <option value="hackathon">Hackathon</option><option value="case">Case</option><option value="pitch">Pitch</option><option value="research">Nghiên cứu</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <select aria-label="Trạng thái cuộc thi" className="admin-input" value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>
                <option value="upcoming">Sắp diễn ra</option><option value="open">Mở đăng ký</option><option value="ongoing">Đang diễn ra</option><option value="ended">Đã kết thúc</option>
              </select>
              <input aria-label="Địa điểm" className="admin-input" placeholder="Địa điểm" required value={form.location} onChange={(event) => setForm({ ...form, location: event.target.value })} />
            </div>
            <input aria-label="Thời gian diễn ra" className="admin-input" placeholder="Thời gian (vd: 01/03 – 15/03/2027)" required value={form.timeline} onChange={(event) => setForm({ ...form, timeline: event.target.value })} />
            <label className="block text-xs font-medium text-[#5A6278]">Hạn chót<input className="admin-input mt-1" required type="date" value={form.deadline} onChange={(event) => setForm({ ...form, deadline: event.target.value })} /></label>
            <input aria-label="Giải thưởng" className="admin-input" placeholder="Giải thưởng" value={form.prizePool} onChange={(event) => setForm({ ...form, prizePool: event.target.value })} />
            <input aria-label="URL cuộc thi" className="admin-input" placeholder="URL cuộc thi (bắt buộc nếu external)" required={form.hostMode === "external"} type="url" value={form.externalUrl} onChange={(event) => setForm({ ...form, externalUrl: event.target.value })} />
            <textarea aria-label="Mô tả cuộc thi" className="admin-input min-h-24" placeholder="Mô tả cuộc thi" required value={form.summaryVi} onChange={(event) => setForm({ ...form, summaryVi: event.target.value })} />
            {form.hostMode === "hosted" && (
              <fieldset className="rounded-lg border border-[#E7EAF1] p-3">
                <legend className="px-1 text-sm font-medium text-[#22283A]">Track dự thi</legend>
                <div className="mt-1 grid gap-2 sm:grid-cols-2">
                  {HACK_TRACKS.map((track) => (
                    <label className="flex items-start gap-2 text-sm text-[#5A6278]" key={track.id}>
                      <input
                        checked={selectedTracks.includes(track.id)}
                        onChange={(event) =>
                          setSelectedTracks((current) =>
                            event.target.checked
                              ? [...current, track.id]
                              : current.filter((id) => id !== track.id)
                          )
                        }
                        type="checkbox"
                      />
                      {track.shortLabel}
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
            <button className="w-full rounded-lg bg-[#3350C8] px-4 py-2.5 font-semibold text-white disabled:opacity-60" disabled={busy} type="submit">
              {busy ? "Đang tạo..." : "Lưu bản nháp"}
            </button>
          </form>
        </div>}

        {activeView === "inquiries" && <section className="mt-8 rounded-xl border border-[#E3E6EF] bg-white p-5">
          <h2 className="text-xl font-bold text-[#0B0F1C]">Yêu cầu tài trợ / hợp tác</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-sm">
              <thead className="border-b border-[#E7EAF1] text-[#5A6278]"><tr><th className="py-2 pr-4">Đơn vị</th><th className="py-2 pr-4">Người liên hệ</th><th className="py-2 pr-4">Email liên hệ</th><th className="py-2 pr-4">Trạng thái</th><th className="py-2">Thời gian</th></tr></thead>
              <tbody>
                {inquiries.map((inquiry) => (
                  <tr className="border-b border-[#F0F1F5] align-top" key={inquiry.id}>
                    <td className="py-3 pr-4 font-medium">{inquiry.company_name}<p className="mt-1 max-w-xs whitespace-normal text-xs text-[#737B8F]">{inquiry.message}</p></td>
                    <td className="py-3 pr-4">{inquiry.contact_name}</td>
                    <td className="py-3 pr-4"><a className="text-[#3350C8] hover:underline" href={`mailto:${encodeURIComponent(inquiry.email)}`}>{inquiry.email}</a></td>
                    <td className="py-3 pr-4">
                      <select
                        aria-label={`Trạng thái yêu cầu từ ${inquiry.company_name}`}
                        className="rounded-md border border-[#D5D9E5] bg-white px-2 py-1.5"
                        onChange={(event) => void updateInquiry(inquiry.id, event.target.value)}
                        value={inquiry.status}
                      >
                        <option value="new">Mới</option>
                        <option value="contacted">Đã liên hệ</option>
                        <option value="closed">Đóng</option>
                        <option value="spam">Spam</option>
                      </select>
                    </td>
                    <td className="py-3">{new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short" }).format(new Date(inquiry.created_at))}</td>
                  </tr>
                ))}
                {inquiries.length === 0 && <tr><td className="py-4 text-[#5A6278]" colSpan={5}>Chưa có yêu cầu nào.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>}
      </div>
    </section>
  );
}
