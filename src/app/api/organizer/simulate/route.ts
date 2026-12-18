import { NextRequest, NextResponse } from "next/server";
import { areDemoToolsEnabled } from "@/lib/demo-tools";
import { normalizeUniversityId } from "@/lib/anti-clone";
import { assignJudgesForSubmission } from "@/lib/judge-balancer";
import { INITIAL_COMPETITIONS } from "@/lib/mock-data";
import { isVerifiedOrganizerRequest } from "@/lib/server-auth";
import { withDbWrite } from "@/lib/server-db";
import { TrackId, TrackSubmission } from "@/lib/types";

const SIM_TITLES: Record<TrackId, string[]> = {
  "ai-tech": [
    "PromptBench VN — Kiểm thử prompt tiếng Việt",
    "CodeMentor — Gợi ý sửa lỗi build nhanh",
  ],
  edtech: [
    "UniPath — Lộ trình cuộc thi theo ngành học",
    "PeerSlide — Phản biện Pitch Deck chéo",
  ],
  fintech: [
    "MicroSave — Hũ tiết kiệm học phí",
    "SponsorLedger — Minh bạch tài trợ CLB",
  ],
  "social-impact": [
    "GreenCommute — Đi chung xe đạp sinh viên",
    "SignBridge — Luyện ngôn ngữ ký hiệu qua web",
  ],
};

export async function POST(req: NextRequest) {
  if (!(await isVerifiedOrganizerRequest(req))) {
    return NextResponse.json(
      { error: "Vui lòng đăng nhập quyền BTC." },
      { status: 401 }
    );
  }
  if (!areDemoToolsEnabled()) {
    return NextResponse.json(
      { error: "Công cụ mô phỏng bị tắt trên môi trường production." },
      { status: 403 }
    );
  }

  let body: { competitionId?: string; trackId?: TrackId; university?: string };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Dữ liệu không hợp lệ." }, { status: 400 });
  }

  const compId =
    body.competitionId && body.competitionId !== "all"
      ? body.competitionId
      : "hack-at-hustly-2026";
  const comp = INITIAL_COMPETITIONS.find(
    (c) => c.id === compId && c.hostMode === "hosted"
  );
  if (!comp) {
    return NextResponse.json(
      { error: "Không tìm thấy sự kiện Hosted phù hợp." },
      { status: 400 }
    );
  }

  const trackId = body.trackId ?? (comp.tracks?.[0]?.id ?? "ai-tech");
  const university = (
    body.university ?? "ĐH Bách khoa Hà Nội (HUST)"
  ).trim();

  const outcome = await withDbWrite((db) => {
    const num = db.nextSubmissionSeq;
    const titles = SIM_TITLES[trackId];
    const uniId = normalizeUniversityId(university);
    const scopedSubs = db.submissions.filter((s) => s.competitionId === compId);

    const assignment = assignJudgesForSubmission(
      {
        teamId: `team-sim-${num}`,
        university,
        memberUniversityIds: [uniId],
        trackId,
      },
      db.judges,
      scopedSubs,
      2
    );

    const created: TrackSubmission = {
      id: `SUB-${db.nextSubmissionSeq++}`,
      competitionId: compId,
      teamId: `team-sim-${num}`,
      teamName: `Squad #${num}`,
      universityId: uniId,
      university,
      memberUniversityIds: [uniId],
      trackId,
      projectTitle: titles[num % titles.length],
      tagline: "Sản phẩm nộp theo Track trên hustly buddy.",
      pitchDeckUrl: `https://pitch.hustlyspace.com/squad-${num}`,
      demoUrl: `https://squad-${num}.vercel.app`,
      submittedAt: new Date().toISOString(),
      assignedJudgeIds: assignment.assignedJudgeIds,
      coiAvoidedNames: assignment.coiAvoidedNames,
      assignmentNoteVi: assignment.assignmentNoteVi,
      isManualLocked: false,
    };

    db.submissions.unshift(created);
    return { created, submissions: db.submissions };
  });

  return NextResponse.json(outcome);
}
