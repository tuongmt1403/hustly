import { NextRequest, NextResponse } from "next/server";
import {
  FIREBASE_SESSION_COOKIE,
  FIREBASE_SESSION_MAX_AGE_MS,
} from "@/lib/firebase/session";
import { getFirebaseAdminAuth } from "@/lib/firebase/admin";

export async function POST(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (origin && new URL(origin).origin !== new URL(req.url).origin) {
    return NextResponse.json({ error: "Yêu cầu không hợp lệ." }, { status: 403 });
  }

  let body: { idToken?: unknown };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Dữ liệu không hợp lệ." }, { status: 400 });
  }
  if (typeof body.idToken !== "string" || !body.idToken) {
    return NextResponse.json({ error: "Thiếu thông tin đăng nhập." }, { status: 400 });
  }

  try {
    const auth = getFirebaseAdminAuth();
    const identity = await auth.verifyIdToken(body.idToken, true);
    if (!identity.email || identity.email_verified !== true) {
      return NextResponse.json(
        { error: "Vui lòng xác minh email trước khi tiếp tục." },
        { status: 403 }
      );
    }

    const sessionCookie = await auth.createSessionCookie(body.idToken, {
      expiresIn: FIREBASE_SESSION_MAX_AGE_MS,
    });
    const response = NextResponse.json({
      ok: true,
      user: {
        uid: identity.uid,
        email: identity.email,
        name: identity.name ?? "",
      },
    });
    response.cookies.set(FIREBASE_SESSION_COOKIE, sessionCookie, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: Math.floor(FIREBASE_SESSION_MAX_AGE_MS / 1000),
    });
    return response;
  } catch (error) {
    console.error("Unable to create Firebase session:", error);
    return NextResponse.json(
      {
        error: "Không xác minh được phiên đăng nhập. Kiểm tra cấu hình Firebase và thử lại.",
      },
      {
        status:
          typeof error === "object" &&
          error !== null &&
          "code" in error &&
          String(error.code).startsWith("auth/")
            ? 401
            : 503,
      }
    );
  }
}
