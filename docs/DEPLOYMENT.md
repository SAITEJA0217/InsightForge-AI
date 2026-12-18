# Deployment & Firebase Configuration Guide

## 1. Environment Variables
Copy `.env.example` to `.env.local` and configure:
- `AUTH_SECRET`: Strong random string for signing session cookies.
- `GEMINI_API_KEY`: Google Gemini API key (server-side only).
- `NEXT_PUBLIC_FIREBASE_*`: Firebase Web SDK config for client auth.
- `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`: Firebase Admin SDK service account for server-side token/cookie verification and Firestore access.
- `RESEND_API_KEY`, `GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_PRIVATE_KEY`, `GOOGLE_SHEETS_SPREADSHEET_ID`, `GOOGLE_DRIVE_FOLDER_ID`: Optional lead pipeline integrations.

## 2. Firebase Setup
1. Create a Firebase project and enable **Email/Password** under Authentication -> Sign-in method.
2. Create a **Cloud Firestore** database.
3. Deploy the security rules from `firestore.rules`:
   ```bash
   firebase deploy --only firestore:rules
   ```
4. Generate a Service Account key in Project Settings -> Service Accounts and set `FIREBASE_*` env vars.

## 3. Vercel Deployment
1. Connect the GitHub repository to Vercel (configured via `vercel.json`).
2. Add all production environment variables in Vercel Project Settings.
3. Deploy (`npm run build` uses `next build --webpack` with `serverExternalPackages` for `puppeteer` and `firebase-admin`).

## 4. Production Smoke Test Checklist
- [ ] `GET /` returns 200 and renders landing page.
- [ ] `GET /api/analytics` without cookie returns `401 Unauthorized`.
- [ ] `GET /dashboard` without cookie redirects to `/login`.
- [ ] Login succeeds and sets `insightforge_session` `HttpOnly` cookie.
- [ ] `/analytics` loads Recharts graphs and updates on date range change.
- [ ] `/ai-assistant` returns streamed reply with source badge.
- [ ] `/reports` lists reports and `/api/pdf/[id]` serves PDF.
- [ ] `/profile` persists display name update across reload.
