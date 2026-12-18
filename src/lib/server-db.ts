import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import type { DocumentData, Firestore, WriteBatch } from "firebase-admin/firestore";
import { getFirebaseAdminFirestore } from "@/lib/firebase/admin";
import {
  buildFullStateCollectionSnapshots,
  computeStateCollectionDiff,
  DOMAIN_STATE_COLLECTION_NAMES,
  encodeFirestoreDocId,
  FIRESTORE_COLLECTIONS,
  FIRESTORE_META_DOC_ID,
  FIRESTORE_SCHEMA_VERSION,
  type HustlyDb,
  LEGACY_STATE_COLLECTION,
  LEGACY_STATE_DOC,
  type ServerDatabase,
  stripUndefinedDeep,
} from "./firestore-schema";
import { isJudgeScoreList, isSubmissionAssignedToJudge } from "./judging";
import {
  SEED_CANDIDATES,
  SEED_CHAT_MESSAGES,
  SEED_CLONE_ALERTS,
  SEED_IP_RECORDS,
  SEED_JOIN_REQUESTS,
  SEED_JUDGES,
  SEED_SUBMISSIONS,
  SEED_SUGGESTIONS,
  SEED_TEAMS,
} from "./server-seed";
import type {
  Candidate,
  ChatIntent,
  CloneAlert,
  CompetitionChatMessage,
  CompetitionSuggestion,
  IpSessionRecord,
  JoinRequest,
  Judge,
  JudgeClassification,
  JudgeEvaluation,
  RolePillar,
  Team,
  TrackId,
  TrackSubmission,
  TribeId,
} from "./types";

export type { HustlyDb, ServerDatabase };

const DB_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DB_DIR, "hustly-db.json");
const DB_VERSION = 1;
const BATCH_CHUNK_SIZE = 400;

function maxNumericSuffix(ids: string[], pattern: RegExp): number {
  let max = 0;
  for (const id of ids) {
    const match = pattern.exec(id);
    if (match) {
      const num = Number(match[1]);
      if (Number.isFinite(num) && num > max) max = num;
    }
  }
  return max;
}

export function createSeedDatabase(): ServerDatabase {
  return {
    version: DB_VERSION,
    nextAlertSeq: 1043,
    nextSessionSeq: 5,
    nextSubmissionSeq: 207,
    nextJoinRequestSeq: 1,
    nextSuggestionSeq: 1,
    nextCandidateSeq: 101,
    nextChatSeq: SEED_CHAT_MESSAGES.length + 1,
    ipRecords: structuredClone(SEED_IP_RECORDS),
    cloneAlerts: structuredClone(SEED_CLONE_ALERTS),
    teams: structuredClone(SEED_TEAMS),
    candidates: structuredClone(SEED_CANDIDATES),
    candidateAuthUserIds: {},
    judges: structuredClone(SEED_JUDGES),
    submissions: structuredClone(SEED_SUBMISSIONS),
    evaluations: [],
    joinRequests: structuredClone(SEED_JOIN_REQUESTS),
    suggestions: structuredClone(SEED_SUGGESTIONS),
    chatMessages: structuredClone(SEED_CHAT_MESSAGES),
  };
}

