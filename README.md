# hustly.space

Hustly helps young people discover competitions, find teammates, form teams, and submit work for hosted events. The project is a Next.js 15 + React 19 + TypeScript application with Firebase Authentication and Cloud Firestore.

## Run locally

1. Install Node.js 22 or newer and dependencies with `npm install`.
2. Create/configure a Firebase project using [docs/api-keys-and-local-setup-vi.md](./docs/api-keys-and-local-setup-vi.md).
3. Run `npm run setup:firebase` from PowerShell, initialize Firestore once, then start with:

   ```powershell
   npm run dev
   ```

4. Open the local URL printed by Next.js.

Without Firebase credentials, development can use the local JSON database for demo data, but Firebase sign-in and Firestore-backed features will not work. Production requires Firebase Admin credentials and an initialized Firestore state.

## Main product areas

- `/competitions`: browse competitions, with hosted and external events clearly distinguished.
- `/matching`: explore teammate and role-gap matching.
- `/account`: create and verify a participant Firebase account.
- `/organizer`: BTC operations, submissions, judging assignments, and anti-abuse review.
- `/judge`: review and score assigned submissions.
- `/admin`: platform competition publishing and sponsor inquiry inbox.

Admin and staff accounts are provisioned in Firebase Authentication and authorized by server-side email allowlists. No default production credentials are included.

## Validation

```powershell
npm run typecheck
npm run lint
npm run test
npm run test:load
npm run build
```

These checks do not replace testing against a real Firebase staging project. Before opening registration, deploy `firestore.rules` + `firestore.indexes.json` (`firebase deploy --only firestore`), initialize or migrate the v2 multi-collection Firestore schema, run `npm run pilot:verify` and `npm run db:backup` / `npm run db:restore`, and follow the role-by-role checklist in [docs/production-setup.md](./docs/production-setup.md).
