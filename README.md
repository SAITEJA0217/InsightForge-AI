# InsightForge AI — Autonomous Lead Enrichment & SaaS Dashboard

**InsightForge AI** is a full-stack Next.js 16 (App Router), React 19, and TypeScript SaaS platform that combines an autonomous AI lead enrichment & website audit engine with a multi-page authenticated SaaS analytics, AI strategy assistant, and reporting workspace.

---

## Core Capabilities

### 1. Authenticated SaaS Workspace
- **Authentication (`/login`, `/register`)**: Firebase Auth + Firebase Admin SDK session cookies (`fb:...`), plus a signed-cookie Demo Session fallback (`local:...`) when Firebase keys are not configured.
- **Route & API Protection**: Next.js 16 `proxy.ts` redirects unauthenticated workspace requests, and every protected API route verifies the `HttpOnly` session cookie server-side (`401` on unauthorized access).
- **Dashboard (`/dashboard`)**: Workspace KPIs, recent audit reports, and quick navigation.
- **Analytics (`/analytics`)**: Interactive Recharts (`AreaChart`, `BarChart`), date range filters (`7d`, `30d`, `90d`, `12m`), channel breakdown, searchable activity table, and explicit demo dataset labeling.
- **AI Strategy Assistant (`/ai-assistant`)**: Server-side Gemini 2.5 Flash chat with SSE streaming, dashboard context injection, conversation history, suggested prompts, and explicit `Gemini AI Output` vs `Local Fallback Output` badges.
- **Reports (`/reports`, `/reports/[id]`)**: Search, status filtering, sorting, pagination, delivery history, and Puppeteer PDF downloads.
- **Profile & Settings (`/profile`, `/settings`)**: Zod-validated profile management and workspace notification preferences persisted in Firestore (or writable JSON fallback).

### 2. Preserved Lead Automation Pipeline (`/lead`, `/admin`, `/preview/[id]`)
1. **Zod Validation** (`lib/validations.ts`)
2. **SSRF-Protected Website Scraper** (`lib/scraper.ts`, `lib/security/ssrf.ts`)
3. **Gemini AI Audit Generation** (`lib/gemini.ts`)
4. **Puppeteer PDF Rendering** (`lib/puppeteer.ts`)
5. **Resend Email Delivery** (`lib/resend.ts`)
6. **Google Drive & Google Sheets Archival** (`lib/drive.ts`, `lib/sheets.ts`)

---

## Quick Start

```bash
npm install
cp .env.example .env.local
npm run dev
```

### Verification Commands

```bash
npx tsc --noEmit
npm run lint
npm test
npm run build
npm run test:e2e
```

---

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [UI/UX Design](docs/UI-UX-DESIGN.md)
- [API Documentation](docs/API-DOCUMENTATION.md)
- [Testing Report](docs/TESTING-REPORT.md)
- [AI Development Report](docs/AI-DEVELOPMENT-REPORT.md)
- [Project Report](docs/PROJECT-REPORT.md)
- [Demo Script](docs/DEMO-SCRIPT.md)
- [Deployment Guide](docs/DEPLOYMENT.md)
- [Final Assessment Checklist](docs/FINAL-ASSESSMENT-CHECKLIST.md)
