import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { firestore } from "./firebase-admin.mjs";

if (process.env.CONFIRM_IMPORT_HUSTLY_JSON !== "true") {
  throw new Error(
    "Set CONFIRM_IMPORT_HUSTLY_JSON=true to confirm importing data that may contain personal information."
  );
}

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const statePath = path.join(root, "data", "hustly-db.json");
if (!fs.existsSync(statePath)) {
  throw new Error(`No local database file found at ${statePath}.`);
}

const state = JSON.parse(fs.readFileSync(statePath, "utf8"));
if (
  state?.version !== 1 ||
  !Array.isArray(state.teams) ||
  !Array.isArray(state.submissions) ||
  !Array.isArray(state.ipRecords)
) {
  throw new Error("The local database file has an unsupported or invalid format.");
}
if (Buffer.byteLength(JSON.stringify(state), "utf8") > 950_000) {
  throw new Error(
    "The state exceeds the safe Firestore document size. Split the state into collections before importing."
  );
}

const stateRef = firestore.collection("hustly_app_state").doc("current");
await firestore.runTransaction(async (transaction) => {
  const existing = await transaction.get(stateRef);
  if (existing.exists) {
    throw new Error(
      "The target Firestore already has application state. Import stopped without overwriting it."
    );
  }
  transaction.create(stateRef, {
    revision: 1,
    state,
    updated_at: new Date().toISOString(),
  });
});

console.log(
  "Imported reviewed local Hustly state into Firestore. Sensitive values were not printed."
);
