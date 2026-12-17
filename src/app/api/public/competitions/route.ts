import { NextResponse } from "next/server";
import { withDbRead } from "@/lib/server-db";
import { getFirebaseCollection } from "@/lib/firebase/data";

export async function GET() {
  try {
    const snapshot = await getFirebaseCollection("platform_competitions")
      .where("is_published", "==", true)
      .get();
    const data: Record<string, unknown>[] = snapshot.docs
      .map((document) => ({
        id: document.id,
        ...document.data(),
      }) as Record<string, unknown>)
      .sort((a, b) =>
        String(b.created_at ?? "").localeCompare(String(a.created_at ?? ""))
      );
    const participantsByCompetition = await withDbRead((db) => {
      const counts: Record<string, number> = {};
      for (const record of db.ipRecords) {
        if (record.revoked) continue;
        for (const competitionId of Object.keys(record.activeTeamByCompetition)) {
          counts[competitionId] = (counts[competitionId] ?? 0) + 1;
        }
      }
      return counts;
    });
    const competitions = data.map((row) => ({
      id: row.id,
      slug: row.slug,
      title: row.title,
      organizer: row.organizer,
      hostMode: row.host_mode,
      type: row.type,
      status: row.status,
      location: row.location,
      timeline: row.timeline,
      deadline: row.deadline,
      prizePool: row.prize_pool,
      participantsCount:
        participantsByCompetition[String(row.id)] ??
        (typeof row.participants_count === "number"
          ? row.participants_count
          : 0),
      summaryVi: row.summary_vi,
      tracks: row.tracks ?? [],
      externalUrl: row.external_url ?? undefined,
      externalSourceLabel: row.external_source_label ?? undefined,
    }));

    return NextResponse.json({ competitions });
  } catch (error) {
    console.error("Unable to list published platform competitions:", error);
    return NextResponse.json(
      { error: "Không tải được cuộc thi đã xuất bản." },
      { status: 503 }
    );
  }
}
