# Production readiness and Firebase deployment

Hustly now uses Firebase Authentication and Cloud Firestore. This document covers deployment and operational checks; the detailed Vietnamese project setup is in [api-keys-and-local-setup-vi.md](./api-keys-and-local-setup-vi.md).

## Required configuration

- Firebase Web app config: `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_APP_ID`.
- Server Firestore/Auth access: `FIREBASE_PROJECT_ID` and either `FIREBASE_SERVICE_ACCOUNT_JSON`, workload identity/Application Default Credentials (plus `FIREBASE_USE_APPLICATION_DEFAULT_CREDENTIALS=true`), or a server-local `GOOGLE_APPLICATION_CREDENTIALS` path.
- `SESSION_SECRET`, `NEXT_PUBLIC_SITE_URL`, `PLATFORM_ADMIN_EMAILS`, and `PLATFORM_ORGANIZER_EMAILS`.
- `NEXT_PUBLIC_DEMO_CATALOG=false` and `ALLOW_DEMO_TOOLS=false` for production.

Never expose a service-account key through a `NEXT_PUBLIC_*` variable or commit it. The Firebase Admin SDK bypasses Firestore Security Rules, so every API must keep its server-side authentication and role checks. The repository's `firestore.rules` denies all direct client reads and writes.

## First deployment

1. Create a Firebase project, enable Email/Password Auth, create Firestore, add authorized domains (`localhost` + production domain), and deploy Firestore rules and composite indexes (`firebase deploy --only firestore`).
2. Configure all environment values in the deployment platform; use workload identity if available, otherwise store the service account JSON as a server-only secret (`FIREBASE_SERVICE_ACCOUNT_JSON`).
3. Initialize empty v2 multi-collection counters once with `npm run db:init-empty`, import a reviewed local JSON snapshot once with `npm run db:import-json` (supporting `STRIP_PII_ON_IMPORT=true`), or split an existing legacy `hustly_app_state/current` document into v2 collections with `npm run db:migrate-collections`.
4. Create an Admin account in Firebase Authentication and set the matching `PLATFORM_ADMIN_EMAILS` allowlist. Create BTC and Judge accounts with matching emails, require email verification, and run `npm run pilot:verify` to validate configuration, v2 schema, and Auth roles before going live.
5. Disable demo tools (`ALLOW_DEMO_TOOLS=false`, `NEXT_PUBLIC_DEMO_CATALOG=false`), deploy to staging, test backup & restore (`npm run db:backup` and `npm run db:restore`), and run `TARGET_URL=https://your-staging-url npm run test:load`.

## Pilot checklist

- Run the role-based staging acceptance suite in [acceptance-tests-vi.md](./acceptance-tests-vi.md); it is a test plan, not a substitute for recording actual staging results.
- Sign up, verify email, sign in, wrong password, disabled account, expired session, logout, and login from another browser.
- Confirm an unverified participant cannot create/join a team or submit work; confirm the submitted email cannot differ from the verified Firebase identity.
- Confirm Admin access is allowlist-only; BTC access is organizer allowlist-only; judge access requires a matching assigned judge record.
- Create/publish/unpublish a hosted and an external competition; check public listing and detail routes.
- Exercise team creation, invitation, join request accept/reject, removal, duplicate-account checks, role-gap matching, submission, judge assignment, conflict checks, scoring, and organizer review.
- Submit a sponsor inquiry and verify that it appears in the Admin inbox. Email notifications are intentionally disabled; staff follow up manually.
- Check rate limits (`hustly_rate_limits`), run `npm run pilot:verify`, and rehearse a Firestore backup + checksum-verified restore (`npm run db:backup` -> `npm run db:restore`) before opening registration.

## Multi-collection Firestore v2 architecture

Domain entities are stored in dedicated Firestore collections (`hustly_meta/counters`, `hustly_teams`, `hustly_candidates`, `hustly_judges`, `hustly_submissions`, `hustly_evaluations`, `hustly_join_requests`, `hustly_suggestions`, `hustly_chat_messages`, `hustly_ip_records`, `hustly_clone_alerts`, `platform_competitions`, `sponsor_inquiries`, `hustly_rate_limits`). Hot-path writes (`chat`, `judge/evaluations`, `suggestions`, `candidates`) update individual documents instead of rewriting a monolithic state document, eliminating the 1 MiB document ceiling.

Firebase Spark quotas, Firebase Auth email limits, Firestore pricing, and hosting provider limits still apply. Before opening high-volume public registration, verify your Firebase project billing/quotas and complete both a staging rehearsal and HTTP burst load test (`TARGET_URL=... npm run test:load`).
