import { NextResponse } from "next/server";
import { getAuthenticatedJudge } from "@/lib/judge-auth";

export async function GET() {
  try {
    const judge = await getAuthenticatedJudge();
    return NextResponse.json({
      authenticated: Boolean(judge),
      judge: judge ? { id: judge.id, email: judge.email, name: judge.name } : null,
    });
  } catch (error) {
    console.error("Unable to check judge session:", error);
    return NextResponse.json(
      { error: "Cổng giám khảo chưa được cấu hình đầy đủ." },
      { status: 503 }
    );
  }
}
