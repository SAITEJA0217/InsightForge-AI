# Vercel Deployment Guide — InsightForge AI

## 1. Vercel Configuration (`vercel.json` & `next.config.ts`)

- **Framework**: Next.js 16.2.6 (`buildCommand: "npm run build"` -> `next build --webpack`).
- **Serverless Function Limits (`vercel.json`)**:
  - `app/api/lead/route.ts`: `maxDuration: 60`, `memory: 1024`
  - `app/api/pdf/[id]/route.ts`: `maxDuration: 60`, `memory: 1024`
- **Externalized Server Packages (`next.config.ts`)**:
  - `serverExternalPackages: ["puppeteer", "puppeteer-core", "@sparticuz/chromium", "firebase-admin"]`

## 2. Serverless Puppeteer (`lib/puppeteer.ts`)

- On Vercel (`process.env.VERCEL === '1'`), AWS Lambda, or when `PUPPETEER_EXECUTABLE_PATH` is set, `generatePdfBuffer()` launches `puppeteer-core` with `@sparticuz/chromium` (`chromium.executablePath()`, `chromium.args`).
- Locally, `generatePdfBuffer()` uses standard `puppeteer` without breaking local dev.

## 3. Required Environment Variables (Names Only)

Configure these in **Vercel Project Settings -> Environment Variables** before deploying:
- `AUTH_SECRET`
- `ADMIN_EMAILS`
- `GEMINI_API_KEY`
- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`
- `FIREBASE_PROJECT_ID`
- `FIREBASE_CLIENT_EMAIL`
- `FIREBASE_PRIVATE_KEY`
- `RESEND_API_KEY`
- `GOOGLE_SERVICE_ACCOUNT_EMAIL`
- `GOOGLE_PRIVATE_KEY`
- `GOOGLE_SHEETS_SPREADSHEET_ID`
- `GOOGLE_DRIVE_FOLDER_ID`
- Optional: `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `PUPPETEER_EXECUTABLE_PATH`

## 4. Distributed Rate Limiting

- `lib/security/rate-limit.ts` provides `checkDistributedRateLimit()`, which uses Upstash Redis REST (`UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`) across serverless instances and falls back to in-memory limiting locally.
