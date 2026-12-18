import crypto from "node:crypto";
import type {
  Candidate,
  CloneAlert,
  CompetitionChatMessage,
  CompetitionSuggestion,
  IpSessionRecord,
  JoinRequest,
  Judge,
  JudgeEvaluation,
  Team,
  TrackSubmission,
} from "./types";

export interface ServerDatabase {
  version: number;
  nextAlertSeq: number;
  nextSessionSeq: number;
  nextSubmissionSeq: number;
  nextJoinRequestSeq: number;
  nextSuggestionSeq: number;
  nextCandidateSeq: number;
  nextChatSeq: number;
  ipRecords: IpSessionRecord[];
  cloneAlerts: CloneAlert[];
  teams: Team[];
  candidates: Candidate[];
  candidateAuthUserIds: Record<string, string>;
  judges: Judge[];
  submissions: TrackSubmission[];
  evaluations: JudgeEvaluation[];
  joinRequests: JoinRequest[];
  suggestions: CompetitionSuggestion[];
  chatMessages: CompetitionChatMessage[];
}

export type HustlyDb = ServerDatabase;

export const FIRESTORE_SCHEMA_VERSION = 2;

export const FIRESTORE_COLLECTIONS = {
  meta: "hustly_meta",
  teams: "hustly_teams",
  candidates: "hustly_candidates",
  judges: "hustly_judges",
  submissions: "hustly_submissions",
  evaluations: "hustly_evaluations",
  joinRequests: "hustly_join_requests",
  suggestions: "hustly_suggestions",
  chatMessages: "hustly_chat_messages",
  ipRecords: "hustly_ip_records",
  cloneAlerts: "hustly_clone_alerts",
  platformCompetitions: "platform_competitions",
  sponsorInquiries: "sponsor_inquiries",
  rateLimits: "hustly_rate_limits",
} as const;

export const FIRESTORE_META_DOC_ID = "counters";
export const LEGACY_STATE_COLLECTION = "hustly_app_state";
export const LEGACY_STATE_DOC = "current";

export const DOMAIN_STATE_COLLECTION_NAMES = [
  FIRESTORE_COLLECTIONS.teams,
  FIRESTORE_COLLECTIONS.candidates,
  FIRESTORE_COLLECTIONS.judges,
  FIRESTORE_COLLECTIONS.submissions,
  FIRESTORE_COLLECTIONS.evaluations,
  FIRESTORE_COLLECTIONS.joinRequests,
  FIRESTORE_COLLECTIONS.suggestions,
  FIRESTORE_COLLECTIONS.chatMessages,
  FIRESTORE_COLLECTIONS.ipRecords,
  FIRESTORE_COLLECTIONS.cloneAlerts,
] as const;

export const ALL_BACKUP_COLLECTION_NAMES = [
  FIRESTORE_COLLECTIONS.meta,
  ...DOMAIN_STATE_COLLECTION_NAMES,
  FIRESTORE_COLLECTIONS.platformCompetitions,
  FIRESTORE_COLLECTIONS.sponsorInquiries,
] as const;

export function encodeFirestoreDocId(rawId: string): string {
  const sanitized = rawId.trim().replace(/\//g, "__");
  if (!sanitized || sanitized === "." || sanitized === "..") {
    return `doc_${Buffer.from(rawId, "utf8").toString("hex")}`;
  }
  return sanitized;
}

export function stripUndefinedDeep<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function stableSortValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(stableSortValue);
  }
  if (value !== null && typeof value === "object") {
    const record = value as Record<string, unknown>;
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(record).sort()) {
      const entry = record[key];
      if (entry !== undefined) {
        sorted[key] = stableSortValue(entry);
      }
    }
    return sorted;
  }
  return value;
}

export function canonicalSerialize(value: unknown): string {
  return JSON.stringify(stableSortValue(value));
}

export interface CollectionDocEntry {
  docId: string;
  data: Record<string, unknown>;
}

export interface CollectionChangeSet {
  collection: string;
  upserts: CollectionDocEntry[];
  deletes: string[];
}

export interface StateCollectionDiff {
  metaChanged: boolean;
  metaDoc: Record<string, unknown>;
  collectionChanges: CollectionChangeSet[];
}

