import { NextResponse } from "next/server";
import { getAuthenticatedJudge } from "@/lib/judge-auth";
import { isSubmissionAssignedToJudge } from "@/lib/judging";
import { withDbRead } from "@/lib/server-db";

export async function GET() {
  try {
    const judge = await getAuthenticatedJudge();
    if (!judge) {
      return NextResponse.json(
        { error: "Vui lòng đăng nhập bằng email giám khảo đã được cấp quyền." },
        { status: 401 }
      );
    }

    const submissions = await withDbRead((db) =>
      db.submissions
        .filter((submission) =>
          isSubmissionAssignedToJudge(submission.assignedJudgeIds, judge.id)
        )
        .map((submission) => ({
          id: submission.id,
          competitionId: submission.competitionId,
          teamName: submission.teamName,
          university: submission.university,
          trackId: submission.trackId,
          projectTitle: submission.projectTitle,
          tagline: submission.tagline,
          pitchDeckUrl: submission.pitchDeckUrl,
          demoUrl: submission.demoUrl,
          submittedAt: submission.submittedAt,
          evaluation:
            db.evaluations.find(
              (evaluation) =>
                evaluation.submissionId === submission.id &&
                evaluation.judgeId === judge.id
            ) ?? null,
        }))
    );

    return NextResponse.json({ judge, submissions });
  } catch (error) {
    console.error("Unable to load assigned judge submissions:", error);
    return NextResponse.json(
      { error: "Không tải được danh sách bài được phân công." },
      { status: 503 }
    );
  }
}
