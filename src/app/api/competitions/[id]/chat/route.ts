import { NextRequest, NextResponse } from "next/server";
import { getPublishedCompetitionById } from "@/lib/published-competitions";
import {
  extractServerIp,
  getParticipantSession,
} from "@/lib/server-auth";
import { checkRequestRateLimit } from "@/lib/shared-rate-limit";
import { withDbRead, withDbWrite } from "@/lib/server-db";
import { makeInitials } from "@/lib/smart-matching";
import {
  ChatIntent,
  CompetitionChatMessage,
  RolePillar,
} from "@/lib/types";

const VALID_INTENTS: ChatIntent[] = [
  "looking-for-team",
  "recruiting",
  "general",
];
const VALID_PILLARS: RolePillar[] = ["tech", "design", "business", "product"];

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id: competitionId } = await context.params;
  const comp = await getPublishedCompetitionById(competitionId);
  if (!comp) {
    return NextResponse.json(
      { error: "Không tìm thấy cuộc thi." },
      { status: 404 }
    );
  }

  const rawIntent = req.nextUrl.searchParams.get("intent");
  const intentFilter: ChatIntent | null =
    rawIntent && VALID_INTENTS.includes(rawIntent as ChatIntent)
      ? (rawIntent as ChatIntent)
      : null;

  const data = await withDbRead((db) => {
    const compMessages = db.chatMessages
      .filter((m) => m.competitionId === comp.id)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

    const messages = intentFilter
      ? compMessages.filter((m) => m.intent === intentFilter)
      : compMessages;

    const recruitingTeams =
      comp.status === "ended"
        ? []
        : db.teams.filter(
            (t) => t.competitionId === comp.id && t.members.length < t.maxSize
          );

    return {
      competitionId: comp.id,
      competitionTitle: comp.title,
      messages,
      recruitingTeams,
      totalMessages: compMessages.length,
    };
  });

  return NextResponse.json(data);
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id: competitionId } = await context.params;
  const comp = await getPublishedCompetitionById(competitionId);
  if (!comp) {
    return NextResponse.json(
      { error: "Không tìm thấy cuộc thi." },
      { status: 404 }
    );
  }
  if (comp.status === "ended") {
    return NextResponse.json(
      {
        error:
          "Cuộc thi này đã kết thúc — phòng chat chỉ ở chế độ xem lưu trữ.",
      },
      { status: 400 }
    );
  }

  const realIp = extractServerIp(req);
  const rate = await checkRequestRateLimit("competition-chat", realIp, 15, 60_000);
  if (!rate.available) {
    return NextResponse.json(
      { error: "Phòng chat hiện chưa sẵn sàng. Vui lòng thử lại sau." },
      { status: 503 }
    );
  }
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `Bạn gửi tin nhắn quá nhanh. Vui lòng thử lại sau ${rate.retryAfterSec} giây.`,
      },
      { status: 429 }
    );
  }

  let body: {
    senderName?: string;
    university?: string;
    rolePillar?: RolePillar;
    intent?: ChatIntent;
    teamId?: string;
    lookingForPillars?: RolePillar[];
    content?: string;
  };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Dữ liệu không hợp lệ." }, { status: 400 });
  }

  const senderName = (body.senderName ?? "").trim();
  if (senderName.length < 2 || senderName.length > 60) {
    return NextResponse.json(
      { error: "Vui lòng nhập họ tên hiển thị (từ 2 đến 60 ký tự)." },
      { status: 400 }
    );
  }

  const content = (body.content ?? "").trim();
  if (content.length < 2 || content.length > 500) {
    return NextResponse.json(
      { error: "Nội dung tin nhắn cần từ 2 đến 500 ký tự." },
      { status: 400 }
    );
  }

  const university =
    (body.university ?? "").trim() || "Trường đại học / đơn vị khác";
  const rolePillar: RolePillar =
    body.rolePillar && VALID_PILLARS.includes(body.rolePillar)
      ? body.rolePillar
      : "tech";
  const intent: ChatIntent =
    body.intent && VALID_INTENTS.includes(body.intent)
      ? body.intent
      : "looking-for-team";

  const lookingForPillars: RolePillar[] = Array.isArray(body.lookingForPillars)
    ? Array.from(
        new Set(
          body.lookingForPillars.filter((p): p is RolePillar =>
            VALID_PILLARS.includes(p)
          )
        )
      )
    : [];

  const participant = getParticipantSession(req);
  const requestedTeamId =
    typeof body.teamId === "string" ? body.teamId.trim() : "";
  const candidateTeamId =
    intent === "recruiting"
      ? requestedTeamId ||
        (participant && participant.competitionId === comp.id
          ? participant.teamId
          : "")
      : "";

  const outcome = await withDbWrite((db) => {
    let verifiedTeamId: string | undefined;
    let verifiedTeamName: string | undefined;

    if (intent === "recruiting" && candidateTeamId) {
      const matchedTeam = db.teams.find(
        (t) => t.id === candidateTeamId && t.competitionId === comp.id
      );
      if (matchedTeam) {
        verifiedTeamId = matchedTeam.id;
        verifiedTeamName = matchedTeam.name;
      }
    }

    const created: CompetitionChatMessage = {
      id: `MSG-${String(db.nextChatSeq++).padStart(2, "0")}`,
      competitionId: comp.id,
      senderName,
      senderInitials: makeInitials(senderName),
      university,
      rolePillar,
      intent,
      ...(verifiedTeamId
        ? { teamId: verifiedTeamId, teamName: verifiedTeamName }
        : {}),
      ...(intent === "recruiting" && lookingForPillars.length > 0
        ? { lookingForPillars }
        : {}),
      content,
      createdAt: new Date().toISOString(),
    };

    db.chatMessages.push(created);

    const messages = db.chatMessages
      .filter((m) => m.competitionId === comp.id)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

    return { message: created, messages };
  });

  return NextResponse.json(outcome);
}
