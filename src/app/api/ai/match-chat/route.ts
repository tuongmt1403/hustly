import { NextRequest, NextResponse } from "next/server";
import { AiChatHistoryItem, runAiMatchChat } from "@/lib/ai-matcher";
import { INITIAL_COMPETITIONS } from "@/lib/mock-data";
import { extractServerIp } from "@/lib/server-auth";
import { checkRequestRateLimit } from "@/lib/shared-rate-limit";
import { withDbRead } from "@/lib/server-db";
import { getPublishedCompetitionById } from "@/lib/published-competitions";

export async function POST(req: NextRequest) {
  const ip = extractServerIp(req);
  const rate = await checkRequestRateLimit("ai-match", ip, 30, 60_000);
  if (!rate.available) {
    return NextResponse.json(
      { error: "Gợi ý ghép đội hiện chưa sẵn sàng. Vui lòng thử lại sau." },
      { status: 503 }
    );
  }
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `Bạn gửi yêu cầu gợi ý quá nhanh. Vui lòng thử lại sau ${rate.retryAfterSec} giây.`,
      },
      { status: 429 }
    );
  }

  let body: {
    message?: string;
    preferredCompetitionId?: string;
    history?: Array<{ role?: string; content?: string }>;
  };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Dữ liệu không hợp lệ." }, { status: 400 });
  }

  const message = (body.message ?? "").trim();
  if (message.length < 2 || message.length > 600) {
    return NextResponse.json(
      {
        error:
          "Vui lòng mô tả ngắn gọn thế mạnh hoặc nhu cầu tìm đội của bạn (từ 2 đến 600 ký tự).",
      },
      { status: 400 }
    );
  }

  const preferredCompetitionId =
    typeof body.preferredCompetitionId === "string"
      ? body.preferredCompetitionId.trim() || undefined
      : undefined;
  const isStaticCompetition = INITIAL_COMPETITIONS.some(
    (competition) => competition.id === preferredCompetitionId
  );
  const preferredCompetition =
    preferredCompetitionId && !isStaticCompetition
      ? await getPublishedCompetitionById(preferredCompetitionId)
      : null;
  if (preferredCompetitionId && !isStaticCompetition && !preferredCompetition) {
    return NextResponse.json(
      { error: "Cuộc thi đã chọn không còn được công bố." },
      { status: 404 }
    );
  }
  const competitions = preferredCompetition
    ? [...INITIAL_COMPETITIONS, preferredCompetition]
    : INITIAL_COMPETITIONS;

  const history: AiChatHistoryItem[] = Array.isArray(body.history)
    ? body.history
        .filter(
          (item): item is { role: "user" | "assistant"; content: string } =>
            Boolean(
              item &&
                (item.role === "user" || item.role === "assistant") &&
                typeof item.content === "string" &&
                item.content.trim().length > 0
            )
        )
        .slice(-6)
        .map((item) => ({
          role: item.role,
          content: item.content.trim().slice(0, 600),
        }))
    : [];

  const result = await withDbRead((db) =>
    runAiMatchChat(
      {
        message,
        preferredCompetitionId,
        history,
      },
      db,
      competitions
    )
  );

  return NextResponse.json(result);
}
