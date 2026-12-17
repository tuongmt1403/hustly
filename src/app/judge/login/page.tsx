"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import {
  requestFirebasePasswordReset,
  signInStaff,
} from "@/lib/firebase/staff-login";

export default function JudgeLoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await signInStaff(email, password, "judge");
      window.location.assign("/judge");
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Không thể đăng nhập giám khảo. Vui lòng thử lại."
      );
    } finally {
      setBusy(false);
    }
  }

  async function resetPassword() {
    setError(null);
    setNotice(null);
    if (!email.trim()) {
      setError("Nhập email giám khảo trước khi yêu cầu đặt lại mật khẩu.");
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
    <section className="min-h-[70vh] bg-[#F6F7FB] px-4 py-12 sm:py-16">
      <div className="mx-auto max-w-[860px] overflow-hidden rounded-[24px] border border-[#E3E6EF] bg-white shadow-[0_24px_70px_-44px_rgba(20,30,72,0.35)]">
        <div className="grid md:grid-cols-[0.85fr_1.15fr]">
          <aside className="bg-[#171E3D] p-7 text-white sm:p-9">
            <Link
              className="text-sm font-bold uppercase tracking-[0.16em] text-[#AEBBFF]"
              href="/"
            >
              hustly.space
            </Link>
            <h1 className="mt-8 text-3xl font-bold leading-tight tracking-[-0.035em]">
              Không gian
              <br />
              Giám khảo
            </h1>
            <p className="mt-4 text-sm leading-6 text-[#C2C9E0]">
              Đăng nhập bằng email cá nhân đã được BTC mời. Bạn chỉ xem được
              những bài thi được phân công cho mình.
            </p>
            <div className="mt-8 rounded-xl border border-white/10 bg-white/[0.05] p-4 text-[12px] leading-5 text-[#C2C9E0]">
              BTC tạo tài khoản và gắn email với hồ sơ giám khảo. Firebase gửi
              email xác minh; Hustly không dùng mật khẩu mặc định.
            </div>
          </aside>

          <div className="p-7 sm:p-10">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#5369D5]">
              Cổng chấm thi
            </p>
            <h2 className="mt-3 text-2xl font-bold tracking-[-0.03em] text-[#151A33]">
              Đăng nhập giám khảo
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#737A8F]">
              Dùng email đã được gắn với hồ sơ giám khảo và mật khẩu Firebase.
            </p>

            <form className="mt-7 space-y-4" onSubmit={submit}>
              <label className="block text-sm font-medium text-[#22283A]">
                Email giám khảo
                <input
                  autoComplete="username"
                  className="mt-2 w-full rounded-lg border border-[#D5D9E5] px-3 py-2.5 outline-none focus:border-[#5369D5]"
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
                  className="mt-2 w-full rounded-lg border border-[#D5D9E5] px-3 py-2.5 outline-none focus:border-[#5369D5]"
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
                className="w-full text-sm font-medium text-[#5369D5] hover:underline"
                disabled={busy}
                onClick={() => void resetPassword()}
                type="button"
              >
                Quên mật khẩu?
              </button>
              {error && (
                <p className="text-sm text-red-700" role="alert">
                  {error}
                </p>
              )}
              {notice && (
                <p className="text-sm leading-6 text-emerald-800" role="status">
                  {notice}
                </p>
              )}
            </form>

            <Link
              className="mt-7 inline-block text-sm text-[#5369D5] hover:underline"
              href="/organizer"
            >
              ← Cổng Ban tổ chức
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
