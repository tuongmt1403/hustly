import { normalizeCanonicalEmail } from "@/lib/anti-clone";
import { getFirebaseSession } from "@/lib/firebase/session";

export interface VerifiedParticipantIdentity {
  userId: string;
  email: string;
}

export type ParticipantIdentityResult =
  | { required: false; identity: null }
  | { required: true; identity: VerifiedParticipantIdentity }
  | {
      required: true;
      identity: null;
      status: 401 | 403 | 503;
      error: string;
    };

export async function verifyParticipantSessionIdentity(
  userId?: string
): Promise<
  | { valid: true }
  | { valid: false; status: 401 | 403 | 503; error: string }
> {
  const identityResult = await resolveParticipantIdentity();
  if (!identityResult.required) return { valid: true };
  if (!identityResult.identity) {
    return {
      valid: false,
      status: identityResult.status,
      error: identityResult.error,
    };
  }
  if (!userId || identityResult.identity.userId !== userId) {
    return {
      valid: false,
      status: 403,
      error:
        "Phiên đội không khớp với tài khoản đã xác minh. Vui lòng đăng nhập lại.",
    };
  }
  return { valid: true };
}

export async function resolveParticipantIdentity(
  submittedEmail?: string
): Promise<ParticipantIdentityResult> {
  const firebaseConfig = [
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  ];
  const hasPublicConfig = firebaseConfig.some(Boolean);

  if (!hasPublicConfig && process.env.NODE_ENV !== "production") {
    return { required: false, identity: null };
  }

  if (firebaseConfig.some((value) => !value)) {
    return {
      required: true,
      identity: null,
      status: 503,
      error:
        "Đăng nhập Firebase chưa được cấu hình đầy đủ. Vui lòng liên hệ Ban tổ chức.",
    };
  }

  try {
    const user = await getFirebaseSession();
    if (!user?.email) {
      return {
        required: true,
        identity: null,
        status: 401,
        error: "Vui lòng đăng nhập tài khoản thí sinh trước khi tiếp tục.",
      };
    }

    if (user.email_verified !== true) {
      return {
        required: true,
        identity: null,
        status: 403,
        error: "Vui lòng xác minh email tài khoản trước khi tiếp tục.",
      };
    }

    if (
      submittedEmail &&
      normalizeCanonicalEmail(submittedEmail) !==
        normalizeCanonicalEmail(user.email)
    ) {
      return {
        required: true,
        identity: null,
        status: 403,
        error:
          "Email phải trùng với tài khoản đã đăng nhập và xác minh trên Hustly.",
      };
    }

    return {
      required: true,
      identity: { userId: user.uid, email: user.email },
    };
  } catch (error) {
    console.error(
      "[participant-identity] Firebase identity check failed:",
      error
    );
    return {
      required: true,
      identity: null,
      status: 503,
      error: "Không thể xác minh tài khoản lúc này. Vui lòng thử lại sau.",
    };
  }
}

export function participantIdentityError(
  result: Exclude<ParticipantIdentityResult, { identity: VerifiedParticipantIdentity }>
): { error: string; status: number } | null {
  if (!result.required) return null;
  return { error: result.error, status: result.status };
}
