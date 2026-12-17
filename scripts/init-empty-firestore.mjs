import { firestore } from "./firebase-admin.mjs";

if (process.env.CONFIRM_INIT_EMPTY_HUSTLY_DB !== "true") {
  throw new Error(
    "Set CONFIRM_INIT_EMPTY_HUSTLY_DB=true to confirm an empty production database."
  );
}

const initialState = {
  version: 1,
  nextAlertSeq: 1,
  nextSessionSeq: 1,
  nextSubmissionSeq: 1,
  nextJoinRequestSeq: 1,
  nextSuggestionSeq: 1,
  nextCandidateSeq: 1,
  nextChatSeq: 1,
  ipRecords: [],
  cloneAlerts: [],
  teams: [],
  candidates: [],
  candidateAuthUserIds: {},
  judges: [],
  submissions: [],
  evaluations: [],
  joinRequests: [],
  suggestions: [],
  chatMessages: [],
};
const stateRef = firestore.collection("hustly_app_state").doc("current");
await firestore.runTransaction(async (transaction) => {
  const existing = await transaction.get(stateRef);
  if (existing.exists) {
    throw new Error("Hustly state already exists; initialization did not overwrite it.");
  }
  transaction.create(stateRef, {
    revision: 1,
    state: initialState,
    updated_at: new Date().toISOString(),
  });
});

console.log("Initialized empty Hustly Firestore state without demo records.");
