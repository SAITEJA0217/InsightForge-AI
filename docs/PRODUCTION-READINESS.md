# Production Readiness Report — InsightForge AI

## 1. Database & Filesystem Dependency Audit

| Component | Production Store (Configured) | Fallback / Ephemeral Store | Readiness Status |
| --- | --- | --- | --- |
| User Profiles (`lib/db/users.ts`) | Firestore `users/{uid}` | `data/users.json` (or `/tmp/insightforge-data/users.json`) | **Ready** when `FIREBASE_*` env vars are set |
| AI Chat History (`lib/db/chats.ts`) | Firestore `users/{uid}/chats/default` | `data/chats.json` (or `/tmp/insightforge-data/chats.json`) | **Ready** when `FIREBASE_*` env vars are set |
| User Leads (`lib/db/leads.ts`) | Firestore `leads/{id}` | `data/leads.json` (via `lib/storage.ts`) | **Ready** when `FIREBASE_*` env vars are set |
| Legacy Admin Leads (`lib/storage.ts`) | Local JSON (`data/leads.json` or `/tmp`) | Same | **Warning**: Legacy `/api/leads` reads local JSON; migrate `/api/leads` to Firestore + admin auth for multi-instance prod |
| Generated PDFs (`app/api/lead/route.ts`, `app/api/pdf/[id]/route.ts`) | Ephemeral disk (`data/pdfs` or `/tmp/insightforge-data/pdfs`) | Regenerated on-the-fly by `/api/pdf/[id]` | **Acceptable** with on-the-fly regeneration; object storage (GCS/S3/Firebase Storage) recommended for scale |

## 2. Deployment & Puppeteer Constraints

- **Vercel Configuration (`vercel.json`)**: `maxDuration: 60` configured for `app/api/lead/route.ts` and `app/api/pdf/[id]/route.ts`.
- **Next.js Config (`next.config.ts`)**: `serverExternalPackages: ["puppeteer", "firebase-admin"]` prevents bundler symlink/junction issues.
- **Puppeteer on Serverless**: Standard `puppeteer` bundles a ~150MB Chromium binary which may exceed Vercel's serverless function bundle limit unless `PUPPETEER_EXECUTABLE_PATH` points to an external/chromium-min layer (e.g., `@sparticuz/chromium`). `lib/puppeteer.ts` falls back to a minimal valid PDF buffer if Chromium cannot launch.
- **GitHub Actions (`.github/workflows/ci.yml`)**: Runs `npm ci`, `npx tsc --noEmit`, `npm run lint`, `npm test`, and `npm run build` on `push`/`pull_request` to `main`.

## 3. Production Environment Variable Checklist

- [ ] `AUTH_SECRET` (strong 32+ char random secret)
- [ ] `GEMINI_API_KEY` (rotated server-side key)
- [ ] `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`, `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`, `NEXT_PUBLIC_FIREBASE_APP_ID`
- [ ] `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` (rotated service account)
- [ ] `RESEND_API_KEY` (rotated)
- [ ] `GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_PRIVATE_KEY`, `GOOGLE_SHEETS_SPREADSHEET_ID`, `GOOGLE_DRIVE_FOLDER_ID` (rotated)
- [ ] `PUPPETEER_EXECUTABLE_PATH` (if deploying Puppeteer to serverless Linux)

## 4. Deployment Gate

- **Live Cloud Deployment**: **Not Executed** (no Firebase/Vercel/Resend/Gemini production credentials present in this environment). Do not mark production deployment complete until env vars are configured, `firestore.rules` are deployed, and the smoke test checklist in `docs/DEPLOYMENT.md` passes on the live URL.
