# Integration Test Report — InsightForge AI

## External Integrations Verification Matrix

| Integration | File | Test Performed | Actual Result | Live Cloud Verified? | Remaining Risk |
| --- | --- | --- | --- | --- | --- |
| Gemini AI (Lead Audit) | `lib/gemini.ts` | Inspected error handling & fallback | Uses `gemini-2.5-flash`; falls back to deterministic local generator when `GEMINI_API_KEY` is unset | **No** (no `GEMINI_API_KEY` in env) | Requires live `GEMINI_API_KEY` verification |
| Gemini AI (Assistant) | `lib/gemini-assistant.ts`, `app/api/assistant/route.ts` | Vitest (`validations-and-analytics.test.ts`), Playwright E2E | Returns `source: "fallback"` when `GEMINI_API_KEY` is unset; streams SSE responses | **No** (no `GEMINI_API_KEY` in env) | Requires live `GEMINI_API_KEY` verification |
| Resend Email | `lib/resend.ts` | Vitest (`auth-and-integrations.test.ts`) | Returns `{ success: false, message: "RESEND_API_KEY is not configured" }` (never simulates success on failure/missing key) | **No** (no `RESEND_API_KEY` in env) | Requires verified domain & live `RESEND_API_KEY` |
| Google Drive | `lib/drive.ts` | Vitest (`auth-and-integrations.test.ts`) | Returns `{ success: false, message: "Google Drive credentials are not configured" }` | **No** (no Google service account in env) | Requires live service account & folder ID |
| Google Sheets | `lib/sheets.ts` | Vitest (`auth-and-integrations.test.ts`) | Returns `{ success: false, message: "Google Sheets credentials are not configured" }` | **No** (no Google service account in env) | Requires live service account & spreadsheet ID |
| Puppeteer PDF | `lib/puppeteer.ts`, `app/api/pdf/[id]/route.ts` | Playwright E2E `GET /api/pdf/lead-1779001193304-wplvm` | Returned `200 OK` with `content-type: application/pdf` | Local cached PDF verified | Serverless Chromium requires `PUPPETEER_EXECUTABLE_PATH` |
| Firebase Auth & Firestore | `lib/firebase/*`, `lib/auth/session.ts`, `firestore.rules` | Static inspection + demo session E2E + user isolation unit/E2E tests | Demo HMAC session & user-scoped isolation passed (`401` on unauth, User B isolated from User A) | **No** (no Firebase project keys in env) | Live Firebase Auth/Firestore rules must be tested against a real Firebase project |
