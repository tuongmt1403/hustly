import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { firestore } from "./firebase-admin.mjs";
import {
  buildV2WritePayload,
  commitBatchedOperations,
  LEGACY_COLLECTION,
  LEGACY_DOC_ID,
  META_COLLECTION,
  META_DOC_ID,
} from "./firestore-v2-helpers.mjs";

if (process.env.CONFIRM_IMPORT_HUSTLY_JSON !== "true") {
  throw new Error(
    "Set CONFIRM_IMPORT_HUSTLY_JSON=true to confirm importing local JSON state into Firestore v2 collections."
  );
}

const stripPii = process.env.STRIP_PII_ON_IMPORT === "true";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const statePath = path.join(root, "data", "hustly-db.json");
if (!fs.existsSync(statePath)) {
  throw new Error(`No local database file found at ${statePath}.`);
}

const rawState = JSON.parse(fs.readFileSync(statePath, "utf8"));
if (
  rawState?.version !== 1 ||
  !Array.isArray(rawState.teams) ||
  !Array.isArray(rawState.submissions) ||
  !Array.isArray(rawState.ipRecords)
) {
  throw new Error("The local database file has an unsupported or invalid format.");
}

const metaRef = firestore.collection(META_COLLECTION).doc(META_DOC_ID);
const legacyRef = firestore.collection(LEGACY_COLLECTION).doc(LEGACY_DOC_ID);
const [metaSnap, legacySnap] = await Promise.all([metaRef.get(), legacyRef.get()]);
if (metaSnap.exists) {
  throw new Error(
    "Target Firestore already has v2 multi-collection state (hustly_meta/counters). Import stopped without overwriting."
  );
}
if (legacySnap.exists) {
  throw new Error(
    "Target Firestore has legacy hustly_app_state/current. Run 'npm run db:migrate-collections' first."
  );
}

const state = structuredClone(rawState);
if (stripPii) {
  state.ipRecords = [];
  state.cloneAlerts = [];
  state.candidateAuthUserIds = {};
  if (Array.isArray(state.joinRequests)) {
    state.joinRequests = state.joinRequests.map((jr) => {
      const cleaned = { ...jr };
      delete cleaned.applicantEmail;
      delete cleaned.applicantAuthUserId;
      return cleaned;
    });
  }
  if (Array.isArray(state.judges)) {
    state.judges = state.judges.map((j) => {
      const cleaned = { ...j };
      delete cleaned.email;
      return cleaned;
    });
  }
}

const payload = buildV2WritePayload(state);
const domainOps = [];
for (const col of payload.collections) {
  for (const doc of col.docs) {
    domainOps.push({
      type: "set",
      collection: col.collection,
      docId: doc.docId,
      data: doc.data,
    });
  }
}

await commitBatchedOperations(firestore, domainOps);
await metaRef.create(payload.metaDoc);

const summary = payload.collections
  .map((c) => `${c.collection}=${c.docs.length}`)
  .join(", ");
console.log(
  `Imported local state into Firestore v2 collections (${stripPii ? "PII stripped" : "full snapshot"}). Counts: ${summary}.`
);