export function migrateParsedDb(
  parsed: Partial<ServerDatabase>,
  includeSeedData = true
): ServerDatabase {
  const ipRecords = Array.isArray(parsed.ipRecords) ? parsed.ipRecords : [];
  const cloneAlerts = Array.isArray(parsed.cloneAlerts)
    ? parsed.cloneAlerts
    : [];
  const rawTeams = Array.isArray(parsed.teams) ? parsed.teams : [];
  const hadChatField = Array.isArray(parsed.chatMessages);

  const teams: Team[] = [...rawTeams];
  if (!hadChatField && includeSeedData) {
    const existingIds = new Set(teams.map((t) => t.id));
    for (const seedTeam of SEED_TEAMS) {
      if (!existingIds.has(seedTeam.id)) {
        teams.push(structuredClone(seedTeam));
      }
    }
  }

  const candidates = Array.isArray(parsed.candidates) ? parsed.candidates : [];
  const candidateAuthUserIds: Record<string, string> = {};
  if (
    parsed.candidateAuthUserIds &&
    typeof parsed.candidateAuthUserIds === "object" &&
    !Array.isArray(parsed.candidateAuthUserIds)
  ) {
    for (const [candidateId, userId] of Object.entries(
      parsed.candidateAuthUserIds
    )) {
      if (typeof userId === "string") {
        candidateAuthUserIds[candidateId] = userId;
      }
    }
  }
  const judges = Array.isArray(parsed.judges) ? parsed.judges : [];
  const submissions = Array.isArray(parsed.submissions)
    ? parsed.submissions
    : [];
  const evaluations = Array.isArray(parsed.evaluations)
    ? parsed.evaluations
    : [];
  const joinRequests = Array.isArray(parsed.joinRequests)
    ? parsed.joinRequests
    : [];
  const suggestions = Array.isArray(parsed.suggestions)
    ? parsed.suggestions
    : [];
  const baseChatMessages =
    Array.isArray(parsed.chatMessages) &&
    (parsed.chatMessages.length > 0 || !includeSeedData)
      ? [...parsed.chatMessages]
      : includeSeedData
        ? structuredClone(SEED_CHAT_MESSAGES)
        : [];

  const existingChatIds = new Set(baseChatMessages.map((m) => m.id));
  const compsWithChat = new Set(baseChatMessages.map((m) => m.competitionId));
  if (includeSeedData) {
    for (const seedMsg of SEED_CHAT_MESSAGES) {
      if (!compsWithChat.has(seedMsg.competitionId) && !existingChatIds.has(seedMsg.id)) {
        baseChatMessages.push(structuredClone(seedMsg));
        existingChatIds.add(seedMsg.id);
      }
    }
  }
  const chatMessages = baseChatMessages;

  const nextAlertSeq =
    typeof parsed.nextAlertSeq === "number" && Number.isFinite(parsed.nextAlertSeq)
      ? parsed.nextAlertSeq
      : Math.max(1043, maxNumericSuffix(cloneAlerts.map((a) => a.id), /^IP-(\d+)$/) + 1);
  const nextSessionSeq =
    typeof parsed.nextSessionSeq === "number" &&
    Number.isFinite(parsed.nextSessionSeq)
      ? parsed.nextSessionSeq
      : Math.max(5, maxNumericSuffix(ipRecords.map((r) => r.id), /^SES-(\d+)$/) + 1);
  const nextSubmissionSeq =
    typeof parsed.nextSubmissionSeq === "number" &&
    Number.isFinite(parsed.nextSubmissionSeq)
      ? parsed.nextSubmissionSeq
      : Math.max(207, maxNumericSuffix(submissions.map((s) => s.id), /^SUB-(\d+)$/) + 1);
  const nextJoinRequestSeq =
    typeof parsed.nextJoinRequestSeq === "number" &&
    Number.isFinite(parsed.nextJoinRequestSeq)
      ? parsed.nextJoinRequestSeq
      : Math.max(1, maxNumericSuffix(joinRequests.map((r) => r.id), /^JR-(\d+)$/) + 1);
  const nextSuggestionSeq =
    typeof parsed.nextSuggestionSeq === "number" &&
    Number.isFinite(parsed.nextSuggestionSeq)
      ? parsed.nextSuggestionSeq
      : Math.max(1, maxNumericSuffix(suggestions.map((s) => s.id), /^SUG-(\d+)$/) + 1);
  const nextCandidateSeq =
    typeof parsed.nextCandidateSeq === "number" &&
    Number.isFinite(parsed.nextCandidateSeq)
      ? parsed.nextCandidateSeq
      : Math.max(101, maxNumericSuffix(candidates.map((c) => c.id), /^cand-(\d+)$/) + 1);
  const maxChatId = maxNumericSuffix(chatMessages.map((m) => m.id), /^MSG-(\d+)$/);
  const nextChatSeq =
    typeof parsed.nextChatSeq === "number" && Number.isFinite(parsed.nextChatSeq)
      ? Math.max(parsed.nextChatSeq, maxChatId + 1)
      : Math.max(SEED_CHAT_MESSAGES.length + 1, maxChatId + 1);

  return {
    version: DB_VERSION,
    nextAlertSeq,
    nextSessionSeq,
    nextSubmissionSeq,
    nextJoinRequestSeq,
    nextSuggestionSeq,
    nextCandidateSeq,
    nextChatSeq,
    ipRecords,
    cloneAlerts,
    teams,
    candidates,
    candidateAuthUserIds,
    judges,
    submissions,
    evaluations,
    joinRequests,
    suggestions,
    chatMessages,
  };
}

function readDbFromDisk(): ServerDatabase {
  if (!fs.existsSync(DB_FILE)) {
    const initial = createSeedDatabase();
    writeDbToDisk(initial);
    return initial;
  }

  let parsed: Partial<ServerDatabase>;
  try {
    parsed = JSON.parse(fs.readFileSync(DB_FILE, "utf8")) as Partial<ServerDatabase>;
  } catch (error) {
    throw new Error(
      `Unable to read local Hustly database at ${DB_FILE}: ${
        error instanceof Error ? error.message : "unknown error"
      }`
    );
  }
  if (
    !parsed ||
    parsed.version !== DB_VERSION ||
    !Array.isArray(parsed.teams) ||
    !Array.isArray(parsed.submissions) ||
    !Array.isArray(parsed.cloneAlerts) ||
    !Array.isArray(parsed.ipRecords) ||
    !Array.isArray(parsed.judges) ||
    !Array.isArray(parsed.candidates)
  ) {
    throw new Error(
      `Local Hustly database at ${DB_FILE} has an invalid or unsupported format.`
    );
  }
  return migrateParsedDb(parsed);
}

