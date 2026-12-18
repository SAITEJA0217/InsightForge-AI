# Production Smoke Tests — InsightForge AI

## 1. Executable Suite (`tests/e2e/production-smoke.spec.ts`)

Run via:
```bash
npm run test:smoke
```

### Local & Mocked Flows (Observed Results)
1. **Registration, Login, Dashboard, Analytics, AI Assistant**: **Passed** (`4.9s`) — Registered user, verified `/dashboard`, `/analytics` `7d` filter (`$37,180`), and `/ai-assistant` `Local Fallback Output`.
2. **Lead Submission, Report Generation, Admin Auth, PDF Download**: **Passed** (`5.0s`) — Signed in as `admin@insightforge.ai`, submitted `POST /api/lead` (SSRF guard blocked `127.0.0.1` cleanly, report completed, `emailStatus: 'failed'`, `pdfArchiveStatus: 'failed'` without simulated success), verified `/admin`, and downloaded PDF (`200 application/pdf`).
3. **Mobile Responsiveness (`375x812`)**: **Passed** (`1.1s`) — Verified mobile drawer toggle and navigation.

### Live External-Service Checks (Separated)
4. **Live Gemini, Resend, and Google Drive/Sheets**: **Skipped (`BLOCKED_BY_MISSING_CREDENTIALS`)** — Live `GEMINI_API_KEY`, `RESEND_API_KEY`, and `GOOGLE_*` credentials are not configured in this environment.
