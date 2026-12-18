import { NextResponse } from "next/server";
import { getAuthenticatedJudge } from "@/lib/judge-auth";
import { getJudgeAssignedSubmissionsBundle } from "@/lib/server-db";

export async function GET() {
  try {
    const judge = await getAuthenticatedJudge();
    if (!judge) {
      return NextResponse.json(
        { error: "Vui lòng đăng nhập bằng email giám khảo đã được cấp quyền." },
        { status: 401 }
      );
    }

    const submissions = await getJudgeAssignedSubmissionsBundle(judge.id);

    return NextResponse.json({ judge, submissions });
  } catch (error) {
    console.error("Unable to load assigned judge submissions:", error);
    return NextResponse.json(
      { error: "Không tải được danh sách bài được phân công." },
      { status: 503 }
    );
  }
}