function buildMetaCountersFields(db: ServerDatabase) {
  return {
    schemaVersion: FIRESTORE_SCHEMA_VERSION,
    version: db.version,
    nextAlertSeq: db.nextAlertSeq,
    nextSessionSeq: db.nextSessionSeq,
    nextSubmissionSeq: db.nextSubmissionSeq,
    nextJoinRequestSeq: db.nextJoinRequestSeq,
    nextSuggestionSeq: db.nextSuggestionSeq,
    nextCandidateSeq: db.nextCandidateSeq,
    nextChatSeq: db.nextChatSeq,
  };
}

function toRecordMap(
  entries: CollectionDocEntry[]
): Map<string, { data: Record<string, unknown>; hash: string }> {
  const map = new Map<string, { data: Record<string, unknown>; hash: string }>();
  for (const entry of entries) {
    const clean = stripUndefinedDeep(entry.data);
    map.set(entry.docId, {
      data: clean,
      hash: canonicalSerialize(clean),
    });
  }
  return map;
}

function extractDomainEntries(db: ServerDatabase): Array<{
  collection: string;
  entries: CollectionDocEntry[];
}> {
  return [
    {
      collection: FIRESTORE_COLLECTIONS.teams,
      entries: db.teams.map((item) => ({
        docId: encodeFirestoreDocId(item.id),
        data: item as unknown as Record<string, unknown>,
      })),
    },
    {
      collection: FIRESTORE_COLLECTIONS.candidates,
      entries: db.candidates.map((item) => {
        const authUid = db.candidateAuthUserIds[item.id];
        return {
          docId: encodeFirestoreDocId(item.id),
          data: {
            ...(item as unknown as Record<string, unknown>),
            ...(typeof authUid === "string" && authUid
              ? { _authUserId: authUid }
              : {}),
          },
        };
      }),
    },
    {
      collection: FIRESTORE_COLLECTIONS.judges,
      entries: db.judges.map((item) => ({
        docId: encodeFirestoreDocId(item.id),
        data: item as unknown as Record<string, unknown>,
      })),
    },
    {
      collection: FIRESTORE_COLLECTIONS.submissions,
      entries: db.submissions.map((item) => ({
        docId: encodeFirestoreDocId(item.id),
        data: item as unknown as Record<string, unknown>,
      })),
    },
    {
      collection: FIRESTORE_COLLECTIONS.evaluations,
      entries: db.evaluations.map((item) => ({
        docId: encodeFirestoreDocId(item.id),
        data: item as unknown as Record<string, unknown>,
      })),
    },
    {
      collection: FIRESTORE_COLLECTIONS.joinRequests,
      entries: db.joinRequests.map((item) => ({
        docId: encodeFirestoreDocId(item.id),
        data: item as unknown as Record<string, unknown>,
      })),
    },
    {
      collection: FIRESTORE_COLLECTIONS.suggestions,
      entries: db.suggestions.map((item) => ({
        docId: encodeFirestoreDocId(item.id),
        data: item as unknown as Record<string, unknown>,
      })),
    },
    {
      collection: FIRESTORE_COLLECTIONS.chatMessages,
      entries: db.chatMessages.map((item) => ({
        docId: encodeFirestoreDocId(item.id),
        data: item as unknown as Record<string, unknown>,
      })),
    },
    {
      collection: FIRESTORE_COLLECTIONS.ipRecords,
      entries: db.ipRecords.map((item) => ({
        docId: encodeFirestoreDocId(item.id),
        data: item as unknown as Record<string, unknown>,
      })),
    },
    {
      collection: FIRESTORE_COLLECTIONS.cloneAlerts,
      entries: db.cloneAlerts.map((item) => ({
        docId: encodeFirestoreDocId(item.id),
        data: item as unknown as Record<string, unknown>,
      })),
    },
  ];
}

export function buildFullStateCollectionSnapshots(db: ServerDatabase): {
  metaDoc: Record<string, unknown>;
  collections: Array<{ collection: string; docs: CollectionDocEntry[] }>;
} {
  const metaDoc: Record<string, unknown> = {
    ...buildMetaCountersFields(db),
    updatedAt: new Date().toISOString(),
  };
  const collections = extractDomainEntries(db).map(({ collection, entries }) => ({
    collection,
    docs: entries.map((entry) => ({
      docId: entry.docId,
      data: stripUndefinedDeep(entry.data),
    })),
  }));
  return { metaDoc, collections };
}

