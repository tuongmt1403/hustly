import fs from "node:fs";
import path from "node:path";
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
import {
  Candidate,
  CloneAlert,
  CompetitionChatMessage,
  CompetitionSuggestion,
  IpSessionRecord,
  JudgeEvaluation,
  JoinRequest,
  Judge,
  Team,
  TrackSubmission,
} from "./types";
import type { DocumentData } from "firebase-admin/firestore";
import { getFirebaseAdminFirestore } from "@/lib/firebase/admin";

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

const DB_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DB_DIR, "hustly-db.json");
const DB_VERSION = 1;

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

function createSeedDatabase(): ServerDatabase {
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

function toJsonState(db: ServerDatabase): DocumentData {
  return JSON.parse(JSON.stringify(db));
}

function migrateParsedDb(
  parsed: Partial<ServerDatabase>,
  includeSeedData = true
): ServerDatabase {
  const ipRecords = Array.isArray(parsed.ipRecords) ? parsed.ipRecords : [];
  const cloneAlerts = Array.isArray(parsed.cloneAlerts)
    ? parsed.cloneAlerts
    : [];
  const rawTeams = Array.isArray(parsed.teams) ? parsed.teams : [];
  const hadChatField = Array.isArray(parsed.chatMessages);

  // If loading a legacy DB file predating Round 5 chat, merge any newly seeded
  // multi-competition recruiting teams without overwriting existing user teams.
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
      : structuredClone(SEED_CHAT_MESSAGES);

  // Ensure archival recap messages for newly added competitions are present in migrated DBs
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

async function readDbFromFirestore(): Promise<{
  db: ServerDatabase;
  revision: number;
}> {
  const stateRef = getFirebaseAdminFirestore()
    .collection("hustly_app_state")
    .doc("current");
  const snapshot = await stateRef.get();
  if (snapshot.exists) {
    const data = snapshot.data();
    if (!data || !data.state || typeof data.state !== "object") {
      throw new Error("Firestore Hustly application state has an invalid format.");
    }
    return {
      db: migrateParsedDb(
        data.state as Partial<ServerDatabase>,
        process.env.NODE_ENV !== "production"
      ),
      revision: typeof data.revision === "number" ? data.revision : 0,
    };
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "Firestore application state is empty. Initialize or import the reviewed database snapshot before enabling production traffic."
    );
  }

  const initial = createSeedDatabase();
  await stateRef.create({
    revision: 1,
    state: toJsonState(initial),
    updated_at: new Date().toISOString(),
  }).catch((error: unknown) => {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 6
    ) {
      return;
    }
    throw new Error(
      `Unable to initialize Firestore Hustly state: ${
        error instanceof Error ? error.message : "unknown error"
      }`
    );
  });
  return readDbFromFirestore();
}

// Local-file writes are serialized; production writes use database compare-and-swap.
let cachedDb: ServerDatabase | null = null;
let lockTail: Promise<void> = Promise.resolve();

export async function withDbRead<T>(
  reader: (db: ServerDatabase) => T | Promise<T>
): Promise<T> {
  if (isFirestorePersistenceConfigured()) {
    const { db } = await readDbFromFirestore();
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
  if (isFirestorePersistenceConfigured()) {
    const firestore = getFirebaseAdminFirestore();
    const stateRef = firestore.collection("hustly_app_state").doc("current");
    return firestore.runTransaction(async (transaction) => {
      const snapshot = await transaction.get(stateRef);
      if (!snapshot.exists) {
        throw new Error(
          "Firestore application state is empty. Initialize it before accepting writes."
        );
      }
      const stored = snapshot.data();
      if (!stored?.state || typeof stored.state !== "object") {
        throw new Error("Firestore Hustly application state has an invalid format.");
      }
      const workingCopy = migrateParsedDb(
        stored.state as Partial<ServerDatabase>,
        process.env.NODE_ENV !== "production"
      );
      const result = await mutator(workingCopy);
      const state = toJsonState(workingCopy);
      if (Buffer.byteLength(JSON.stringify(state), "utf8") > 950_000) {
        throw new Error(
          "Hustly application state is approaching Firestore's 1 MiB document limit. Split domain data into collections before accepting more writes."
        );
      }
      transaction.set(stateRef, {
        revision: (typeof stored.revision === "number" ? stored.revision : 0) + 1,
        state,
        updated_at: new Date().toISOString(),
      });
      return result;
    });
  }

  let release!: () => void;
  const nextLock = new Promise<void>((resolve) => {
    release = resolve;
  });
  const prevLock = lockTail;
  lockTail = prevLock.then(() => nextLock);

  await prevLock;
  try {
    if (!cachedDb) {
      cachedDb = readDbFromDisk();
    }
    const workingCopy = structuredClone(cachedDb);
    const result = await mutator(workingCopy);
    writeDbToDisk(workingCopy);
    cachedDb = workingCopy;
    return result;
  } finally {
    release();
  }
}

export async function resetServerDb(): Promise<ServerDatabase> {
  return withDbWrite((db) => {
    const fresh = createSeedDatabase();
    Object.assign(db, fresh);
    if (!isFirestorePersistenceConfigured()) cachedDb = db;
    return structuredClone(fresh);
  });
}
