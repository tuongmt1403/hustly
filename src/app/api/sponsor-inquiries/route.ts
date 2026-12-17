import { NextRequest, NextResponse } from "next/server";
import { isDisposableEmail } from "@/lib/anti-clone";
import { getFirebaseCollection } from "@/lib/firebase/data";
import { extractServerIp } from "@/lib/server-auth";
import { consumeSharedRateLimit } from "@/lib/shared-rate-limit";

const MAX_FIELD_LENGTH = 2_000;

function normalizeText(value: unknown, maxLength: number): string {
  return typeof value === "string"
    ? value.trim().replace(/\s+/g, " ").slice(0, maxLength)
    : "";
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 254;
}

export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Dữ liệu không hợp lệ." }, { status: 400 });
  }

  const companyName = normalizeText(body.companyName, 160);
  const contactName = normalizeText(body.contactName, 120);
  const email = normalizeText(body.email, 254).toLowerCase();
  const message = normalizeText(body.message, MAX_FIELD_LENGTH);
  const website = normalizeText(body.website, 200);
  const consent = body.consent === true;

  if (website) return NextResponse.json({ ok: true });
  if (
    !companyName ||
    !contactName ||
    !message ||
    !isValidEmail(email) ||
    !consent
  ) {
    return NextResponse.json(
      { error: "Vui lòng kiểm tra tên đơn vị, người liên hệ, email và nội dung." },
      { status: 400 }
    );
  }
  if (isDisposableEmail(email)) {
    return NextResponse.json(
      {
        error:
          "Email dùng một lần không được chấp nhận. Vui lòng dùng email có thể liên hệ lâu dài.",
      },
      { status: 400 }
    );
  }

  try {
    const [ipAllowed, emailAllowed] = await Promise.all([
      consumeSharedRateLimit(
        `sponsor-inquiry:ip:${extractServerIp(req)}`,
        5,
        3600
      ),
      consumeSharedRateLimit(`sponsor-inquiry:email:${email}`, 3, 3600),
    ]);
    if (!ipAllowed || !emailAllowed) {
      return NextResponse.json(
        { error: "Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau." },
        { status: 429 }
      );
    }

    const now = new Date().toISOString();
    const document = getFirebaseCollection("sponsor_inquiries").doc();
    await document.create({
      id: document.id,
      company_name: companyName,
      contact_name: contactName,
      email,
      message,
      consent_at: now,
      status: "new",
      created_at: now,
      updated_at: now,
    });

    return NextResponse.json({
      ok: true,
      message:
        "Đã nhận yêu cầu hợp tác. Ban quản trị sẽ xem trong hộp thư Admin và liên hệ bạn.",
    });
  } catch (error) {
    console.error("Unable to save sponsor inquiry:", error);
    return NextResponse.json(
      { error: "Chức năng liên hệ chưa sẵn sàng. Vui lòng thử lại sau." },
      { status: 503 }
    );
  }
}
