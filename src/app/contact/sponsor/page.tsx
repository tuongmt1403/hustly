"use client";

import { FormEvent, useState } from "react";

export default function SponsorInquiryPage() {
  const [values, setValues] = useState({
    companyName: "",
    contactName: "",
    email: "",
    message: "",
    website: "",
    consent: false,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function submitInquiry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const response = await fetch("/api/sponsor-inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const result = (await response.json()) as { error?: string; message?: string };
      if (!response.ok) throw new Error(result.error ?? "Không gửi được yêu cầu.");
      setNotice(result.message ?? "Yêu cầu đã được gửi.");
      setValues({ companyName: "", contactName: "", email: "", message: "", website: "", consent: false });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Không gửi được yêu cầu.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="min-h-[70vh] bg-[#F6F7FB] px-4 py-14 sm:px-6">
      <div className="mx-auto max-w-2xl rounded-2xl border border-[#E3E6EF] bg-white p-6 shadow-sm sm:p-8">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#3350C8]">Đối tác & tài trợ</p>
        <h1 className="mt-3 font-display text-3xl font-bold text-[#0B0F1C]">Kết nối cùng Hustly</h1>
        <p className="mt-3 text-sm leading-6 text-[#5A6278]">
          Gửi thông tin hợp tác. Yêu cầu sẽ được lưu vào hộp thư Admin để Ban tổ chức xem và liên hệ thủ công.
        </p>

        <form className="mt-7 space-y-4" onSubmit={submitInquiry}>
            <label className="block text-sm font-medium">
              Tên đơn vị
              <input className="mt-2 w-full rounded-lg border border-[#D5D9E5] px-3 py-2.5" maxLength={160} onChange={(event) => setValues({ ...values, companyName: event.target.value })} required value={values.companyName} />
            </label>
            <label className="block text-sm font-medium">
              Người liên hệ
              <input className="mt-2 w-full rounded-lg border border-[#D5D9E5] px-3 py-2.5" maxLength={120} onChange={(event) => setValues({ ...values, contactName: event.target.value })} required value={values.contactName} />
            </label>
            <label className="block text-sm font-medium">
              Email công việc
              <input autoComplete="email" className="mt-2 w-full rounded-lg border border-[#D5D9E5] px-3 py-2.5" maxLength={254} onChange={(event) => setValues({ ...values, email: event.target.value })} required type="email" value={values.email} />
            </label>
            <label className="block text-sm font-medium">
              Nội dung hợp tác
              <textarea className="mt-2 min-h-32 w-full rounded-lg border border-[#D5D9E5] px-3 py-2.5" maxLength={2000} onChange={(event) => setValues({ ...values, message: event.target.value })} required value={values.message} />
            </label>
            <label className="flex items-start gap-2 text-sm leading-6 text-[#5A6278]">
              <input checked={values.consent} className="mt-1" onChange={(event) => setValues({ ...values, consent: event.target.checked })} required type="checkbox" />
              Tôi đồng ý để Hustly lưu và sử dụng thông tin liên hệ này nhằm phản hồi đề xuất hợp tác.
            </label>
            <label aria-hidden="true" className="hidden">
              Website
              <input autoComplete="off" tabIndex={-1} onChange={(event) => setValues({ ...values, website: event.target.value })} value={values.website} />
            </label>
            <button className="rounded-lg bg-[#3350C8] px-5 py-2.5 font-semibold text-white disabled:opacity-60" disabled={busy} type="submit">
              {busy ? "Đang gửi..." : "Gửi yêu cầu"}
            </button>
        </form>

        {error && <p className="mt-4 text-sm text-red-700" role="alert">{error}</p>}
        {notice && <p className="mt-4 text-sm text-emerald-700" role="status">{notice}</p>}
      </div>
    </section>
  );
}
