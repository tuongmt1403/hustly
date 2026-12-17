import "server-only";

import { getFirebaseAdminFirestore } from "@/lib/firebase/admin";

export function getFirebaseCollection(name: string) {
  return getFirebaseAdminFirestore().collection(name);
}
