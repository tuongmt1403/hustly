import { NextResponse } from "next/server";
import { withDbRead } from "@/lib/server-db";

export async function GET() {
  const data = await withDbRead((db) => ({
    teams: db.teams,
    candidates: db.candidates,
  }));
  return NextResponse.json(data);
}
