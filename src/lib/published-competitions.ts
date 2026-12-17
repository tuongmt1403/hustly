import "server-only";
import { Competition, TrackDefinition } from "@/lib/types";
import { getFirebaseCollection } from "@/lib/firebase/data";
import {
  DEMO_CATALOG_ENABLED,
  DEMO_COMPETITIONS,
  INITIAL_COMPETITIONS,
} from "@/lib/mock-data";

function parseTrackDefinition(value: unknown): TrackDefinition | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null;
  }
  const track = value as Record<string, unknown>;
  const id = track.id;
  const criteriaValue = track.criteriaVi;
  if (
    (id !== "ai-tech" &&
      id !== "edtech" &&
      id !== "fintech" &&
      id !== "social-impact") ||
    typeof track.nameVi !== "string" ||
    typeof track.shortLabel !== "string" ||
    typeof track.descriptionVi !== "string" ||
    !Array.isArray(criteriaValue)
  ) {
    return null;
  }
  const criteriaVi = criteriaValue.filter(
    (criterion): criterion is string => typeof criterion === "string"
  );
  if (criteriaVi.length !== criteriaValue.length) return null;
  return {
    id,
    nameVi: track.nameVi,
    shortLabel: track.shortLabel,
    descriptionVi: track.descriptionVi,
    criteriaVi,
  };
}

export async function getPublishedCompetitionBySlug(
  slug: string
): Promise<Competition | null> {
  if (!process.env.FIREBASE_PROJECT_ID && !process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID) {
    if (DEMO_CATALOG_ENABLED) {
      return DEMO_COMPETITIONS.find((competition) => competition.slug === slug) ?? null;
    }
    if (process.env.NODE_ENV === "production") {
      throw new Error("Firestore competition catalog is not configured.");
    }
    return null;
  }

  try {
    const snapshot = await getFirebaseCollection("platform_competitions")
      .where("slug", "==", slug)
      .limit(1)
      .get();
    const document = snapshot.docs.find(
      (candidate) => candidate.get("is_published") === true
    );
    return document
      ? mapPublishedCompetition({
          id: document.id,
          ...document.data(),
        })
      : null;
  } catch (error) {
    console.error("Unable to load published competition:", error);
    if (DEMO_CATALOG_ENABLED) {
      return DEMO_COMPETITIONS.find((competition) => competition.slug === slug) ?? null;
    }
    throw error;
  }
}

export async function getPublishedCompetitionById(
  id: string
): Promise<Competition | null> {
  const staticCompetition = [...INITIAL_COMPETITIONS, ...DEMO_COMPETITIONS].find(
    (competition) => competition.id === id
  );
  if (staticCompetition) return staticCompetition;
  if (!process.env.FIREBASE_PROJECT_ID && !process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID) {
    if (DEMO_CATALOG_ENABLED) return null;
    if (process.env.NODE_ENV === "production") {
      throw new Error("Firestore competition catalog is not configured.");
    }
    return null;
  }

  const document = await getFirebaseCollection("platform_competitions").doc(id).get();
  if (!document.exists || document.get("is_published") !== true) return null;
  return mapPublishedCompetition({ id: document.id, ...document.data() });
}

function mapPublishedCompetition(data: Record<string, unknown>): Competition {
  const readString = (value: unknown) =>
    typeof value === "string" ? value : "";
  return {
    id: readString(data.id),
    slug: readString(data.slug),
    title: readString(data.title),
    organizer: readString(data.organizer),
    hostMode: data.host_mode as Competition["hostMode"],
    type: data.type as Competition["type"],
    status: data.status as Competition["status"],
    location: readString(data.location),
    timeline: readString(data.timeline),
    deadline: readString(data.deadline),
    prizePool: readString(data.prize_pool),
    participantsCount:
      typeof data.participants_count === "number" ? data.participants_count : 0,
    summaryVi: readString(data.summary_vi),
    tracks: Array.isArray(data.tracks)
      ? data.tracks
          .map(parseTrackDefinition)
          .filter((track): track is TrackDefinition => track !== null)
      : [],
    externalUrl: readString(data.external_url) || undefined,
    externalSourceLabel: readString(data.external_source_label) || undefined,
  };
}
