import { firestore } from "./firebase-admin.mjs";
import {
  buildV2WritePayload,
  commitBatchedOperations,
  LEGACY_COLLECTION,
  LEGACY_DOC_ID,
  META_COLLECTION,
  META_DOC_ID,
} from "./firestore-v2-helpers.mjs";

if (process.env.CONFIRM_MIGRATE_HUSTLY_COLLECTIONS !== "true") {
  throw new Error(
    "Set CONFIRM_MIGRATE_HUSTLY_COLLECTIONS=true to split legacy hustly_app_state/current into v2 collections."
  );
}

const metaRef = firestore.collection(META_COLLECTION).doc(META_DOC_ID);
const legacyRef = firestore.collection(LEGACY_COLLECTION).doc(LEGACY_DOC_ID);

const [metaSnap, legacySnap] = await Promise.all([metaRef.get(), legacyRef.get()]);
if (metaSnap.exists) {
  throw new Error(
    `Target ${META_COLLECTION}/${META_DOC_ID} already exists. Migration stopped without overwriting v2 collections.`
  );
}
if (!legacySnap.exists) {
  throw new Error(
    `Legacy document ${LEGACY_COLLECTION}/${LEGACY_DOC_ID} does not exist. Use 'npm run db:init-empty' or 'npm run db:import-json' instead.`
  );
}

const legacyData = legacySnap.data();
if (!legacyData || !legacyData.state || typeof legacyData.state !== "object") {
  throw new Error(`Legacy ${LEGACY_COLLECTION}/${LEGACY_DOC_ID} has invalid format.`);
}

const payload = buildV2WritePayload(legacyData.state);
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

// Post-write count verification before publishing counters marker
const verificationSnaps = await Promise.all(
  payload.collections.map((c) => firestore.collection(c.collection).get())
);
for (let i = 0; i < payload.collections.length; i += 1) {
  const expected = payload.collections[i].docs.length;
  const actual = verificationSnaps[i].size;
  if (actual < expected) {
    throw new Error(
      `Verification failed for ${payload.collections[i].collection}: expected >= ${expected} docs, found ${actual}.`
    );
  }
}

await metaRef.create(payload.metaDoc);
const migratedAt = new Date().toISOString();
await legacyRef.set(
  {
    migratedToV2At: migratedAt,
  },
  { merge: true }
);

const countsSummary = payload.collections
  .map((c) => `${c.collection}=${c.docs.length}`)
  .join(", ");
console.log(
  `Migrated legacy single-doc state to Firestore v2 collections cleanly. Counts: ${countsSummary}.`
);
