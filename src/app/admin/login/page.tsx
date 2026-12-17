"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import {
  requestFirebasePasswordReset,
  signInStaff,
} from "@/lib/firebase/staff-login";

export default function AdminLoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const reason = new URLSearchParams(window.location.search).get("error");
    if (reason === "unauthorized") setError("Tài khoản này chưa được cấp quyền Admin.");
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);

    try {
      await signInStaff(email, password, "admin");
      window.location.assign("/admin");
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Không thể đăng nhập Admin. Vui lòng thử lại."
      );
    } finally {
      setBusy(false);
    }
  }

  async function resetPassword() {
    setError(null);
    setNotice(null);
    if (!email.trim()) {
      setError("Nhập email Admin trước khi yêu cầu đặt lại mật khẩu.");
      return;
    }
    try {
      await requestFirebasePasswordReset(email);
      setNotice("Nếu tài khoản tồn tại, Firebase sẽ gửi email đặt lại mật khẩu.");
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Không gửi được yêu cầu đặt lại mật khẩu."
      );
    }
  }

  return (
    <section className="min-h-[65vh] bg-[#F6F7FB] px-4 py-16">
      <div className="mx-auto max-w-md rounded-2xl border border-[#E3E6EF] bg-white p-7 shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#3350C8]">
          hustly.space
        </p>
        <h1 className="mt-3 font-display text-3xl font-bold text-[#0B0F1C]">
          Đăng nhập Admin
        </h1>
        <p className="mt-3 text-sm leading-6 text-[#5A6278]">
          Đăng nhập bằng tài khoản Firebase đã được xác minh và email đã cấp quyền
          Admin. Không có mật khẩu mặc định.
        </p>
        <form className="mt-7 space-y-4" onSubmit={submit}>
          <label className="block text-sm font-medium text-[#22283A]">
            Email Admin
            <input
              autoComplete="username"
              className="mt-2 w-full rounded-lg border border-[#D5D9E5] px-3 py-2.5 outline-none focus:border-[#3350C8]"
              onChange={(event) => setEmail(event.target.value)}
              required
              type="email"
              value={email}
            />
          </label>
          <label className="block text-sm font-medium text-[#22283A]">
            Mật khẩu
            <input
              autoComplete="current-password"
              className="mt-2 w-full rounded-lg border border-[#D5D9E5] px-3 py-2.5 outline-none focus:border-[#3350C8]"
              onChange={(event) => setPassword(event.target.value)}
              required
              type="password"
              value={password}
            />
          </label>
          <button
            className="w-full rounded-lg bg-[#3350C8] px-4 py-2.5 font-semibold text-white transition hover:bg-[#263FA9] disabled:cursor-not-allowed disabled:opacity-60"
            disabled={busy}
            type="submit"
          >
            {busy ? "Đang đăng nhập..." : "Đăng nhập"}
          </button>
          <button
            className="w-full text-sm font-medium text-[#3350C8] hover:underline"
            disabled={busy}
            onClick={() => void resetPassword()}
            type="button"
          >
            Quên mật khẩu?
          </button>
          {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
          {notice && <p className="text-sm text-emerald-700" role="status">{notice}</p>}
        </form>
        <Link className="mt-6 inline-block text-sm text-[#3350C8] hover:underline" href="/">
          ← Trở về trang chủ
        </Link>
      </div>
    </section>
  );
}
