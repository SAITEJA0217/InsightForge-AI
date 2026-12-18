# Production Readiness Report — InsightForge AI

## 1. Readiness Classification

| Area | Classification | Evidence | Remaining Blocker / Risk |
| --- | --- | --- | --- |
| Admin & SaaS Authorization | **Verified** | `/admin`, `/api/leads`, `/api/pdf/[id]`, `/preview/[id]`, `/api/analytics`, `/api/assistant`, `/api/reports`, `/api/profile` all enforce server-side auth & ownership/admin checks | Configure `ADMIN_EMAILS` or Firebase `admin: true` claims in prod |
| Firestore Persistence | **Blocked by missing credentials** | `lib/db/users.ts`, `lib/db/leads.ts`, `lib/db/chats.ts`, `firestore.rules` implemented | Live Firebase Admin credentials not configured in this environment |
| Legacy Admin Storage (`lib/storage.ts`) | **Partially verified** | Uses writable `data/leads.json` or `/tmp` fallback | For multi-instance serverless prod, migrate `GET /api/leads` to query Firestore `leads` directly |
| PDF Generation (`lib/puppeteer.ts`) | **Partially verified** | `vercel.json` sets `maxDuration: 60`; `next.config.ts` externalizes `puppeteer` | Serverless Linux deployments require `PUPPETEER_EXECUTABLE_PATH` (e.g., `@sparticuz/chromium`) |
| CI/CD Pipeline | **Verified** | `.github/workflows/ci.yml`, `vercel.json`, `.env.example` | Not yet triggered on GitHub remote |
| Live Cloud Deployment | **Not verified** | No Vercel/Firebase deployment executed | Blocked until production env vars & rotated credentials are set |

## 2. Production Environment Variable Checklist

- [ ] `AUTH_SECRET` (32+ char random secret)
- [ ] `ADMIN_EMAILS` (comma-separated admin emails)
- [ ] `GEMINI_API_KEY` (rotated)
- [ ] `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`, `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`, `NEXT_PUBLIC_FIREBASE_APP_ID`
- [ ] `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` (rotated)
- [ ] `RESEND_API_KEY` (rotated)
- [ ] `GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_PRIVATE_KEY`, `GOOGLE_SHEETS_SPREADSHEET_ID`, `GOOGLE_DRIVE_FOLDER_ID` (rotated)
- [ ] `PUPPETEER_EXECUTABLE_PATH` (for serverless Chromium)

## 3. Go / No-Go Recommendation

**NO-GO for immediate public deployment** until:
1. Production Firebase, Gemini, Resend, and Google credentials are rotated and configured in Vercel/hosting env vars.
2. `firestore.rules` is deployed and verified against the live Firebase project.
3. `PUPPETEER_EXECUTABLE_PATH` (or `@sparticuz/chromium`) is configured if PDF generation is required on serverless.
