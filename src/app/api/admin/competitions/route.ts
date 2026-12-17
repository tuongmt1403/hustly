import { NextRequest, NextResponse } from "next/server";
import { HACK_TRACKS, INITIAL_COMPETITIONS } from "@/lib/mock-data";
import { getPlatformAdmin } from "@/lib/platform-admin";
import { getFirebaseAdminFirestore } from "@/lib/firebase/admin";
import { getFirebaseCollection } from "@/lib/firebase/data";

type CompetitionInput = {
  slug?: unknown;
  title?: unknown;
  organizer?: unknown;
  hostMode?: unknown;
  type?: unknown;
  status?: unknown;
  location?: unknown;
  timeline?: unknown;
  deadline?: unknown;
  prizePool?: unknown;
  summaryVi?: unknown;
  tracks?: unknown;
  externalUrl?: unknown;
  externalSourceLabel?: unknown;
  isPublished?: unknown;
};

function parseCompetition(input: CompetitionInput) {
  const slug = typeof input.slug === "string" ? input.slug.trim() : "";
  const title = typeof input.title === "string" ? input.title.trim() : "";
  const organizer =
    typeof input.organizer === "string" ? input.organizer.trim() : "";
  const hostMode =
    input.hostMode === "hosted" || input.hostMode === "external"
      ? input.hostMode
      : null;
  const type =
    input.type === "hackathon" ||
    input.type === "case" ||
    input.type === "pitch" ||
    input.type === "research"
      ? input.type
      : null;
  const status =
    input.status === "open" ||
    input.status === "ongoing" ||
    input.status === "upcoming" ||
    input.status === "ended"
      ? input.status
      : null;
  const location =
    typeof input.location === "string" ? input.location.trim() : "";
  const timeline =
    typeof input.timeline === "string" ? input.timeline.trim() : "";
  const deadline =
    typeof input.deadline === "string" ? input.deadline.trim() : "";
  const prizePool =
    typeof input.prizePool === "string" ? input.prizePool.trim() : "";
  const summaryVi =
    typeof input.summaryVi === "string" ? input.summaryVi.trim() : "";
  const requestedTrackIds = Array.isArray(input.tracks) ? input.tracks : null;
  const externalUrl =
    typeof input.externalUrl === "string" ? input.externalUrl.trim() : "";
  const externalSourceLabel =
    typeof input.externalSourceLabel === "string"
      ? input.externalSourceLabel.trim()
      : "";

  if (
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) ||
    !title ||
    !organizer ||
    !hostMode ||
    !type ||
    !status ||
    !location ||
    !timeline ||
    !deadline ||
    !summaryVi
  ) {
    return null;
  }

  const validTrackIds: string[] = HACK_TRACKS.map((track) => track.id);
  if (
    !requestedTrackIds ||
    requestedTrackIds.some(
      (id) => typeof id !== "string" || !validTrackIds.includes(id)
    )
  ) {
    return null;
  }
  const selectedTrackIds = new Set<string>(
    requestedTrackIds.filter((id): id is string => typeof id === "string")
  );
  const tracks = HACK_TRACKS.filter((track) => selectedTrackIds.has(track.id));
  if (hostMode === "hosted" && tracks.length === 0) return null;

  if (INITIAL_COMPETITIONS.some((competition) => competition.slug === slug)) {
    return null;
  }

  const deadlineDate = new Date(`${deadline}T00:00:00.000Z`);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(deadline) ||
    Number.isNaN(deadlineDate.getTime()) ||
    deadlineDate.toISOString().slice(0, 10) !== deadline
  ) {
    return null;
  }

  if (hostMode === "external" && !externalUrl) return null;
  if (externalUrl) {
    try {
      const url = new URL(externalUrl);
      if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    } catch {
      return null;
    }
  }

  return {
    slug,
    title,
    organizer,
    host_mode: hostMode,
    type,
    status,
    location,
    timeline,
    deadline,
    prize_pool: prizePool,
    summary_vi: summaryVi,
    tracks: tracks.map((track) => ({
      id: track.id,
      nameVi: track.nameVi,
      shortLabel: track.shortLabel,
      descriptionVi: track.descriptionVi,
      criteriaVi: [...track.criteriaVi],
    })),
    external_url: externalUrl || null,
    external_source_label: externalSourceLabel || null,
    is_published: input.isPublished === true,
  };
}

function toCompetition(row: Record<string, unknown>) {
  return {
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
    participantsCount: row.participants_count ?? 0,
    summaryVi: row.summary_vi,
    tracks: row.tracks ?? [],
    externalUrl: row.external_url ?? undefined,
    externalSourceLabel: row.external_source_label ?? undefined,
    isPublished: row.is_published,
  };
}

export async function GET() {
  try {
    const admin = await getPlatformAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Không có quyền Admin." }, { status: 401 });
    }

    const snapshot = await getFirebaseCollection("platform_competitions").get();
    const competitions = snapshot.docs
      .sort((a, b) =>
        String(b.get("created_at") ?? "").localeCompare(
          String(a.get("created_at") ?? "")
        )
      )
      .map((document) => toCompetition({ id: document.id, ...document.data() }));
    return NextResponse.json({ competitions });
  } catch (error) {
    console.error("Unable to list platform competitions:", error);
    return NextResponse.json(
      { error: "Không tải được cuộc thi từ cơ sở dữ liệu." },
      { status: 503 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await getPlatformAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Không có quyền Admin." }, { status: 401 });
    }

    let input: CompetitionInput;
    try {
      input = (await req.json()) as CompetitionInput;
    } catch {
      return NextResponse.json({ error: "Dữ liệu không hợp lệ." }, { status: 400 });
    }

    const values = parseCompetition(input);
    if (!values) {
      return NextResponse.json(
        { error: "Thông tin cuộc thi chưa hợp lệ hoặc còn thiếu." },
        { status: 400 }
      );
    }

    const firestore = getFirebaseAdminFirestore();
    const collection = firestore.collection("platform_competitions");
    const document = collection.doc();
    const now = new Date().toISOString();
    const record = {
      ...values,
      id: document.id,
      participants_count: 0,
      created_by: admin.id,
      created_at: now,
      updated_at: now,
    };
    try {
      await firestore.runTransaction(async (transaction) => {
        const duplicate = await transaction.get(
          collection.where("slug", "==", values.slug).limit(1)
        );
        if (!duplicate.empty) {
          throw new Error("HUSTLY_DUPLICATE_COMPETITION_SLUG");
        }
        transaction.create(document, record);
      });
    } catch (error) {
      if (
        error instanceof Error &&
        error.message === "HUSTLY_DUPLICATE_COMPETITION_SLUG"
      ) {
        return NextResponse.json(
          { error: "Đường dẫn (slug) này đã được sử dụng." },
          { status: 409 }
        );
      }
      throw error;
    }
    return NextResponse.json({ competition: toCompetition(record) }, { status: 201 });
  } catch (error) {
    console.error("Unable to create platform competition:", error);
    return NextResponse.json(
      { error: "Không thể tạo cuộc thi." },
      { status: 503 }
    );
  }
}
