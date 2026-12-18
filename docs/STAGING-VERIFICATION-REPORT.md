# Staging Verification Report & Blocker Resolution — InsightForge AI

**Verified Commit**: `dbdcb48` (`main`)

---

## 1. Exact Outstanding Requirements (Blockers)

1. **Rotated Staging/Production Credentials**: Rotate and configure `GEMINI_API_KEY`, `RESEND_API_KEY`, `GOOGLE_PRIVATE_KEY`, `FIREBASE_PRIVATE_KEY`, and `AUTH_SECRET`.
2. **Separate Staging Firebase Project**: Create/confirm a dedicated staging Firebase project (separate from production), install/authenticate `firebase` CLI, deploy `firestore.rules`, and run the idempotent lead migration.
3. **Vercel Preview/Staging Link & Env Vars**: Connect `SAITEJA0217/InsightForge-AI` to Vercel, configure staging env vars, and deploy a Preview build to verify `@sparticuz/chromium` on Linux and live external integrations.

---

## 2. Firebase Setup & Collection Structure

### Verified Files
- `firebase.json` -> `{ "firestore": { "rules": "firestore.rules" } }`
- `firestore.rules` -> Owner-only and `request.auth.token.admin == true` access; default deny on `{document=**}`.

### Firestore Collection Structure
- `users/{userId}`: User profile (`uid`, `email`, `displayName`, `companyName`, `role`, `plan`, notification flags).
- `users/{userId}/chats/{chatId}`: AI Strategy Assistant conversation history (`messages[]`).
- `leads/{leadId}`: Lead audit records (`id`, `userId`, `companyName`, `reportStatus`, `emailStatus`, `pdfArchiveStatus`, `scrapedData`, `aiAnalysis`, `pdfUrl`).

### Safe Firebase Deployment Checklist (Staging Only)
- [ ] Confirm you are targeting the **staging** project (never production): `firebase use <staging-project-id>`.
- [ ] Enable **Authentication -> Email/Password** in the staging Firebase Console.
- [ ] Deploy rules: `firebase deploy --only firestore:rules`.
- [ ] Verify rules with authenticated user and admin accounts.

---

## 3. Lead Migration Procedure (Idempotent + Dry-Run)

- Backup preserved at `data/leads.backup.json` (excluded from Git via `.gitignore` rule `data/*.backup.json`).
- **Step 1 (Dry-Run Reconciliation)**:
  ```bash
  npm run migrate:leads:dry-run
  ```
  Prints `sourceCount`, `destinationCountBefore`, `wouldImport`, and `skipped` without modifying Firestore.
- **Step 2 (Execute Migration on Confirmed Staging Project)**:
  ```bash
  npm run migrate:leads
  ```
  Skips existing document IDs to prevent duplicate imports and outputs `destinationCountAfter`.

---

## 4. Vercel Staging Setup Instructions

### Verified Configuration
- `vercel.json`: `installCommand: "PUPPETEER_SKIP_DOWNLOAD=true npm install"`, `buildCommand: "npm run build"`, `maxDuration: 60` and `memory: 1024` for `app/api/lead/route.ts` and `app/api/pdf/[id]/route.ts`.
- `next.config.ts`: `serverExternalPackages: ["puppeteer", "puppeteer-core", "@sparticuz/chromium", "firebase-admin"]`.
- `lib/puppeteer.ts`: Uses `puppeteer-core` + `@sparticuz/chromium` when `VERCEL=1`.

### Steps to Connect & Deploy Preview
1. In Vercel Dashboard, click **Add New -> Project** and import `SAITEJA0217/InsightForge-AI`.
2. Add all required staging environment variables (names in `.env.example`, including `PUPPETEER_SKIP_DOWNLOAD=true` and `ADMIN_EMAILS`).
3. Create a Preview deployment (`vercel` or push to a staging branch) — **do not promote to Production** until staging smoke tests pass.

---

## 5. Credential Rotation Checklist

- [ ] `GEMINI_API_KEY`: Revoke old key in Google AI Studio; issue new staging/prod keys.
- [ ] `RESEND_API_KEY`: Revoke old key in Resend; issue new key with verified sender domain.
- [ ] `GOOGLE_PRIVATE_KEY`: Delete old GCP Service Account key for Sheets/Drive; generate new JSON key.
- [ ] `FIREBASE_PRIVATE_KEY`: Delete old Firebase Admin Service Account key; generate new key per environment.
- [ ] `AUTH_SECRET`: Generate fresh 32+ byte secret (`openssl rand -base64 32`).

---

## 6. Staging Smoke-Test Procedure

Once the Preview URL and staging env vars are live:
1. Run `PLAYWRIGHT_BASE_URL=<staging-url> npm run test:smoke` (or run `npm run test:smoke` locally with staging `.env.local`).
2. Verify registration, login, dashboard, analytics, AI assistant (`Gemini AI Output`), `POST /api/lead` (`emailStatus: "sent"`, `pdfArchiveStatus: "archived"`), `/admin` (`403` for non-admin, `200` for admin), and `GET /api/pdf/<id>` (`200 application/pdf` rendered by `@sparticuz/chromium` on Linux).

---

## 7. Current Verification Status

- **Live Staging URL / Live Integrations / Live Migration**: **Blocked by Missing Credentials & Project Confirmation** (not executed).
- **Local Pre-Staging Readiness**: `tsc`, `eslint`, `vitest`, `next build`, and local Playwright smoke/E2E tests verified.
