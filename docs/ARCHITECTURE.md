# Architecture — InsightForge AI

## Overview

InsightForge AI is a full-stack Next.js 16 (App Router) SaaS platform combining:
1. **Autonomous Lead Enrichment & Audit Pipeline** (`/lead`, `/admin`, `/preview/[id]`, `POST /api/lead`)
2. **Multi-Page Authenticated SaaS Workspace** (`/dashboard`, `/analytics`, `/ai-assistant`, `/reports`, `/reports/[id]`, `/settings`, `/profile`)

## High-Level System Architecture

```
Browser (Next.js App Router + React 19 + Recharts)
  ├── Public Routes: /, /lead, /admin, /preview/[id], /login, /register
  └── Protected Workspace Routes: /dashboard, /analytics, /ai-assistant, /reports, /reports/[id], /settings, /profile
         │
         ▼
  Next.js 16 Proxy (proxy.ts) — Optimistic session cookie check & redirect to /login
         │
         ▼
  Server Components & API Route Handlers (app/api/*)
    ├── Auth & Session (lib/auth/session.ts) — Firebase Admin session cookies + HMAC-SHA256 demo fallback
    ├── User & Lead Persistence (lib/db/*) — Firestore (when configured) + writable JSON fallback (lib/db/paths.ts)
    ├── Security Guards (lib/security/ssrf.ts, rate-limit.ts) — DNS/IP SSRF blocking + sliding-window rate limits
    ├── AI Engine (lib/gemini.ts, lib/gemini-assistant.ts) — Gemini 2.5 Flash + labeled local fallbacks
    └── Integrations (lib/scraper.ts, puppeteer.ts, resend.ts, drive.ts, sheets.ts)
```

## Authentication & Authorization

- **Client**: `components/auth/AuthContext.tsx` supports Firebase Auth (`signInWithEmailAndPassword`, `createUserWithEmailAndPassword`) when `NEXT_PUBLIC_FIREBASE_*` keys are configured, and falls back to `/api/auth/session` demo/local authentication when unconfigured.
- **Server**: `lib/auth/session.ts` verifies either Firebase Admin session cookies (`fb:...`) or HMAC-SHA256 signed tokens (`local:...`) stored in an `HttpOnly`, `SameSite=Lax` cookie (`insightforge_session`).
- **Database Rules**: `firestore.rules` enforces `request.auth != null` and user-ownership (`uid == userId` / `resource.data.userId == request.auth.uid`).

## Storage & Serverless Compatibility

- `lib/db/paths.ts` resolves `data/` when writable and automatically falls back to `os.tmpdir()/insightforge-data` on read-only serverless filesystems.
- `next.config.ts` configures `serverExternalPackages: ["puppeteer", "firebase-admin"]`.
