# Production readiness and Firebase deployment

Hustly now uses Firebase Authentication and Cloud Firestore. This document covers deployment and operational checks; the detailed Vietnamese project setup is in [api-keys-and-local-setup-vi.md](./api-keys-and-local-setup-vi.md).

## Required configuration

- Firebase Web app config: `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_APP_ID`.
- Server Firestore/Auth access: `FIREBASE_PROJECT_ID` and either `FIREBASE_SERVICE_ACCOUNT_JSON`, workload identity/Application Default Credentials (plus `FIREBASE_USE_APPLICATION_DEFAULT_CREDENTIALS=true`), or a server-local `GOOGLE_APPLICATION_CREDENTIALS` path.
- `SESSION_SECRET`, `NEXT_PUBLIC_SITE_URL`, `PLATFORM_ADMIN_EMAILS`, and `PLATFORM_ORGANIZER_EMAILS`.
- `NEXT_PUBLIC_DEMO_CATALOG=false` and `ALLOW_DEMO_TOOLS=false` for production.

Never expose a service-account key through a `NEXT_PUBLIC_*` variable or commit it. The Firebase Admin SDK bypasses Firestore Security Rules, so every API must keep its server-side authentication and role checks. The repository's `firestore.rules` denies all direct client reads and writes.

## First deployment

1. Create a Firebase project, enable Email/Password Auth, create Firestore, add authorized domains, and deploy Firestore rules.
2. Configure all environment values in the deployment platform; use workload identity if available, otherwise store the service account JSON as a server-only secret.
3. Initialize an empty state once with `npm run db:init-empty`, or import a carefully reviewed local JSON snapshot once with `npm run db:import-json`. Both commands require an explicit confirmation environment variable and refuse to overwrite existing state. The local snapshot may contain personal data.
4. Create an Admin account in Firebase Authentication and set the matching `PLATFORM_ADMIN_EMAILS` allowlist. Create BTC accounts and set their allowlist. Require each staff account to verify its email.
5. Disable demo tools, deploy, and test with separate participant, Admin, BTC, and judge accounts.

## Pilot checklist

- Sign up, verify email, sign in, wrong password, disabled account, expired session, logout, and login from another browser.
- Confirm an unverified participant cannot create/join a team or submit work; confirm the submitted email cannot differ from the verified Firebase identity.
- Confirm Admin access is allowlist-only; BTC access is organizer allowlist-only; judge access requires a matching assigned judge record.
- Create/publish/unpublish a hosted and an external competition; check public listing and detail routes.
- Exercise team creation, invitation, join request accept/reject, removal, duplicate-account checks, role-gap matching, submission, judge assignment, conflict checks, scoring, and organizer review.
- Submit a sponsor inquiry and verify that it appears in the Admin inbox. Email notifications are intentionally disabled; staff follow up manually.
- Check rate limits and log visibility; rehearse a Firestore export/restore and document incident ownership.

## Known scale boundary

The app's core operational state is kept in one Firestore document to preserve existing domain logic during this migration. It is currently about tens of kilobytes for the local demo data, but Firestore documents have a 1 MiB maximum and updates contend on one document. The code rejects writes before the size limit; it does not make the single-document design suitable for high traffic. Before a large public event, split high-write entities (teams, submissions, evaluations, messages and anti-abuse records) into separate documents/collections, then run concurrency and load tests.

Firebase Spark quotas, Firebase Auth email limits, Firestore pricing, and hosting provider limits can change. Check the current Firebase and hosting console limits before choosing whether a real event can remain on a free plan. A successful typecheck/build/unit-test run is not evidence of deliverability, backup recovery, or real Firebase integration; complete a staging rehearsal before opening registration.
