# Vercel Deployment Guide — InsightForge AI

## 1. Vercel Configuration (`vercel.json` & `next.config.ts`)

- **Framework**: Next.js 16.2.6 (`buildCommand: "npm run build"` -> `next build --webpack`).
- **Install Command**: `PUPPETEER_SKIP_DOWNLOAD=true npm install` (skips downloading the 150MB `puppeteer` Chromium binary during Vercel builds).
- **Serverless Function Limits (`vercel.json`)**:
  - `app/api/lead/route.ts`: `maxDuration: 60`, `memory: 1024`
  - `app/api/pdf/[id]/route.ts`: `maxDuration: 60`, `memory: 1024`
- **Externalized Server Packages (`next.config.ts`)**:
  - `serverExternalPackages: ["puppeteer", "puppeteer-core", "@sparticuz/chromium", "firebase-admin"]`

## 2. Serverless Puppeteer & Linux/Vercel PDF Testing

- On Vercel (`VERCEL=1`), AWS Lambda, or when `PUPPETEER_EXECUTABLE_PATH` is set, `resolvePuppeteerConfig()` in `lib/puppeteer.ts` selects `puppeteer-core` + `@sparticuz/chromium`.
- Locally (when those env vars are unset), `lib/puppeteer.ts` uses standard `puppeteer`.
- **Linux/Vercel PDF Testing Requirements**:
  1. Deploy to a Vercel Preview URL (Linux x64 runtime).
  2. Trigger `POST /api/lead` and verify `GET /api/pdf/<id>` returns `200 application/pdf` with a full multi-page consulting PDF (not the minimal fallback header).
  3. Confirm function memory stays under `1024 MB` and duration under `60s`.

## 3. Required Environment Variables (Names Only)

- **Auth & Admin**: `AUTH_SECRET`, `ADMIN_EMAILS`
- **AI**: `GEMINI_API_KEY`
- **Firebase Client (Public)**: `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`, `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`, `NEXT_PUBLIC_FIREBASE_APP_ID`
- **Firebase Admin (Server-Only)**: `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`
- **External Integrations**: `RESEND_API_KEY`, `GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_PRIVATE_KEY`, `GOOGLE_SHEETS_SPREADSHEET_ID`, `GOOGLE_DRIVE_FOLDER_ID`
- **Build / Serverless / Rate Limiting**: `PUPPETEER_SKIP_DOWNLOAD` (`true` on Vercel), `PUPPETEER_EXECUTABLE_PATH` (optional), `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`

## 4. Rollback Procedure

1. In Vercel Dashboard -> **Deployments**, promote the previous known-good deployment to Production (`Instant Rollback`).
2. If Firestore rules were updated, restore the previous ruleset from Git tag/commit (`git checkout <prev-commit> -- firestore.rules && firebase deploy --only firestore:rules`).

## 5. Staging Preview Deployment Workflow

1. **Branch Separation**: `staging` is the staging branch (triggers Vercel **Preview** deployments); `main` is reserved for **Production** deployments.
2. **Environment Scope**: Preview deployments read only Vercel **Preview** environment variables (pointing to `insightforge-staging`), keeping production credentials isolated.
3. **Verification Gate**: Push commits to `origin/staging`, wait for Vercel's automatic Preview build, and run live staging smoke tests against the Preview URL before merging or pushing to `main`.
