import { firestore } from "./firebase-admin.mjs";
import {
  LEGACY_COLLECTION,
  LEGACY_DOC_ID,
  META_COLLECTION,
  META_DOC_ID,
  SCHEMA_VERSION,
} from "./firestore-v2-helpers.mjs";

if (process.env.CONFIRM_INIT_EMPTY_HUSTLY_DB !== "true") {
  throw new Error(
    "Set CONFIRM_INIT_EMPTY_HUSTLY_DB=true to confirm an empty production database."
  );
}

const metaRef = firestore.collection(META_COLLECTION).doc(META_DOC_ID);
const legacyRef = firestore.collection(LEGACY_COLLECTION).doc(LEGACY_DOC_ID);

await firestore.runTransaction(async (transaction) => {
  const [metaSnap, legacySnap] = await Promise.all([
    transaction.get(metaRef),
    transaction.get(legacyRef),
  ]);
  if (metaSnap.exists) {
    throw new Error(
      "Hustly v2 multi-collection state already exists; initialization did not overwrite it."
    );
  }
  if (legacySnap.exists) {
    throw new Error(
      "Legacy hustly_app_state/current exists. Run 'npm run db:migrate-collections' instead of initializing empty state."
    );
  }

  transaction.create(metaRef, {
    schemaVersion: SCHEMA_VERSION,
    version: 1,
    nextAlertSeq: 1,
    nextSessionSeq: 1,
    nextSubmissionSeq: 1,
    nextJoinRequestSeq: 1,
    nextSuggestionSeq: 1,
    nextCandidateSeq: 1,
    nextChatSeq: 1,
    updatedAt: new Date().toISOString(),
  });
});

console.log(
  `Initialized empty Hustly Firestore v${SCHEMA_VERSION} counters (${META_COLLECTION}/${META_DOC_ID}) without demo records.`
);