export function computeStateCollectionDiff(
  before: ServerDatabase,
  after: ServerDatabase
): StateCollectionDiff {
  const beforeCounters = buildMetaCountersFields(before);
  const afterCounters = buildMetaCountersFields(after);
  const metaChanged =
    canonicalSerialize(beforeCounters) !== canonicalSerialize(afterCounters);
  const metaDoc: Record<string, unknown> = {
    ...afterCounters,
    updatedAt: new Date().toISOString(),
  };

  const beforeSlices = extractDomainEntries(before);
  const afterSlices = extractDomainEntries(after);
  const collectionChanges: CollectionChangeSet[] = [];

  for (let i = 0; i < afterSlices.length; i += 1) {
    const beforeSlice = beforeSlices[i];
    const afterSlice = afterSlices[i];
    const beforeMap = toRecordMap(beforeSlice.entries);
    const afterMap = toRecordMap(afterSlice.entries);

    const upserts: CollectionDocEntry[] = [];
    const deletes: string[] = [];

    for (const [docId, afterVal] of afterMap.entries()) {
      const prevVal = beforeMap.get(docId);
      if (!prevVal || prevVal.hash !== afterVal.hash) {
        upserts.push({ docId, data: afterVal.data });
      }
    }

    for (const docId of beforeMap.keys()) {
      if (!afterMap.has(docId)) {
        deletes.push(docId);
      }
    }

    if (upserts.length > 0 || deletes.length > 0) {
      collectionChanges.push({
        collection: afterSlice.collection,
        upserts,
        deletes,
      });
    }
  }

  return {
    metaChanged,
    metaDoc,
    collectionChanges,
  };
}

export interface BackupEnvelope {
  schemaVersion: number;
  createdAt: string;
  projectId?: string;
  counts: Record<string, number>;
  collections: Record<string, Record<string, unknown>>;
  checksum: string;
}

export function computeBackupChecksum(
  collections: Record<string, Record<string, unknown>>
): string {
  return crypto
    .createHash("sha256")
    .update(canonicalSerialize(collections), "utf8")
    .digest("hex");
}

export function verifyBackupEnvelope(
  envelope: unknown
):
  | {
      valid: true;
      envelope: BackupEnvelope;
    }
  | {
      valid: false;
      error: string;
    } {
  if (typeof envelope !== "object" || envelope === null || Array.isArray(envelope)) {
    return { valid: false, error: "Backup file root must be a JSON object." };
  }
  const raw = envelope as Partial<BackupEnvelope>;
  if (
    typeof raw.schemaVersion !== "number" ||
    raw.schemaVersion !== FIRESTORE_SCHEMA_VERSION
  ) {
    return {
      valid: false,
      error: `Unsupported backup schemaVersion (expected ${FIRESTORE_SCHEMA_VERSION}).`,
    };
  }
  if (typeof raw.createdAt !== "string" || !raw.createdAt) {
    return { valid: false, error: "Backup createdAt timestamp is missing." };
  }
  if (
    typeof raw.collections !== "object" ||
    raw.collections === null ||
    Array.isArray(raw.collections)
  ) {
    return { valid: false, error: "Backup collections map is missing or invalid." };
  }
  for (const [colName, docs] of Object.entries(raw.collections)) {
    if (typeof docs !== "object" || docs === null || Array.isArray(docs)) {
      return {
        valid: false,
        error: `Backup collection "${colName}" has invalid documents map.`,
      };
    }
  }
  if (typeof raw.checksum !== "string" || !/^[a-f0-9]{64}$/i.test(raw.checksum)) {
    return { valid: false, error: "Backup checksum is missing or malformed." };
  }
  const expected = computeBackupChecksum(raw.collections);
  const actualBuf = Buffer.from(raw.checksum.toLowerCase(), "hex");
  const expectedBuf = Buffer.from(expected.toLowerCase(), "hex");
  if (
    actualBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(actualBuf, expectedBuf)
  ) {
    return {
      valid: false,
      error: "Backup checksum verification failed (file may be corrupted or tampered).",
    };
  }

  const counts: Record<string, number> = {};
  for (const [colName, docs] of Object.entries(raw.collections)) {
    counts[colName] = Object.keys(docs).length;
  }

  return {
    valid: true,
    envelope: {
      schemaVersion: raw.schemaVersion,
      createdAt: raw.createdAt,
      ...(typeof raw.projectId === "string" ? { projectId: raw.projectId } : {}),
      counts,
      collections: raw.collections,
      checksum: raw.checksum.toLowerCase(),
    },
  };
}
