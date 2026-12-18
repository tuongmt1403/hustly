"use client";

import {
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
} from "@firebase/auth";
import { getFirebaseAuth } from "@/lib/firebase/client";

export type StaffRole = "admin" | "organizer" | "judge";

function getFirebaseErrorCode(error: unknown): string {
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof error.code === "string"
  ) {
    return error.code.toLowerCase();
  }
  if (error instanceof Error) {
    const match = error.message.toLowerCase().match(/auth\/[a-z0-9-]+/);
    return match ? match[0] : "";
  }
  return "";
}

function mapFirebaseAuthError(error: unknown): Error {
  const code = getFirebaseErrorCode(error);
  if (code === "auth/too-many-requests") {
    return new Error(
      "Bạn thao tác quá nhiều lần liên tiếp hoặc thư xác minh vừa được gửi gần đây. Hãy kiểm tra hộp thư (kể cả Spam) để xác minh email, hoặc đợi 1–2 phút rồi thử lại."
    );
  }
  if (
    code === "auth/invalid-credential" ||
    code === "auth/wrong-password" ||
    code === "auth/user-not-found"
  ) {
    return new Error("Email hoặc mật khẩu chưa chính xác.");
  }
  if (code === "auth/user-disabled") {
    return new Error("Tài khoản này đang bị vô hiệu hóa.");
  }
  if (code === "auth/network-request-failed") {
    return new Error(
      "Không kết nối được tới Firebase Auth. Vui lòng kiểm tra kết nối mạng và thử lại."
    );
  }
  return error instanceof Error
    ? error
    : new Error("Không thể đăng nhập. Vui lòng thử lại.");
}

export async function requestFirebasePasswordReset(email: string): Promise<void> {
  try {
    await sendPasswordResetEmail(
      getFirebaseAuth(),
      email.trim().toLowerCase()
    );
  } catch (error) {
    throw mapFirebaseAuthError(error);
  }
}

export async function signInStaff(
  email: string,
  password: string,
  role: StaffRole
): Promise<void> {
  const auth = getFirebaseAuth();
  let credential;
  try {
    credential = await signInWithEmailAndPassword(
      auth,
      email.trim().toLowerCase(),
      password
    );
  } catch (error) {
    throw mapFirebaseAuthError(error);
  }
  const user = credential.user;

  if (!user.emailVerified) {
    let verificationNotice =
      "Email chưa được xác minh. Firebase đã gửi thư xác minh mới; hãy kiểm tra hộp thư (kể cả mục Spam) rồi đăng nhập lại.";
    try {
      await sendEmailVerification(user);
    } catch (error) {
      if (getFirebaseErrorCode(error) === "auth/too-many-requests") {
        verificationNotice =
          "Email chưa được xác minh. Thư xác minh đã được gửi trước đó — hãy kiểm tra hộp thư (kể cả mục Spam) và bấm link xác nhận trước khi đăng nhập lại.";
      } else {
        verificationNotice =
          "Email chưa được xác minh. Hãy kiểm tra hộp thư (kể cả mục Spam) hoặc đợi ít phút rồi thử lại.";
      }
    } finally {
      await signOut(auth);
    }
    throw new Error(verificationNotice);
  }

  const sessionResponse = await fetch("/api/auth/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken: await user.getIdToken(true) }),
  });
  const sessionResult = (await sessionResponse.json()) as { error?: string };
  if (!sessionResponse.ok) {
    await signOut(auth);
    throw new Error(sessionResult.error ?? "Không tạo được phiên đăng nhập.");
  }

  const roleResponse =
    role === "organizer"
      ? await fetch("/api/organizer/session", { method: "POST" })
      : await fetch(`/api/${role}/session`, { cache: "no-store" });
  const roleResult = (await roleResponse.json()) as {
    authenticated?: boolean;
    error?: string;
  };
  if (!roleResponse.ok || roleResult.authenticated === false) {
    await fetch("/api/auth/logout", { method: "POST" });
    await signOut(auth);
    throw new Error(
      roleResult.error ??
        `Tài khoản này chưa được cấp quyền ${role === "admin" ? "Admin" : role === "judge" ? "giám khảo" : "Ban tổ chức"}.`
    );
  }
}
