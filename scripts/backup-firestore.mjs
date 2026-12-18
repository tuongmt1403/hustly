import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { configuredProjectId, firestore } from "./firebase-admin.mjs";
import {
  ALL_BACKUP_COLLECTIONS,
  computeBackupChecksum,
  SCHEMA_VERSION,
  stripUndefinedDeep,
} from "./firestore-v2-helpers.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const backupsDir = path.join(root, "backups");

const snapshots = await Promise.all(
  ALL_BACKUP_COLLECTIONS.map((col) => firestore.collection(col).get())
);

const collections = {};
const counts = {};

for (let i = 0; i < ALL_BACKUP_COLLECTIONS.length; i += 1) {
  const colName = ALL_BACKUP_COLLECTIONS[i];
  const snap = snapshots[i];
  const docsMap = {};
  for (const doc of snap.docs) {
    docsMap[doc.id] = stripUndefinedDeep(doc.data());
  }
  collections[colName] = docsMap;
  counts[colName] = snap.size;
}

const createdAt = new Date().toISOString();
const checksum = computeBackupChecksum(collections);
const envelope = {
  schemaVersion: SCHEMA_VERSION,
  createdAt,
  projectId: configuredProjectId,
  counts,
  collections,
  checksum,
};

fs.mkdirSync(backupsDir, { recursive: true, mode: 0o700 });
const safeStamp = createdAt.replace(/[:.]/g, "-");
const outFile = process.env.BACKUP_OUT_FILE
  ? path.resolve(process.env.BACKUP_OUT_FILE)
  : path.join(backupsDir, `hustly-backup-${safeStamp}.json`);

const tmpFile = `${outFile}.tmp`;
fs.writeFileSync(tmpFile, JSON.stringify(envelope, null, 2), {
  encoding: "utf8",
  mode: 0o600,
});
fs.renameSync(tmpFile, outFile);

const summary = Object.entries(counts)
  .map(([col, count]) => `${col}=${count}`)
  .join(", ");
console.log(
  `Firestore backup created cleanly at ${outFile}\nChecksum (SHA-256): ${checksum}\nCounts: ${summary}`
);
