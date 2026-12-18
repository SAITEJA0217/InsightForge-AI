# Integration Test Report — InsightForge AI

Every external integration now uses `lib/integrations/status.ts` (`real_success`, `missing_credentials`, `auth_failure`, `network_api_failure`, `local_fallback`) and never returns `success: true` when credentials are missing or an API call fails.

| Integration | Classification | Test Performed | Actual Result |
| --- | --- | --- | --- |
| Gemini AI (`lib/gemini.ts`, `lib/gemini-assistant.ts`) | **Blocked by missing credentials** (Fallback **Verified**) | Vitest `validations-and-analytics.test.ts`, Playwright `/ai-assistant` | Returns `source: "fallback"` when `GEMINI_API_KEY` is unset; live Gemini API not tested |
| Firebase Auth & Firestore (`lib/firebase/*`, `lib/auth/session.ts`) | **Blocked by missing credentials** (Demo/HMAC session & isolation **Verified**) | Vitest `auth-and-integrations.test.ts`, Playwright E2E | Unauth `401`, non-admin `403`, admin `200`, cross-user isolation verified in local/demo mode; live Firebase not tested |
| Resend (`lib/resend.ts`) | **Blocked by missing credentials** (Failure handling **Verified**) | Vitest `auth-and-integrations.test.ts` | Returns `{ success: false, status: "missing_credentials" }`; `classifyIntegrationError` verified for `auth_failure` & `network_api_failure` |
| Google Drive (`lib/drive.ts`) | **Blocked by missing credentials** (Failure handling **Verified**) | Vitest `auth-and-integrations.test.ts` | Returns `{ success: false, status: "missing_credentials" }` |
| Google Sheets (`lib/sheets.ts`) | **Blocked by missing credentials** (Failure handling **Verified**) | Vitest `auth-and-integrations.test.ts` | Returns `{ success: false, status: "missing_credentials" }` |
| Puppeteer / PDF Serving (`lib/puppeteer.ts`, `app/api/pdf/[id]/route.ts`) | **Partially verified** | Playwright E2E authenticated `GET /api/pdf/lead-1779001193304-wplvm` | Returned `200` with `application/pdf` (unauth `401` also verified) |
