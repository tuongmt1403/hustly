import "server-only";

import {
  applicationDefault,
  cert,
  getApp,
  getApps,
  initializeApp,
  type ServiceAccount,
} from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

function getFirebaseAdminApp() {
  if (getApps().length) return getApp();

  const projectId =
    process.env.FIREBASE_PROJECT_ID ??
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!projectId) {
    throw new Error("FIREBASE_PROJECT_ID must be configured.");
  }

  const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.replace(
    /^\uFEFF/,
    ""
  );
  let credential;
  if (serviceAccountJson) {
    let serviceAccountValue: Record<string, unknown>;
    try {
      const parsed: unknown = JSON.parse(serviceAccountJson);
      if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
        throw new Error("Expected a JSON object.");
      }
      serviceAccountValue = parsed as Record<string, unknown>;
    } catch (error) {
      throw new Error(
        `FIREBASE_SERVICE_ACCOUNT_JSON is not valid JSON: ${
          error instanceof Error ? error.message : "unknown error"
        }`
      );
    }
    const clientEmail =
      typeof serviceAccountValue.client_email === "string"
        ? serviceAccountValue.client_email
        : serviceAccountValue.clientEmail;
    const privateKey =
      typeof serviceAccountValue.private_key === "string"
        ? serviceAccountValue.private_key
        : serviceAccountValue.privateKey;
    const serviceAccountProjectId =
      typeof serviceAccountValue.project_id === "string"
        ? serviceAccountValue.project_id
        : serviceAccountValue.projectId;
    if (
      typeof clientEmail !== "string" ||
      typeof privateKey !== "string" ||
      (typeof serviceAccountProjectId === "string" &&
        serviceAccountProjectId !== projectId)
    ) {
      throw new Error(
        "FIREBASE_SERVICE_ACCOUNT_JSON must belong to FIREBASE_PROJECT_ID and include client_email and private_key."
      );
    }
    const serviceAccount: ServiceAccount = {
      projectId,
      clientEmail,
      privateKey: privateKey.replace(/\\n/g, "\n"),
    };
    credential = cert({
      ...serviceAccount,
    });
  } else {
    credential = applicationDefault();
  }

  return initializeApp({ credential, projectId });
}

export function getFirebaseAdminAuth() {
  return getAuth(getFirebaseAdminApp());
}

export function getFirebaseAdminFirestore() {
  return getFirestore(getFirebaseAdminApp());
}
