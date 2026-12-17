import { NextRequest, NextResponse } from "next/server";
import { extractServerIp } from "@/lib/server-auth";
import { checkRequestRateLimit } from "@/lib/shared-rate-limit";
import { withDbWrite } from "@/lib/server-db";
import { CompetitionSuggestion } from "@/lib/types";

export async function POST(req: NextRequest) {
  const ip = extractServerIp(req);
  const rate = await checkRequestRateLimit("suggestion", ip, 10, 60_000);
  if (!rate.available) {
    return NextResponse.json(
      { error: "Gửi gợi ý hiện chưa sẵn sàng. Vui lòng thử lại sau." },
      { status: 503 }
    );
  }
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `Bạn thao tác quá nhanh. Vui lòng thử lại sau ${rate.retryAfterSec} giây.`,
      },
      { status: 429 }
    );
  }

  let body: { input?: string };
  try {
    body = (await req.json()) as { input?: string };
  } catch {
    return NextResponse.json({ error: "Dữ liệu không hợp lệ." }, { status: 400 });
  }

  const input = (body.input ?? "").trim();
  if (input.length < 3 || input.length > 240) {
    return NextResponse.json(
      {
        error:
          "Vui lòng nhập tên hoặc đường dẫn cuộc thi (từ 3 đến 240 ký tự).",
      },
      { status: 400 }
    );
  }

  const suggestion = await withDbWrite((db) => {
    const created: CompetitionSuggestion = {
      id: `SUG-${db.nextSuggestionSeq++}`,
      input,
      submittedAt: new Date().toISOString(),
      status: "pending",
    };
    db.suggestions.unshift(created);
    return created;
  });

  return NextResponse.json({ suggestion });
}
