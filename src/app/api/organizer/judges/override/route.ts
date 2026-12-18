import { NextRequest, NextResponse } from "next/server";
import {
  getJudgeLoadMap,
  hasConflictOfInterest,
} from "@/lib/judge-balancer";
import { isVerifiedOrganizerRequest } from "@/lib/server-auth";
import { withDbWrite } from "@/lib/server-db";

export async function POST(req: NextRequest) {
  if (!(await isVerifiedOrganizerRequest(req))) {
    return NextResponse.json(
      { error: "Vui lòng đăng nhập quyền BTC." },
      { status: 401 }
    );
  }

  let body: {
    submissionId?: string;
    oldJudgeId?: string;
    newJudgeId?: string;
    mode?: "swap" | "add_backup";
  };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Dữ liệu không hợp lệ." }, { status: 400 });
  }

  const { submissionId, oldJudgeId, newJudgeId, mode = "swap" } = body;
  if (!submissionId || !newJudgeId) {
    return NextResponse.json(
      { error: "Thiếu thông tin bài nộp hoặc giám khảo mới." },
      { status: 400 }
    );
  }

  const outcome = await withDbWrite((db) => {
    const sub = db.submissions.find((s) => s.id === submissionId);
    const nextJudge = db.judges.find((j) => j.id === newJudgeId);
    if (!sub || !nextJudge) {
      return { status: 404, error: "Không tìm thấy bài nộp hoặc giám khảo." };
    }

    if (sub.assignedJudgeIds.includes(newJudgeId)) {
      return { status: 400, error: "Giám khảo này đã được phân chấm bài này." };
    }

    if (mode === "swap") {
      if (!oldJudgeId || !sub.assignedJudgeIds.includes(oldJudgeId)) {
        return {
          status: 400,
          error: "Giám khảo cần thay thế không tồn tại trong phân công hiện tại.",
        };
      }
      if (!nextJudge.tracks.includes(sub.trackId)) {
        return {
          status: 400,
          error: `${nextJudge.name} không thuộc chuyên môn Track này.`,
        };
      }
    } else if (sub.assignedJudgeIds.length >= 2) {
      return {
        status: 400,
        error: "Bài nộp đã có đủ 2 giám khảo chấm chéo.",
      };
    }

    // Strict maxCapacity enforcement
    const scopedSubs = db.submissions.filter(
      (s) => s.competitionId === sub.competitionId
    );
    const loads = getJudgeLoadMap(db.judges, scopedSubs);
    const nextLoad = loads[nextJudge.id] ?? 0;
    if (nextLoad >= nextJudge.maxCapacity) {
      return {
        status: 400,
        error: `${nextJudge.name} đã đạt giới hạn tối đa (${nextLoad}/${nextJudge.maxCapacity} bài).`,
      };
    }

    // Strict multi-member university + mentor COI check
    const coi = hasConflictOfInterest(
      nextJudge,
      sub.teamId,
      sub.university,
      sub.memberUniversityIds
    );
    if (coi.hasCoi) {
      return {
        status: 400,
        error: `Không thể chọn ${nextJudge.name}: ${coi.reasonVi}.`,
      };
    }

    if (mode === "add_backup") {
      sub.assignedJudgeIds = [...sub.assignedJudgeIds, newJudgeId];
      sub.assignmentNoteVi = `BTC đã bổ sung giám khảo dự phòng ${nextJudge.name} (đã kiểm tra COI & giới hạn tải).`;
    } else {
      sub.assignedJudgeIds = sub.assignedJudgeIds.map((id) =>
        id === oldJudgeId ? newJudgeId : id
      );
      sub.assignmentNoteVi = `BTC đã điều chuyển sang ${nextJudge.name} (đã khóa thủ công, kiểm tra COI & tải).`;
    }
    sub.isManualLocked = true;

    // Recalculate coiAvoidedNames accurately for transparency
    const trackPool = db.judges.filter((j) => j.tracks.includes(sub.trackId));
    sub.coiAvoidedNames = trackPool
      .map((j) => {
        const res = hasConflictOfInterest(
          j,
          sub.teamId,
          sub.university,
          sub.memberUniversityIds
        );
        return res.hasCoi ? `${j.name} · ${res.reasonVi}` : null;
      })
      .filter((x): x is string => Boolean(x));

    return { status: 200, submissions: db.submissions };
  });

  if (outcome.status !== 200) {
    return NextResponse.json(
      { error: outcome.error },
      { status: outcome.status }
    );
  }

  return NextResponse.json({ submissions: outcome.submissions });
}
