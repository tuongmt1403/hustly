"use client";

import {
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
} from "@firebase/auth";
import { getFirebaseAuth } from "@/lib/firebase/client";

export type StaffRole = "admin" | "organizer" | "judge";

export async function requestFirebasePasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(
    getFirebaseAuth(),
    email.trim().toLowerCase()
  );
}

export async function signInStaff(
  email: string,
  password: string,
  role: StaffRole
): Promise<void> {
  const auth = getFirebaseAuth();
  const credential = await signInWithEmailAndPassword(
    auth,
    email.trim().toLowerCase(),
    password
  );
  const user = credential.user;

  if (!user.emailVerified) {
    await sendEmailVerification(user);
    await signOut(auth);
    throw new Error(
      "Email chưa được xác minh. Firebase đã gửi thư xác minh mới; hãy kiểm tra hộp thư rồi đăng nhập lại."
    );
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
