"use client";

import { Suspense } from "react";
import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
  type User,
} from "@firebase/auth";
import { getFirebaseAuth } from "@/lib/firebase/client";
import { requestFirebasePasswordReset } from "@/lib/firebase/staff-login";

type AccountMode = "login" | "signup";

function getSafePostLoginPath(): string {
  const next = new URLSearchParams(window.location.search).get("next")?.trim();
  if (next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/account")) {
    return next;
  }
  return "/";
}

async function establishServerSession(user: User) {
  const response = await fetch("/api/auth/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken: await user.getIdToken(true) }),
  });
  const result = (await response.json()) as { error?: string };
  if (!response.ok) {
    throw new Error(result.error ?? "Không tạo được phiên đăng nhập.");
  }
}

function AccountPageContent() {
  const router = useRouter();
  const [mode, setMode] = useState<AccountMode>("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [user, setUser] = useState<User | null>(null);
  const [pending, setPending] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    try {
      const auth = getFirebaseAuth();
      const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
        setUser(currentUser);
        if (currentUser?.emailVerified) {
          void establishServerSession(currentUser).catch((sessionError: unknown) => {
            console.error("Unable to restore Firebase server session:", sessionError);
            setError(
              sessionError instanceof Error
                ? sessionError.message
                : "Không khôi phục được phiên đăng nhập."
            );
          });
        }
        setPending(false);
      }, (authError) => {
        console.error("Unable to load Firebase account session:", authError);
        setError("Không kiểm tra được phiên đăng nhập. Vui lòng tải lại trang.");
        setPending(false);
      });
      return unsubscribe;
    } catch (authError) {
      console.error("Account authentication is not configured:", authError);
      setError("Đăng nhập chưa được cấu hình Firebase. Hãy kiểm tra hướng dẫn setup.");
      setPending(false);
    }
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);

    try {
      const auth = getFirebaseAuth();
      if (mode === "signup") {
        const credential = await createUserWithEmailAndPassword(
          auth,
          email.trim().toLowerCase(),
          password
        );
        await updateProfile(credential.user, { displayName: fullName.trim() });
        await sendEmailVerification(credential.user);
        await firebaseSignOut(auth);
        setNotice("Đã tạo tài khoản. Hãy xác minh email trong hộp thư rồi đăng nhập.");
        setMode("login");
        setPassword("");
      } else {
        const credential = await signInWithEmailAndPassword(
          auth,
          email.trim().toLowerCase(),
          password
        );
        if (!credential.user.emailVerified) {
          let verificationNotice =
            "Email chưa xác minh. Firebase đã gửi thư xác minh mới.";
          try {
            await sendEmailVerification(credential.user);
          } catch (verifyError) {
            const verifyMessage =
              verifyError instanceof Error
                ? verifyError.message.toLowerCase()
                : "";
            if (verifyMessage.includes("auth/too-many-requests")) {
              verificationNotice =
                "Email chưa xác minh. Thư xác minh đã được gửi trước đó — hãy kiểm tra hộp thư (kể cả Spam) rồi đăng nhập lại.";
            } else {
              verificationNotice =
                "Email chưa xác minh. Hãy kiểm tra hộp thư (kể cả Spam) hoặc đợi ít phút rồi thử lại.";
            }
          } finally {
            await firebaseSignOut(auth);
          }
          setNotice(verificationNotice);
          setPassword("");
          return;
        }
        await establishServerSession(credential.user);
        setUser(credential.user);
        setNotice("Đăng nhập thành công.");
        const destination = getSafePostLoginPath();
        router.replace(destination);
        router.refresh();
      }
    } catch (authError) {
      console.error("Account authentication failed:", authError);
      const message =
        authError instanceof Error ? authError.message.toLowerCase() : "";
      if (message.includes("auth/invalid-credential")) {
        setError("Email hoặc mật khẩu chưa chính xác.");
      } else if (message.includes("auth/email-already-in-use")) {
        setError("Email này đã có tài khoản. Hãy đăng nhập.");
      } else if (message.includes("auth/too-many-requests")) {
        setError(
          "Bạn thao tác quá nhiều lần liên tiếp. Hãy đợi 1–2 phút rồi thử lại (hoặc kiểm tra hộp thư Spam để xác minh email)."
        );
      } else if (message.includes("auth/weak-password")) {
        setError("Mật khẩu chưa đáp ứng yêu cầu. Hãy dùng ít nhất 8 ký tự.");
      } else {
        setError(
          mode === "signup"
            ? authError instanceof Error
              ? authError.message
              : "Chưa thể tạo tài khoản."
            : authError instanceof Error
              ? authError.message
              : "Chưa thể đăng nhập."
        );
      }

    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error("Server session logout failed.");
      await firebaseSignOut(getFirebaseAuth());
      setUser(null);
      setNotice("Bạn đã đăng xuất.");
    } catch (authError) {
      console.error("Unable to sign out account:", authError);
      setError("Không đăng xuất được. Vui lòng thử lại.");
    } finally {
      setBusy(false);
    }
  }

  async function resetPassword() {
    setError(null);
    setNotice(null);
    if (!email.trim()) {
      setError("Nhập email trước khi yêu cầu đặt lại mật khẩu.");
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
      <div className="mx-auto max-w-[980px] overflow-hidden rounded-[24px] border border-[#E3E6EF] bg-white shadow-[0_24px_70px_-44px_rgba(20,30,72,0.35)]">
        <div className="grid md:grid-cols-[0.88fr_1.12fr]">
          <aside className="bg-[#171E3D] p-7 text-white sm:p-9">
            <Link
              className="text-sm font-bold uppercase tracking-[0.16em] text-[#AEBBFF]"
              href="/"
            >
              hustly.space
            </Link>
            <h1 className="mt-8 text-3xl font-bold leading-tight tracking-[-0.035em] sm:text-[38px]">
              Mở lối cho
              <br />
              hành trình của bạn.
            </h1>
            <p className="mt-4 text-sm leading-7 text-[#D0D6EE]">
              Tạo tài khoản để tham gia cộng đồng, khám phá cơ hội và đồng hành
              cùng đội ngũ của bạn.
            </p>
            <div className="mt-8 space-y-3 text-[13px] text-[#D0D6EE]">
              {[
                "Khám phá cuộc thi phù hợp",
                "Kết nối với đồng đội bổ trợ",
                "Xác minh email, bảo vệ tài khoản",
              ].map((item) => (
                <p className="flex items-center gap-2.5" key={item}>
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/10 text-[#AEBBFF]">
                    ✓
                  </span>
                  {item}
                </p>
              ))}
            </div>
            <p className="mt-10 border-t border-white/10 pt-5 text-xs leading-6 text-[#AEB6D1]">
              Tài khoản Admin được quản lý riêng và chỉ đăng nhập tại cổng Admin.
            </p>
          </aside>

          <div className="p-6 sm:p-9">
            {user ? (
              <div className="py-5">
                <p className="text-sm font-semibold text-[#4058D6]">
                  Tài khoản thí sinh
                </p>
                <h2 className="mt-3 text-2xl font-bold text-[#151A33]">
                  Xin chào{user.displayName ? `, ${user.displayName}` : ""}!
                </h2>
                <p className="mt-2 text-sm text-[#697086]">
                  Đang đăng nhập bằng {user.email}
                </p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <Link
                    className="inline-flex items-center justify-center rounded-xl bg-[#4058D6] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#3349C2]"
                    href="/"
                  >
                    Về trang chủ
                  </Link>
                  <Link
                    className="inline-flex items-center justify-center rounded-xl border border-[#DDE1EC] px-4 py-2.5 text-sm font-semibold text-[#282E48] hover:bg-[#F8F9FC]"
                    href="/competitions"
                  >
                    Khám phá cuộc thi
                  </Link>
                  <Link
                    className="inline-flex items-center justify-center rounded-xl border border-[#DDE1EC] px-4 py-2.5 text-sm font-semibold text-[#282E48] hover:bg-[#F8F9FC]"
                    href="/matching"
                  >
                    Tìm đồng đội
                  </Link>
                  <button
                    className="rounded-xl border border-[#DDE1EC] px-4 py-2.5 text-sm font-semibold text-[#697086] hover:bg-[#F8F9FC] disabled:opacity-60"
                    disabled={busy}
                    onClick={() => void signOut()}
                    type="button"
                  >
                    Đăng xuất
                  </button>
                </div>
                <p className="mt-8 text-xs text-[#8A90A1]">
                  Bạn là Admin?{" "}
                  <Link className="font-semibold text-[#4058D6] hover:underline" href="/admin/login">
                    Vào cổng Admin riêng
                  </Link>
                </p>
              </div>
            ) : (
              <>
                <div className="flex gap-2 rounded-xl bg-[#F1F3F8] p-1">
                  {(["login", "signup"] as const).map((nextMode) => (
                    <button
                      aria-pressed={mode === nextMode}
                      className={`flex-1 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${
                        mode === nextMode
                          ? "bg-white text-[#202541] shadow-sm"
                          : "text-[#737A8F] hover:text-[#202541]"
                      }`}
                      key={nextMode}
                      onClick={() => {
                        setMode(nextMode);
                        setError(null);
                        setNotice(null);
                      }}
                      type="button"
                    >
                      {nextMode === "login" ? "Đăng nhập" : "Tạo tài khoản"}
                    </button>
                  ))}
                </div>

                <h2 className="mt-7 text-2xl font-bold tracking-[-0.03em] text-[#151A33]">
                  {mode === "signup" ? "Bắt đầu miễn phí" : "Chào mừng bạn trở lại"}
                </h2>
                <p className="mt-2 text-sm text-[#737A8F]">
                  {mode === "signup"
                    ? "Xác minh email để bảo vệ tài khoản của bạn."
                    : "Đăng nhập để tiếp tục hành trình trên hustly.space."}
                </p>

                <form className="mt-6 space-y-4" onSubmit={submit}>
                  {mode === "signup" && (
                    <label className="block text-sm font-medium text-[#343A50]">
                      Họ và tên
                      <input
                        autoComplete="name"
                        className="mt-2 w-full rounded-xl border border-[#DDE1EC] px-3.5 py-3 outline-none transition focus:border-[#5369D5]"
                        onChange={(event) => setFullName(event.target.value)}
                        required
                        value={fullName}
                      />
                    </label>
                  )}
                  <label className="block text-sm font-medium text-[#343A50]">
                    Email
                    <input
                      autoComplete="email"
                      className="mt-2 w-full rounded-xl border border-[#DDE1EC] px-3.5 py-3 outline-none transition focus:border-[#5369D5]"
                      onChange={(event) => setEmail(event.target.value)}
                      required
                      type="email"
                      value={email}
                    />
                  </label>
                  <label className="block text-sm font-medium text-[#343A50]">
                    Mật khẩu
                    <input
                      autoComplete={mode === "signup" ? "new-password" : "current-password"}
                      className="mt-2 w-full rounded-xl border border-[#DDE1EC] px-3.5 py-3 outline-none transition focus:border-[#5369D5]"
                      minLength={8}
                      onChange={(event) => setPassword(event.target.value)}
                      required
                      type="password"
                      value={password}
                    />
                    {mode === "signup" && (
                      <span className="mt-1.5 block text-xs text-[#858B9D]">
                        Tối thiểu 8 ký tự.
                      </span>
                    )}
                  </label>
                  {mode === "login" && (
                    <button
                      className="text-sm font-medium text-[#4058D6] hover:underline"
                      disabled={busy}
                      onClick={() => void resetPassword()}
                      type="button"
                    >
                      Quên mật khẩu?
                    </button>
                  )}
                  <button
                    className="w-full rounded-xl bg-[#4058D6] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#3349C2] disabled:cursor-not-allowed disabled:opacity-60"
                    disabled={busy || pending}
                    type="submit"
                  >
                    {busy
                      ? "Đang xử lý..."
                      : mode === "signup"
                        ? "Tạo tài khoản"
                        : "Đăng nhập"}
                  </button>
                </form>

                {error && (
                  <p className="mt-4 rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700" role="alert">
                    {error}
                  </p>
                )}
                {notice && (
                  <p className="mt-4 rounded-lg bg-emerald-50 px-3 py-2.5 text-sm text-emerald-800" role="status">
                    {notice}
                  </p>
                )}

                <p className="mt-7 text-xs leading-6 text-[#858B9D]">
                  Tài khoản Admin không thể tạo từ đây.{" "}
                  <Link className="font-semibold text-[#4058D6] hover:underline" href="/admin/login">
                    Đến cổng Admin
                  </Link>
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export default function AccountPage() {
  return (
    <Suspense
      fallback={
        <section className="min-h-[70vh] bg-[#F6F7FB] px-4 py-12 sm:py-16">
          <div className="mx-auto max-w-[980px] animate-pulse rounded-[24px] border border-[#E3E6EF] bg-white p-8">
            <div className="h-8 w-48 rounded bg-[#E8EAF1]" />
            <div className="mt-4 h-4 max-w-md rounded bg-[#F0F1F5]" />
            <div className="mt-8 h-12 rounded-xl bg-[#F0F1F5]" />
          </div>
        </section>
      }
    >
      <AccountPageContent />
    </Suspense>
  );
}
