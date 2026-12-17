import { NextRequest, NextResponse } from "next/server";
import {
  attachOrganizerCookie,
  checkRateLimit,
  createOrganizerToken,
  extractServerIp,
  verifyOrganizerPasscode,
} from "@/lib/server-auth";

export async function POST(req: NextRequest) {
  const ip = extractServerIp(req);
  const limit = checkRateLimit(`login:${ip}`, 10, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: `Quá nhiều lần đăng nhập. Vui lòng thử lại sau ${limit.retryAfterSec} giây.`,
      },
      { status: 429 }
    );
  }

  let body: { passcode?: string };
  try {
    body = (await req.json()) as { passcode?: string };
  } catch {
    return NextResponse.json({ error: "Dữ liệu không hợp lệ." }, { status: 400 });
  }

  if (!body.passcode || !verifyOrganizerPasscode(body.passcode)) {
    return NextResponse.json(
      { error: "Mã truy cập BTC không chính xác." },
      { status: 401 }
    );
  }

  const token = createOrganizerToken();
  const res = NextResponse.json({ ok: true });
  attachOrganizerCookie(res, token);
  return res;
}
