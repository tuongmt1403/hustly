import crypto from "node:crypto";

export const SCHEMA_VERSION = 2;
export const META_COLLECTION = "hustly_meta";
export const META_DOC_ID = "counters";
export const LEGACY_COLLECTION = "hustly_app_state";
export const LEGACY_DOC_ID = "current";
export const BATCH_CHUNK_SIZE = 400;

export const DOMAIN_COLLECTION_MAP = [
  { key: "teams", collection: "hustly_teams" },
  { key: "candidates", collection: "hustly_candidates" },
  { key: "judges", collection: "hustly_judges" },
  { key: "submissions", collection: "hustly_submissions" },
  { key: "evaluations", collection: "hustly_evaluations" },
  { key: "joinRequests", collection: "hustly_join_requests" },
  { key: "suggestions", collection: "hustly_suggestions" },
  { key: "chatMessages", collection: "hustly_chat_messages" },
  { key: "ipRecords", collection: "hustly_ip_records" },
  { key: "cloneAlerts", collection: "hustly_clone_alerts" },
];

export const ALL_BACKUP_COLLECTIONS = [
  META_COLLECTION,
  ...DOMAIN_COLLECTION_MAP.map((entry) => entry.collection),
  "platform_competitions",
  "sponsor_inquiries",
];

export function encodeDocId(rawId) {
  const sanitized = String(rawId ?? "").trim().replace(/\//g, "__");
  if (!sanitized || sanitized === "." || sanitized === "..") {
    return `doc_${Buffer.from(String(rawId ?? ""), "utf8").toString("hex")}`;
  }
  return sanitized;
}

export function stripUndefinedDeep(value) {
  return JSON.parse(JSON.stringify(value));
}

function stableSortValue(value) {
  if (Array.isArray(value)) {
    return value.map(stableSortValue);
  }
  if (value !== null && typeof value === "object") {
    const sorted = {};
    for (const key of Object.keys(value).sort()) {
      if (value[key] !== undefined) {
        sorted[key] = stableSortValue(value[key]);
      }
    }
    return sorted;
  }
  return value;
}

export function canonicalSerialize(value) {
  return JSON.stringify(stableSortValue(value));
}

export function computeBackupChecksum(collections) {
  return crypto
    .createHash("sha256")
    .update(canonicalSerialize(collections), "utf8")
    .digest("hex");
}

export function verifyBackupEnvelope(envelope) {
  if (typeof envelope !== "object" || envelope === null || Array.isArray(envelope)) {
    return { valid: false, error: "Backup root must be a JSON object." };
  }
  if (envelope.schemaVersion !== SCHEMA_VERSION) {
    return {
      valid: false,
      error: `Unsupported backup schemaVersion (expected ${SCHEMA_VERSION}).`,
    };
  }
  if (typeof envelope.createdAt !== "string" || !envelope.createdAt) {
    return { valid: false, error: "Backup createdAt is missing." };
  }
  if (
    typeof envelope.collections !== "object" ||
    envelope.collections === null ||
    Array.isArray(envelope.collections)
  ) {
    return { valid: false, error: "Backup collections map is missing or invalid." };
  }
  for (const [colName, docs] of Object.entries(envelope.collections)) {
    if (typeof docs !== "object" || docs === null || Array.isArray(docs)) {
      return {
        valid: false,
        error: `Backup collection "${colName}" has invalid documents map.`,
      };
    }
  }
  if (typeof envelope.checksum !== "string" || !/^[a-f0-9]{64}$/i.test(envelope.checksum)) {
    return { valid: false, error: "Backup checksum is missing or malformed." };
  }
  const expected = computeBackupChecksum(envelope.collections);
  const actualBuf = Buffer.from(envelope.checksum.toLowerCase(), "hex");
  const expectedBuf = Buffer.from(expected.toLowerCase(), "hex");
  if (
    actualBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(actualBuf, expectedBuf)
  ) {
    return {
      valid: false,
      error: "Backup checksum mismatch (file may be corrupted or tampered).",
    };
  }
  return { valid: true };
}

export async function commitBatchedOperations(firestore, operations) {
  for (let i = 0; i < operations.length; i += BATCH_CHUNK_SIZE) {
    const chunk = operations.slice(i, i + BATCH_CHUNK_SIZE);
    const batch = firestore.batch();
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

export function buildV2WritePayload(state) {
  const authMap =
    state.candidateAuthUserIds && typeof state.candidateAuthUserIds === "object"
      ? state.candidateAuthUserIds
      : {};

  const collections = DOMAIN_COLLECTION_MAP.map(({ key, collection }) => {
    const list = Array.isArray(state[key]) ? state[key] : [];
    const docs = list.map((item) => {
      const docId = encodeDocId(item.id);
      if (key === "candidates" && typeof authMap[item.id] === "string" && authMap[item.id]) {
        return {
          docId,
          data: stripUndefinedDeep({ ...item, _authUserId: authMap[item.id] }),
        };
      }
      return {
        docId,
        data: stripUndefinedDeep(item),
      };
    });
    return { collection, docs };
  });

  const metaDoc = {
    schemaVersion: SCHEMA_VERSION,
    version: typeof state.version === "number" ? state.version : 1,
    nextAlertSeq: typeof state.nextAlertSeq === "number" ? state.nextAlertSeq : 1,
    nextSessionSeq: typeof state.nextSessionSeq === "number" ? state.nextSessionSeq : 1,
    nextSubmissionSeq:
      typeof state.nextSubmissionSeq === "number" ? state.nextSubmissionSeq : 1,
    nextJoinRequestSeq:
      typeof state.nextJoinRequestSeq === "number" ? state.nextJoinRequestSeq : 1,
    nextSuggestionSeq:
      typeof state.nextSuggestionSeq === "number" ? state.nextSuggestionSeq : 1,
    nextCandidateSeq:
      typeof state.nextCandidateSeq === "number" ? state.nextCandidateSeq : 1,
    nextChatSeq: typeof state.nextChatSeq === "number" ? state.nextChatSeq : 1,
    updatedAt: new Date().toISOString(),
  };

  return { metaDoc, collections };
}