function writeDbToDisk(db: ServerDatabase): void {
  try {
    fs.mkdirSync(DB_DIR, { recursive: true });
    const tmp = `${DB_FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(db, null, 2), "utf8");
    fs.renameSync(tmp, DB_FILE);
  } catch (error) {
    throw new Error(
      `Unable to persist local Hustly database at ${DB_FILE}: ${
        error instanceof Error ? error.message : "unknown error"
      }`
    );
  }
}

function isFirestorePersistenceConfigured(): boolean {
  const projectId =
    process.env.FIREBASE_PROJECT_ID ??
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const hasCredentials = Boolean(
    process.env.FIREBASE_SERVICE_ACCOUNT_JSON ||
      process.env.GOOGLE_APPLICATION_CREDENTIALS ||
      process.env.FIREBASE_USE_APPLICATION_DEFAULT_CREDENTIALS === "true"
  );
  if (Boolean(projectId) !== hasCredentials) {
    throw new Error(
      "Configure FIREBASE_PROJECT_ID together with FIREBASE_SERVICE_ACCOUNT_JSON, GOOGLE_APPLICATION_CREDENTIALS, or FIREBASE_USE_APPLICATION_DEFAULT_CREDENTIALS=true."
    );
  }
  if (process.env.NODE_ENV === "production" && (!projectId || !hasCredentials)) {
    throw new Error("Firestore persistence must be configured in production.");
  }
  return Boolean(projectId && hasCredentials);
}

type BatchOperation =
  | { type: "set"; collection: string; docId: string; data: DocumentData }
  | { type: "delete"; collection: string; docId: string };

async function commitBatchedOperations(
  firestore: Firestore,
  operations: BatchOperation[]
): Promise<void> {
  if (operations.length === 0) return;

  for (let i = 0; i < operations.length; i += BATCH_CHUNK_SIZE) {
    const chunk = operations.slice(i, i + BATCH_CHUNK_SIZE);
    const batch: WriteBatch = firestore.batch();
    for (const op of chunk) {
      const ref = firestore.collection(op.collection).doc(op.docId);
      if (op.type === "set") {
        batch.set(ref, op.data);
      } else {
        batch.delete(ref);
      }
    }
    await batch.commit();
  }
}

function extractPublicCandidate(raw: DocumentData): {
  candidate: Candidate;
  authUserId?: string;
} {
  const copy = { ...raw };
  const authUserId =
    typeof copy._authUserId === "string" && copy._authUserId
      ? copy._authUserId
      : undefined;
  delete copy._authUserId;
  return {
    candidate: copy as Candidate,
    authUserId,
  };
}

function sortIsoDesc<T>(items: T[], getTime: (item: T) => string): T[] {
  return [...items].sort((a, b) => getTime(b).localeCompare(getTime(a)));
}

function sortIsoAsc<T>(items: T[], getTime: (item: T) => string): T[] {
  return [...items].sort((a, b) => getTime(a).localeCompare(getTime(b)));
}

async function writeFullDbToFirestoreCollections(
  firestore: Firestore,
  db: ServerDatabase,
  wipeExtraExisting = false
): Promise<void> {
  const snapshot = buildFullStateCollectionSnapshots(db);
  const ops: BatchOperation[] = [];

  if (wipeExtraExisting) {
    const existingSnapshots = await Promise.all(
      DOMAIN_STATE_COLLECTION_NAMES.map((col) => firestore.collection(col).get())
    );
    for (let i = 0; i < DOMAIN_STATE_COLLECTION_NAMES.length; i += 1) {
      const colName = DOMAIN_STATE_COLLECTION_NAMES[i];
      const colDocs = existingSnapshots[i].docs;
      const keepIds = new Set(
        (snapshot.collections.find((c) => c.collection === colName)?.docs ?? []).map(
          (d) => d.docId
        )
      );
      for (const doc of colDocs) {
        if (!keepIds.has(doc.id)) {
          ops.push({ type: "delete", collection: colName, docId: doc.id });
        }
      }
    }
  }

  for (const col of snapshot.collections) {
    for (const entry of col.docs) {
      ops.push({
        type: "set",
        collection: col.collection,
        docId: entry.docId,
        data: entry.data,
      });
    }
  }

  ops.push({
    type: "set",
    collection: FIRESTORE_COLLECTIONS.meta,
    docId: FIRESTORE_META_DOC_ID,
    data: snapshot.metaDoc,
  });

  await commitBatchedOperations(firestore, ops);
}

async function initializeDevFirestoreV2(firestore: Firestore): Promise<void> {
  const initial = createSeedDatabase();
  const snapshot = buildFullStateCollectionSnapshots(initial);

  // Write domain docs first, then atomically claim counters doc if absent.
  const domainOps: BatchOperation[] = [];
  for (const col of snapshot.collections) {
    for (const entry of col.docs) {
      domainOps.push({
        type: "set",
        collection: col.collection,
        docId: entry.docId,
        data: entry.data,
      });
    }
  }
  await commitBatchedOperations(firestore, domainOps);

  const metaRef = firestore
    .collection(FIRESTORE_COLLECTIONS.meta)
    .doc(FIRESTORE_META_DOC_ID);
  try {
    await metaRef.create(snapshot.metaDoc);
  } catch (error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 6
    ) {
      return;
    }
    throw new Error(
      `Unable to initialize Firestore v2 counters: ${
        error instanceof Error ? error.message : "unknown error"
      }`
    );
  }
}

async function readDbFromFirestore(): Promise<ServerDatabase> {
  const firestore = getFirebaseAdminFirestore();
  const metaRef = firestore
    .collection(FIRESTORE_COLLECTIONS.meta)
    .doc(FIRESTORE_META_DOC_ID);
  const metaSnap = await metaRef.get();

  if (metaSnap.exists) {
    const meta = metaSnap.data() ?? {};
    const [
      teamsSnap,
      candidatesSnap,
      judgesSnap,
      submissionsSnap,
      evaluationsSnap,
      joinRequestsSnap,
      suggestionsSnap,
      chatMessagesSnap,
      ipRecordsSnap,
      cloneAlertsSnap,
    ] = await Promise.all([
      firestore.collection(FIRESTORE_COLLECTIONS.teams).get(),
      firestore.collection(FIRESTORE_COLLECTIONS.candidates).get(),
      firestore.collection(FIRESTORE_COLLECTIONS.judges).get(),
      firestore.collection(FIRESTORE_COLLECTIONS.submissions).get(),
      firestore.collection(FIRESTORE_COLLECTIONS.evaluations).get(),
      firestore.collection(FIRESTORE_COLLECTIONS.joinRequests).get(),
      firestore.collection(FIRESTORE_COLLECTIONS.suggestions).get(),
      firestore.collection(FIRESTORE_COLLECTIONS.chatMessages).get(),
      firestore.collection(FIRESTORE_COLLECTIONS.ipRecords).get(),
      firestore.collection(FIRESTORE_COLLECTIONS.cloneAlerts).get(),
    ]);

    const candidateAuthUserIds: Record<string, string> = {};
    const candidates: Candidate[] = [];
    for (const doc of candidatesSnap.docs) {
      const { candidate, authUserId } = extractPublicCandidate(doc.data());
      candidates.push(candidate);
      if (authUserId) {
        candidateAuthUserIds[candidate.id] = authUserId;
      }
    }

    const reconstructed: Partial<ServerDatabase> = {
      version: typeof meta.version === "number" ? meta.version : DB_VERSION,
      nextAlertSeq: typeof meta.nextAlertSeq === "number" ? meta.nextAlertSeq : undefined,
      nextSessionSeq:
        typeof meta.nextSessionSeq === "number" ? meta.nextSessionSeq : undefined,
      nextSubmissionSeq:
        typeof meta.nextSubmissionSeq === "number" ? meta.nextSubmissionSeq : undefined,
      nextJoinRequestSeq:
        typeof meta.nextJoinRequestSeq === "number"
          ? meta.nextJoinRequestSeq
          : undefined,
      nextSuggestionSeq:
        typeof meta.nextSuggestionSeq === "number" ? meta.nextSuggestionSeq : undefined,
      nextCandidateSeq:
        typeof meta.nextCandidateSeq === "number" ? meta.nextCandidateSeq : undefined,
      nextChatSeq: typeof meta.nextChatSeq === "number" ? meta.nextChatSeq : undefined,
      teams: teamsSnap.docs.map((d) => d.data() as Team),
      candidates,
      candidateAuthUserIds,
      judges: judgesSnap.docs.map((d) => d.data() as Judge),
      submissions: sortIsoDesc(
        submissionsSnap.docs.map((d) => d.data() as TrackSubmission),
        (s) => s.submittedAt
      ),
      evaluations: evaluationsSnap.docs.map((d) => d.data() as JudgeEvaluation),
      joinRequests: sortIsoDesc(
        joinRequestsSnap.docs.map((d) => d.data() as JoinRequest),
        (r) => r.createdAt
      ),
      suggestions: sortIsoDesc(
        suggestionsSnap.docs.map((d) => d.data() as CompetitionSuggestion),
        (s) => s.submittedAt
      ),
      chatMessages: sortIsoAsc(
        chatMessagesSnap.docs.map((d) => d.data() as CompetitionChatMessage),
        (m) => m.createdAt
      ),
      ipRecords: sortIsoDesc(
        ipRecordsSnap.docs.map((d) => d.data() as IpSessionRecord),
        (r) => r.registeredAt
      ),
      cloneAlerts: sortIsoDesc(
        cloneAlertsSnap.docs.map((d) => d.data() as CloneAlert),
        (a) => a.createdAt
      ),
    };

    // Pass includeSeedData=false because v2 collections explicitly represent persisted state.
    return migrateParsedDb(reconstructed, false);
  }

  // Fallback / migration check against legacy single-document storage
  const legacyRef = firestore
    .collection(LEGACY_STATE_COLLECTION)
    .doc(LEGACY_STATE_DOC);
  const legacySnap = await legacyRef.get();

  if (legacySnap.exists) {
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        "Legacy single-document Firestore state detected. Run 'npm run db:migrate-collections' to split into collections before serving production traffic."
      );
    }
    const data = legacySnap.data();
    if (!data || !data.state || typeof data.state !== "object") {
      throw new Error("Firestore Hustly legacy application state has an invalid format.");
    }
    console.warn(
      "[server-db] Reading legacy hustly_app_state/current in non-production mode. Run 'npm run db:migrate-collections' to upgrade to v2 collections."
    );
    return migrateParsedDb(data.state as Partial<ServerDatabase>, true);
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "Firestore multi-collection state is empty. Run 'npm run db:init-empty' before enabling production traffic."
    );
  }

  await initializeDevFirestoreV2(firestore);
  return readDbFromFirestore();
}

// Local-file & in-process write mutex prevents concurrent race conditions & ID collisions
let cachedDb: ServerDatabase | null = null;
let lockTail: Promise<void> = Promise.resolve();

async function withSerializedWriteLock<T>(fn: () => Promise<T>): Promise<T> {
  let release!: () => void;
  const nextLock = new Promise<void>((resolve) => {
    release = resolve;
  });
  const prevLock = lockTail;
  lockTail = prevLock.then(() => nextLock);
  await prevLock;
  try {
    return await fn();
  } finally {
    release();
  }
}

const DISTRIBUTED_WRITE_LOCK = "hustly_meta/write_lock";
const WRITE_LEASE_MS = 30_000;

async function withFirestoreWriteLease<T>(
  firestore: ReturnType<typeof getFirebaseAdminFirestore>,
  fn: () => Promise<T>
): Promise<T> {
  const owner = `${process.pid}-${crypto.randomUUID()}`;
  const lockRef = firestore.doc(DISTRIBUTED_WRITE_LOCK);
  const deadline = Date.now() + 20_000;

  while (Date.now() < deadline) {
    const acquired = await firestore.runTransaction(async (transaction) => {
      const snapshot = await transaction.get(lockRef);
      const current = snapshot.data();
      const leaseUntil =
        typeof current?.leaseUntil === "number" ? current.leaseUntil : 0;
      if (snapshot.exists && leaseUntil > Date.now()) return false;
      transaction.set(lockRef, {
        owner,
        leaseUntil: Date.now() + WRITE_LEASE_MS,
        updatedAt: new Date().toISOString(),
      });
      return true;
    });
    if (acquired) break;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  if (Date.now() >= deadline) {
    throw new Error("HUSTLY_WRITE_LOCK_TIMEOUT");
  }

  try {
    return await fn();
  } finally {
    await firestore.runTransaction(async (transaction) => {
      const snapshot = await transaction.get(lockRef);
      if (snapshot.get("owner") === owner) transaction.delete(lockRef);
    });
  }
}

export async function withDbRead<T>(
  reader: (db: ServerDatabase) => T | Promise<T>
): Promise<T> {
  if (isFirestorePersistenceConfigured()) {
    const db = await readDbFromFirestore();
    return reader(db);
  }
  if (!cachedDb) {
    cachedDb = readDbFromDisk();
  }
  return reader(cachedDb);
}

export async function withDbWrite<T>(
  mutator: (db: ServerDatabase) => T | Promise<T>
): Promise<T> {
  return withSerializedWriteLock(async () => {
    if (isFirestorePersistenceConfigured()) {
      const firestore = getFirebaseAdminFirestore();
      return withFirestoreWriteLease(firestore, async () => {
        const workingCopy = await readDbFromFirestore();
        const before = structuredClone(workingCopy);
        const result = await mutator(workingCopy);
        const diff = computeStateCollectionDiff(before, workingCopy);

        const ops: BatchOperation[] = [];
        for (const change of diff.collectionChanges) {
          for (const upsert of change.upserts) {
            ops.push({
              type: "set",
              collection: change.collection,
              docId: upsert.docId,
              data: upsert.data,
            });
          }
          for (const delId of change.deletes) {
            ops.push({
              type: "delete",
              collection: change.collection,
              docId: delId,
            });
          }
        }
        if (diff.metaChanged) {
          ops.push({
            type: "set",
            collection: FIRESTORE_COLLECTIONS.meta,
            docId: FIRESTORE_META_DOC_ID,
            data: diff.metaDoc,
          });
        }

        await commitBatchedOperations(firestore, ops);
        return result;
      });
    }

    if (!cachedDb) {
      cachedDb = readDbFromDisk();
    }
    const workingCopy = structuredClone(cachedDb);
    const result = await mutator(workingCopy);
    writeDbToDisk(workingCopy);
    cachedDb = workingCopy;
    return result;
  });
}

export async function resetServerDb(): Promise<ServerDatabase> {
  return withSerializedWriteLock(async () => {
    const fresh = createSeedDatabase();
    if (isFirestorePersistenceConfigured()) {
      const firestore = getFirebaseAdminFirestore();
      await writeFullDbToFirestoreCollections(firestore, fresh, true);
      return structuredClone(fresh);
    }

    writeDbToDisk(fresh);
    cachedDb = fresh;
    return structuredClone(fresh);
  });
}

// ---------------------------------------------------------------------------
// Dedicated Low-Contention Single-Doc / Scoped Collection Helpers
// ---------------------------------------------------------------------------

async function allocateCounterSequenceInFirestore(
  firestore: Firestore,
  counterField:
    | "nextChatSeq"
    | "nextSuggestionSeq"
    | "nextCandidateSeq",
  defaultStart: number
): Promise<number> {
  const metaRef = firestore
    .collection(FIRESTORE_COLLECTIONS.meta)
    .doc(FIRESTORE_META_DOC_ID);

  return firestore.runTransaction(async (transaction) => {
    const snap = await transaction.get(metaRef);
    if (!snap.exists) {
      throw new Error(
        "Firestore multi-collection counters missing. Run 'npm run db:init-empty' or 'npm run db:migrate-collections'."
      );
    }
    const data = snap.data() ?? {};
    const currentVal =
      typeof data[counterField] === "number" && Number.isFinite(data[counterField])
        ? data[counterField]
        : defaultStart;
    transaction.update(metaRef, {
      schemaVersion: FIRESTORE_SCHEMA_VERSION,
      [counterField]: currentVal + 1,
      updatedAt: new Date().toISOString(),
    });
    return currentVal;
  });
}

async function ensureFirestoreV2ReadyForHotPath(): Promise<Firestore> {
  const firestore = getFirebaseAdminFirestore();
  const metaSnap = await firestore
    .collection(FIRESTORE_COLLECTIONS.meta)
    .doc(FIRESTORE_META_DOC_ID)
    .get();
  if (!metaSnap.exists) {
    const legacySnap = await firestore
      .collection(LEGACY_STATE_COLLECTION)
      .doc(LEGACY_STATE_DOC)
      .get();
    if (legacySnap.exists) {
      throw new Error(
        "Legacy single-document Firestore state detected. Run 'npm run db:migrate-collections' before accepting v2 writes."
      );
    }
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        "Firestore multi-collection state is not ready. Run 'npm run db:init-empty' or 'npm run db:migrate-collections'."
      );
    }
    await initializeDevFirestoreV2(firestore);
  }
  return firestore;
}

export async function getCompetitionChatBundle(
  competitionId: string,
  intentFilter: ChatIntent | null,
  isEnded: boolean
): Promise<{
  competitionId: string;
  messages: CompetitionChatMessage[];
  recruitingTeams: Team[];
  totalMessages: number;
}> {
  if (isFirestorePersistenceConfigured()) {
    const firestore = await ensureFirestoreV2ReadyForHotPath();
    const [chatSnap, teamsSnap] = await Promise.all([
      firestore
        .collection(FIRESTORE_COLLECTIONS.chatMessages)
        .where("competitionId", "==", competitionId)
        .get(),
      isEnded
        ? Promise.resolve(null)
        : firestore
            .collection(FIRESTORE_COLLECTIONS.teams)
            .where("competitionId", "==", competitionId)
            .get(),
    ]);

    const compMessages = sortIsoAsc(
      chatSnap.docs.map((d) => d.data() as CompetitionChatMessage),
      (m) => m.createdAt
    );
    const messages = intentFilter
      ? compMessages.filter((m) => m.intent === intentFilter)
      : compMessages;
    const recruitingTeams = teamsSnap
      ? teamsSnap.docs
          .map((d) => d.data() as Team)
          .filter((t) => t.members.length < t.maxSize)
      : [];

    return {
      competitionId,
      messages,
      recruitingTeams,
      totalMessages: compMessages.length,
    };
  }

  return withDbRead((db) => {
    const compMessages = sortIsoAsc(
      db.chatMessages.filter((m) => m.competitionId === competitionId),
      (m) => m.createdAt
    );
    const messages = intentFilter
      ? compMessages.filter((m) => m.intent === intentFilter)
      : compMessages;
    const recruitingTeams = isEnded
      ? []
      : db.teams.filter(
          (t) => t.competitionId === competitionId && t.members.length < t.maxSize
        );
    return {
      competitionId,
      messages,
      recruitingTeams,
      totalMessages: compMessages.length,
    };
  });
}

export async function appendCompetitionChatMessage(params: {
  competitionId: string;
  senderName: string;
  senderInitials: string;
  university: string;
  rolePillar: RolePillar;
  intent: ChatIntent;
  candidateTeamId: string;
  lookingForPillars: RolePillar[];
  content: string;
}): Promise<{
  message: CompetitionChatMessage;
  messages: CompetitionChatMessage[];
}> {
  if (isFirestorePersistenceConfigured()) {
    const firestore = await ensureFirestoreV2ReadyForHotPath();
    let verifiedTeamId: string | undefined;
    let verifiedTeamName: string | undefined;

    if (params.intent === "recruiting" && params.candidateTeamId) {
      const teamSnap = await firestore
        .collection(FIRESTORE_COLLECTIONS.teams)
        .doc(encodeFirestoreDocId(params.candidateTeamId))
        .get();
      if (teamSnap.exists) {
        const team = teamSnap.data() as Team;
        if (team.competitionId === params.competitionId) {
          verifiedTeamId = team.id;
          verifiedTeamName = team.name;
        }
      }
    }

    const seq = await allocateCounterSequenceInFirestore(
      firestore,
      "nextChatSeq",
      SEED_CHAT_MESSAGES.length + 1
    );
    const created: CompetitionChatMessage = {
      id: `MSG-${String(seq).padStart(2, "0")}`,
      competitionId: params.competitionId,
      senderName: params.senderName,
      senderInitials: params.senderInitials,
      university: params.university,
      rolePillar: params.rolePillar,
      intent: params.intent,
      ...(verifiedTeamId
        ? { teamId: verifiedTeamId, teamName: verifiedTeamName }
        : {}),
      ...(params.intent === "recruiting" && params.lookingForPillars.length > 0
        ? { lookingForPillars: params.lookingForPillars }
        : {}),
      content: params.content,
      createdAt: new Date().toISOString(),
    };

    await firestore
      .collection(FIRESTORE_COLLECTIONS.chatMessages)
      .doc(encodeFirestoreDocId(created.id))
      .create(stripUndefinedDeep(created));

    const allSnap = await firestore
      .collection(FIRESTORE_COLLECTIONS.chatMessages)
      .where("competitionId", "==", params.competitionId)
      .get();
    const messages = sortIsoAsc(
      allSnap.docs.map((d) => d.data() as CompetitionChatMessage),
      (m) => m.createdAt
    );

    return { message: created, messages };
  }

  return withDbWrite((db) => {
    let verifiedTeamId: string | undefined;
    let verifiedTeamName: string | undefined;
    if (params.intent === "recruiting" && params.candidateTeamId) {
      const matchedTeam = db.teams.find(
        (t) => t.id === params.candidateTeamId && t.competitionId === params.competitionId
      );
      if (matchedTeam) {
        verifiedTeamId = matchedTeam.id;
        verifiedTeamName = matchedTeam.name;
      }
    }

    const created: CompetitionChatMessage = {
      id: `MSG-${String(db.nextChatSeq++).padStart(2, "0")}`,
      competitionId: params.competitionId,
      senderName: params.senderName,
      senderInitials: params.senderInitials,
      university: params.university,
      rolePillar: params.rolePillar,
      intent: params.intent,
      ...(verifiedTeamId
        ? { teamId: verifiedTeamId, teamName: verifiedTeamName }
        : {}),
      ...(params.intent === "recruiting" && params.lookingForPillars.length > 0
        ? { lookingForPillars: params.lookingForPillars }
        : {}),
      content: params.content,
      createdAt: new Date().toISOString(),
    };
    db.chatMessages.push(created);

    const messages = sortIsoAsc(
      db.chatMessages.filter((m) => m.competitionId === params.competitionId),
      (m) => m.createdAt
    );
    return { message: created, messages };
  });
}

export async function getJudgeAssignedSubmissionsBundle(judgeId: string): Promise<
  Array<{
    id: string;
    competitionId: string;
    teamName: string;
    university: string;
    trackId: TrackId;
    projectTitle: string;
    tagline: string;
    pitchDeckUrl: string;
    demoUrl: string;
    submittedAt: string;
    evaluation: JudgeEvaluation | null;
  }>
> {
  if (isFirestorePersistenceConfigured()) {
    const firestore = await ensureFirestoreV2ReadyForHotPath();
    const [subsSnap, evalsSnap] = await Promise.all([
      firestore
        .collection(FIRESTORE_COLLECTIONS.submissions)
        .where("assignedJudgeIds", "array-contains", judgeId)
        .get(),
      firestore
        .collection(FIRESTORE_COLLECTIONS.evaluations)
        .where("judgeId", "==", judgeId)
        .get(),
    ]);

    const evalBySubId = new Map<string, JudgeEvaluation>();
    for (const doc of evalsSnap.docs) {
      const ev = doc.data() as JudgeEvaluation;
      evalBySubId.set(ev.submissionId, ev);
    }

    const submissions = sortIsoDesc(
      subsSnap.docs.map((d) => d.data() as TrackSubmission),
      (s) => s.submittedAt
    );

    return submissions.map((submission) => ({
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
      evaluation: evalBySubId.get(submission.id) ?? null,
    }));
  }

  return withDbRead((db) =>
    db.submissions
      .filter((submission) =>
        isSubmissionAssignedToJudge(submission.assignedJudgeIds, judgeId)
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
              evaluation.judgeId === judgeId
          ) ?? null,
      }))
  );
}

export async function upsertJudgeEvaluationRecord(params: {
  submissionId: string;
  judgeId: string;
  scores: number[];
  classification: JudgeClassification;
  comment: string;
  criteriaCountForTrack: (trackId: TrackId) => number | undefined;
}): Promise<
  | { status: 200; evaluation: JudgeEvaluation }
  | { status: 400 | 403 | 404 }
> {
  if (isFirestorePersistenceConfigured()) {
    const firestore = await ensureFirestoreV2ReadyForHotPath();
    const subSnap = await firestore
      .collection(FIRESTORE_COLLECTIONS.submissions)
      .doc(encodeFirestoreDocId(params.submissionId))
      .get();

    if (!subSnap.exists) return { status: 404 };
    const submission = subSnap.data() as TrackSubmission;
    if (!isSubmissionAssignedToJudge(submission.assignedJudgeIds, params.judgeId)) {
      return { status: 403 };
    }

    const criteriaCount = params.criteriaCountForTrack(submission.trackId);
    if (!criteriaCount || !isJudgeScoreList(params.scores, criteriaCount)) {
      return { status: 400 };
    }

    const evaluation: JudgeEvaluation = {
      id: `${submission.id}:${params.judgeId}`,
      submissionId: submission.id,
      judgeId: params.judgeId,
      scores: params.scores,
      classification: params.classification,
      comment: params.comment,
      updatedAt: new Date().toISOString(),
    };

    await firestore
      .collection(FIRESTORE_COLLECTIONS.evaluations)
      .doc(encodeFirestoreDocId(evaluation.id))
      .set(stripUndefinedDeep(evaluation));

    return { status: 200, evaluation };
  }

  return withDbWrite((db) => {
    const submission = db.submissions.find(
      (candidate) => candidate.id === params.submissionId
    );
    if (!submission) return { status: 404 as const };
    if (!isSubmissionAssignedToJudge(submission.assignedJudgeIds, params.judgeId)) {
      return { status: 403 as const };
    }

    const criteriaCount = params.criteriaCountForTrack(submission.trackId);
    if (!criteriaCount || !isJudgeScoreList(params.scores, criteriaCount)) {
      return { status: 400 as const };
    }

    const evaluation: JudgeEvaluation = {
      id: `${submission.id}:${params.judgeId}`,
      submissionId: submission.id,
      judgeId: params.judgeId,
      scores: params.scores,
      classification: params.classification,
      comment: params.comment,
      updatedAt: new Date().toISOString(),
    };
    const existingIndex = db.evaluations.findIndex(
      (candidate) =>
        candidate.submissionId === submission.id &&
        candidate.judgeId === params.judgeId
    );
    if (existingIndex === -1) db.evaluations.push(evaluation);
    else db.evaluations[existingIndex] = evaluation;
    return { status: 200 as const, evaluation };
  });
}

export async function createCompetitionSuggestionRecord(
  input: string
): Promise<CompetitionSuggestion> {
  if (isFirestorePersistenceConfigured()) {
    const firestore = await ensureFirestoreV2ReadyForHotPath();
    const seq = await allocateCounterSequenceInFirestore(
      firestore,
      "nextSuggestionSeq",
      1
    );
    const created: CompetitionSuggestion = {
      id: `SUG-${seq}`,
      input,
      submittedAt: new Date().toISOString(),
      status: "pending",
    };
    await firestore
      .collection(FIRESTORE_COLLECTIONS.suggestions)
      .doc(encodeFirestoreDocId(created.id))
      .create(stripUndefinedDeep(created));
    return created;
  }

  return withDbWrite((db) => {
    const created: CompetitionSuggestion = {
      id: `SUG-${db.nextSuggestionSeq++}`,
      input,
      submittedAt: new Date().toISOString(),
      status: "pending",
    };
    db.suggestions.unshift(created);
    return created;
  });
}

export async function upsertCandidateRecord(params: {
  authUserId?: string;
  name: string;
  initials: string;
  universityId: string;
  university: string;
  rolePillar: RolePillar;
  roleTitle: string;
  skills: string[];
  tribe: TribeId;
  bioVi: string;
  pastCompetitions: number;
  slug: string;
}): Promise<{
  candidate: Candidate;
  candidates: Candidate[];
}> {
  if (isFirestorePersistenceConfigured()) {
    const firestore = await ensureFirestoreV2ReadyForHotPath();
    const colRef = firestore.collection(FIRESTORE_COLLECTIONS.candidates);
    const snap = await colRef.get();
    const normalizedName = params.name.toLowerCase();

    const parsedList = snap.docs.map((doc) => ({
      docId: doc.id,
      ...extractPublicCandidate(doc.data()),
    }));

    const matched = parsedList.find((entry) =>
      params.authUserId
        ? entry.authUserId === params.authUserId
        : entry.candidate.name.trim().toLowerCase() === normalizedName ||
          (params.slug.length > 0 && entry.candidate.id === `cand-${params.slug}`)
    );

    if (matched) {
      const updatedCandidate: Candidate = {
        ...matched.candidate,
        name: params.name,
        initials: params.initials,
        universityId: params.universityId,
        university: params.university,
        rolePillar: params.rolePillar,
        roleTitle: params.roleTitle,
        skills: params.skills,
        tribe: params.tribe,
        bioVi: params.bioVi,
        pastCompetitions: params.pastCompetitions,
      };
      const effectiveAuthUid = params.authUserId ?? matched.authUserId;
      await colRef.doc(matched.docId).set(
        stripUndefinedDeep({
          ...updatedCandidate,
          ...(effectiveAuthUid ? { _authUserId: effectiveAuthUid } : {}),
        })
      );
      const candidates = parsedList.map((entry) =>
        entry.candidate.id === updatedCandidate.id
          ? updatedCandidate
          : entry.candidate
      );
      return { candidate: updatedCandidate, candidates };
    }

    const seq = await allocateCounterSequenceInFirestore(
      firestore,
      "nextCandidateSeq",
      101
    );
    const created: Candidate = {
      id: `cand-${seq}`,
      name: params.name,
      initials: params.initials,
      universityId: params.universityId,
      university: params.university,
      rolePillar: params.rolePillar,
      roleTitle: params.roleTitle,
      skills: params.skills,
      tribe: params.tribe,
      bioVi: params.bioVi,
      pastCompetitions: params.pastCompetitions,
    };
    await colRef.doc(encodeFirestoreDocId(created.id)).create(
      stripUndefinedDeep({
        ...created,
        ...(params.authUserId ? { _authUserId: params.authUserId } : {}),
      })
    );
    const candidates = [created, ...parsedList.map((e) => e.candidate)];
    return { candidate: created, candidates };
  }

  return withDbWrite((db) => {
    const normalizedName = params.name.toLowerCase();
    const existing = db.candidates.find((candidate) =>
      params.authUserId
        ? db.candidateAuthUserIds[candidate.id] === params.authUserId
        : candidate.name.trim().toLowerCase() === normalizedName ||
          (params.slug.length > 0 && candidate.id === `cand-${params.slug}`)
    );

    if (existing) {
      existing.name = params.name;
      existing.initials = params.initials;
      existing.universityId = params.universityId;
      existing.university = params.university;
      existing.rolePillar = params.rolePillar;
      existing.roleTitle = params.roleTitle;
      existing.skills = params.skills;
      existing.tribe = params.tribe;
      existing.bioVi = params.bioVi;
      existing.pastCompetitions = params.pastCompetitions;
      if (params.authUserId) {
        db.candidateAuthUserIds[existing.id] = params.authUserId;
      }
      return { candidate: existing, candidates: db.candidates };
    }

    const created: Candidate = {
      id: `cand-${db.nextCandidateSeq++}`,
      name: params.name,
      initials: params.initials,
      universityId: params.universityId,
      university: params.university,
      rolePillar: params.rolePillar,
      roleTitle: params.roleTitle,
      skills: params.skills,
      tribe: params.tribe,
      bioVi: params.bioVi,
      pastCompetitions: params.pastCompetitions,
    };
    db.candidates.unshift(created);
    if (params.authUserId) {
      db.candidateAuthUserIds[created.id] = params.authUserId;
    }
    return { candidate: created, candidates: db.candidates };
  });
}
