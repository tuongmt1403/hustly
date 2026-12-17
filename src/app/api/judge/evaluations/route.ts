import { NextRequest, NextResponse } from "next/server";
import { TRACK_MAP } from "@/lib/mock-data";
import { getAuthenticatedJudge } from "@/lib/judge-auth";
import {
  isJudgeClassification,
  isJudgeScoreList,
  isSubmissionAssignedToJudge,
} from "@/lib/judging";
import { withDbWrite } from "@/lib/server-db";
import type { JudgeEvaluation } from "@/lib/types";

export async function POST(req: NextRequest) {
  let body: {
    submissionId?: unknown;
    scores?: unknown;
    classification?: unknown;
    comment?: unknown;
  };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Dữ liệu không hợp lệ." }, { status: 400 });
  }

  const submissionId =
    typeof body.submissionId === "string" ? body.submissionId.trim() : "";
  const classification = isJudgeClassification(body.classification)
    ? body.classification
    : null;
  const comment = typeof body.comment === "string" ? body.comment.trim() : "";
  const scores = body.scores;
  if (
    !submissionId ||
    !classification ||
    comment.length > 2000 ||
    !isJudgeScoreList(scores)
  ) {
    return NextResponse.json(
      { error: "Điểm phải là số nguyên 1–10; hãy kiểm tra phân loại và nhận xét." },
      { status: 400 }
    );
  }

  try {
    const judge = await getAuthenticatedJudge();
    if (!judge) {
      return NextResponse.json(
        { error: "Vui lòng đăng nhập bằng tài khoản giám khảo." },
        { status: 401 }
      );
    }

    const result = await withDbWrite((db) => {
      const submission = db.submissions.find(
        (candidate) => candidate.id === submissionId
      );
      if (!submission) return { status: 404 as const };
      if (!isSubmissionAssignedToJudge(submission.assignedJudgeIds, judge.id)) {
        return { status: 403 as const };
      }

      const criteriaCount = TRACK_MAP[submission.trackId]?.criteriaVi.length;
      if (!criteriaCount || !isJudgeScoreList(scores, criteriaCount)) {
        return { status: 400 as const };
      }

      const evaluation: JudgeEvaluation = {
        id: `${submission.id}:${judge.id}`,
        submissionId: submission.id,
        judgeId: judge.id,
        scores,
        classification,
        comment,
        updatedAt: new Date().toISOString(),
      };
      const existingIndex = db.evaluations.findIndex(
        (candidate) =>
          candidate.submissionId === submission.id &&
          candidate.judgeId === judge.id
      );
      if (existingIndex === -1) db.evaluations.push(evaluation);
      else db.evaluations[existingIndex] = evaluation;
      return { status: 200 as const, evaluation };
    });

    if (result.status !== 200) {
      const messages = {
        400: "Số tiêu chí chấm không khớp với Track.",
        403: "Bài thi này chưa được phân công cho tài khoản của bạn.",
        404: "Không tìm thấy bài dự thi.",
      } as const;
      return NextResponse.json(
        { error: messages[result.status] },
        { status: result.status }
      );
    }

    return NextResponse.json({ evaluation: result.evaluation });
  } catch (error) {
    console.error("Unable to save judge evaluation:", error);
    return NextResponse.json(
      { error: "Không lưu được phiếu chấm. Vui lòng thử lại." },
      { status: 503 }
    );
  }
}
