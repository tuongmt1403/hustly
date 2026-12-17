import fs from "node:fs";
import path from "node:path";
import {
  SEED_CANDIDATES,
  SEED_CLONE_ALERTS,
  SEED_IP_RECORDS,
  SEED_JUDGES,
  SEED_SUBMISSIONS,
  SEED_TEAMS,
} from "./server-seed";
import {
  Candidate,
  CloneAlert,
  IpSessionRecord,
  Judge,
  Team,
  TrackSubmission,
} from "./types";

export interface ServerDatabase {
  version: number;
  nextAlertSeq: number;
  nextSessionSeq: number;
  nextSubmissionSeq: number;
  ipRecords: IpSessionRecord[];
  cloneAlerts: CloneAlert[];
  teams: Team[];
  candidates: Candidate[];
  judges: Judge[];
  submissions: TrackSubmission[];
}

const DB_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DB_DIR, "hustly-db.json");
const DB_VERSION = 1;

function createSeedDatabase(): ServerDatabase {
  return {
    version: DB_VERSION,
    nextAlertSeq: 1043,
    nextSessionSeq: 5,
    nextSubmissionSeq: 207,
    ipRecords: structuredClone(SEED_IP_RECORDS),
    cloneAlerts: structuredClone(SEED_CLONE_ALERTS),
    teams: structuredClone(SEED_TEAMS),
    candidates: structuredClone(SEED_CANDIDATES),
    judges: structuredClone(SEED_JUDGES),
    submissions: structuredClone(SEED_SUBMISSIONS),
  };
}

function readDbFromDisk(): ServerDatabase {
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, "utf8");
      const parsed = JSON.parse(raw) as Partial<ServerDatabase>;
      if (
        parsed &&
        parsed.version === DB_VERSION &&
        Array.isArray(parsed.teams) &&
        Array.isArray(parsed.submissions) &&
        Array.isArray(parsed.cloneAlerts) &&
        Array.isArray(parsed.ipRecords) &&
        Array.isArray(parsed.judges) &&
        Array.isArray(parsed.candidates)
      ) {
        return parsed as ServerDatabase;
      }
    }
  } catch {
    // Fall back to clean seed database if file is missing or unreadable
  }
  const initial = createSeedDatabase();
  writeDbToDisk(initial);
  return initial;
}

function writeDbToDisk(db: ServerDatabase): void {
  try {
    fs.mkdirSync(DB_DIR, { recursive: true });
    const tmp = `${DB_FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(db, null, 2), "utf8");
    fs.renameSync(tmp, DB_FILE);
  } catch {
    // Keep operating in-memory if filesystem is read-only
  }
}

// In-process serialized mutex queue prevents concurrent race conditions & ID collisions
let cachedDb: ServerDatabase | null = null;
let lockTail: Promise<void> = Promise.resolve();

export async function withDbRead<T>(
  reader: (db: ServerDatabase) => T | Promise<T>
): Promise<T> {
  if (!cachedDb) {
    cachedDb = readDbFromDisk();
  }
  return reader(cachedDb);
}

export async function withDbWrite<T>(
  mutator: (db: ServerDatabase) => T | Promise<T>
): Promise<T> {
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
    const result = await mutator(cachedDb);
    writeDbToDisk(cachedDb);
    return result;
  } finally {
    release();
  }
}

export async function resetServerDb(): Promise<ServerDatabase> {
  return withDbWrite(() => {
    const fresh = createSeedDatabase();
    cachedDb = fresh;
    return fresh;
  });
}
