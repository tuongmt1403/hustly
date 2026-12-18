import fs from "node:fs";
import path from "node:path";
import { firestore } from "./firebase-admin.mjs";
import {
  ALL_BACKUP_COLLECTIONS,
  commitBatchedOperations,
  stripUndefinedDeep,
  verifyBackupEnvelope,
} from "./firestore-v2-helpers.mjs";

if (process.env.CONFIRM_RESTORE_HUSTLY_BACKUP !== "true") {
  throw new Error(
    "Set CONFIRM_RESTORE_HUSTLY_BACKUP=true to confirm restoring a Firestore backup."
  );
}

const backupFileInput = (process.env.BACKUP_FILE ?? "").trim();
if (!backupFileInput) {
  throw new Error("Set BACKUP_FILE=<path-to-backup-json> before restoring.");
}

const backupPath = path.resolve(backupFileInput);
if (!fs.existsSync(backupPath)) {
  throw new Error(`Backup file not found: ${backupPath}`);
}

let parsed;
try {
  parsed = JSON.parse(fs.readFileSync(backupPath, "utf8"));
} catch (error) {
  throw new Error(
    `Invalid JSON in backup file: ${
      error instanceof Error ? error.message : "unknown error"
    }`
  );
}

const check = verifyBackupEnvelope(parsed);
if (!check.valid) {
  throw new Error(check.error);
}

const wipeExisting = process.env.WIPE_EXISTING_BEFORE_RESTORE === "true";
const ops = [];

if (wipeExisting) {
  const existingSnaps = await Promise.all(
    ALL_BACKUP_COLLECTIONS.map((col) => firestore.collection(col).get())
  );
  for (let i = 0; i < ALL_BACKUP_COLLECTIONS.length; i += 1) {
    const colName = ALL_BACKUP_COLLECTIONS[i];
    const targetDocs = parsed.collections[colName] ?? {};
    for (const existingDoc of existingSnaps[i].docs) {
      if (!(existingDoc.id in targetDocs)) {
        ops.push({ type: "delete", collection: colName, docId: existingDoc.id });
      }
    }
  }
}

for (const [colName, docsMap] of Object.entries(parsed.collections)) {
  for (const [docId, data] of Object.entries(docsMap)) {
    ops.push({
      type: "set",
      collection: colName,
      docId,
      data: stripUndefinedDeep(data),
    });
  }
}

await commitBatchedOperations(firestore, ops);

// Post-restore document count verification
const restoredCols = Object.keys(parsed.collections);
const postSnaps = await Promise.all(
  restoredCols.map((col) => firestore.collection(col).get())
);

const summaryParts = [];
for (let i = 0; i < restoredCols.length; i += 1) {
  const colName = restoredCols[i];
  const expected = Object.keys(parsed.collections[colName]).length;
  const actual = postSnaps[i].size;
  if (wipeExisting && actual !== expected) {
    throw new Error(
      `Restore count mismatch in ${colName}: expected ${expected}, got ${actual}.`
    );
  }
  if (!wipeExisting && actual < expected) {
    throw new Error(
      `Restore count verification failed in ${colName}: expected >= ${expected}, got ${actual}.`
    );
  }
  summaryParts.push(`${colName}=${actual}`);
}

console.log(
  `Backup verified (${parsed.checksum.slice(0, 12)}...) and restored cleanly (${
    wipeExisting ? "clean wipe + restore" : "merge upsert"
  }). Counts: ${summaryParts.join(", ")}.`
);
