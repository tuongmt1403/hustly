import {
  applicationDefault,
  cert,
  getApps,
  initializeApp,
} from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

const projectId =
  process.env.FIREBASE_PROJECT_ID ?? process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
if (!projectId) throw new Error("FIREBASE_PROJECT_ID is required.");

const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
let credential;
if (serviceAccountJson) {
  const serviceAccount = JSON.parse(serviceAccountJson);
  const clientEmail = serviceAccount.client_email ?? serviceAccount.clientEmail;
  const privateKey = serviceAccount.private_key ?? serviceAccount.privateKey;
  const serviceAccountProjectId =
    serviceAccount.project_id ?? serviceAccount.projectId;
  if (
    !clientEmail ||
    !privateKey ||
    (serviceAccountProjectId && serviceAccountProjectId !== projectId)
  ) {
    throw new Error(
      "Service account JSON must belong to FIREBASE_PROJECT_ID and include client_email and private_key."
    );
  }
  credential = cert({
    project_id: serviceAccount.project_id ?? projectId,
    client_email: clientEmail,
    private_key: privateKey,
    projectId,
    clientEmail,
    privateKey: privateKey.replace(/\\n/g, "\n"),
  });
} else if (
  process.env.GOOGLE_APPLICATION_CREDENTIALS ||
  process.env.FIREBASE_USE_APPLICATION_DEFAULT_CREDENTIALS === "true"
) {
  credential = applicationDefault();
} else {
  throw new Error(
    "Set FIREBASE_SERVICE_ACCOUNT_JSON or GOOGLE_APPLICATION_CREDENTIALS."
  );
}

const app = getApps()[0] ?? initializeApp({ projectId, credential });
export const firestore = getFirestore(app);
export const auth = getAuth(app);
export const configuredProjectId = projectId;
