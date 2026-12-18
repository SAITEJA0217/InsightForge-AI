# Firebase Production Setup & Lead Migration — InsightForge AI

## 1. Project & Authentication Setup
1. Create a Firebase project and enable **Authentication -> Sign-in method -> Email/Password**.
2. Register a Web App and copy public keys into `NEXT_PUBLIC_FIREBASE_*`.
3. Generate a Service Account key (**Project Settings -> Service Accounts**) and set `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY`.

## 2. Admin Role Configuration
Admin access (`/admin`, `/api/leads`, `/api/leads/[id]`) is granted server-side via:
- `ADMIN_EMAILS` (comma-separated admin emails), OR
- Firebase Auth Custom Claim `{ admin: true }`.

## 3. Firestore Storage & Failure Behavior (`lib/db/leads.ts`)
- When Firebase Admin credentials are configured, all lead reads/writes (`saveLeadForStore`, `updateLeadForStore`, `getAllLeadsForAdmin`, `getLeadByIdFromStore`, `getLeadsForUser`, `getLeadByIdForUser`) use Firestore exclusively and **never silently fall back to local JSON on Firestore failure**.
- In `NODE_ENV=production`, if Firebase Admin credentials are missing, operations throw an explicit configuration error unless `ALLOW_LOCAL_STORAGE=true` is explicitly set (for local E2E/demo evaluation only).

## 4. Safe Migration Strategy (`lib/db/migrate-leads.ts`)
1. Back up `data/leads.json` before migrating.
2. Ensure `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY` are set in the migration environment.
3. Run `migrateLocalLeadsToFirestore()` (via a one-off `tsx` / Node script).
   - **Duplicate Prevention**: Checks `db.collection('leads').doc(lead.id).get()` and skips any existing document ID (`skipped += 1`).
4. **Rollback**: Because migration only creates new documents in `leads/{id}` and does not delete `data/leads.json`, rolling back code to a prior commit leaves `data/leads.json` intact. To remove migrated records from Firestore, delete only the imported document IDs recorded in the migration log.

## 5. Safe Rule Deployment Procedure (Requires Authorization)
```bash
firebase login
firebase use <your-production-project-id>
firebase deploy --only firestore:rules
```
