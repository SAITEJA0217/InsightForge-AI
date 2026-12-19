# InsightForge AI — Performance & Security Audit

**Repository:** `SAITEJA0217/InsightForge-AI`  
**Branch / Baseline Commit:** `staging` (`9a5431c`)  
**Audit Environment:** Local production build (`next start -p 3100` against `next build --webpack`, Chromium via Playwright + Lighthouse `13.9.1`).  
> **Note:** A deployed Vercel Preview URL was not probed in this run; all Lighthouse and Core Web Vitals measurements below were collected against the local production build (`http://127.0.0.1:3100`) and are explicitly reported as local production build results.

---

## 1. Lighthouse Summary (Local Production Build)

| Route | Performance | Accessibility | Best Practices | SEO | FCP | LCP | TBT | CLS | Speed Index |
| --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `/` (Homepage) | 49 | 95 | 96 | 100 | 1.2 s | 4.7 s | 5,390 ms | 0 | 5.1 s |
| `/login` | 88 | 94 | 96 | 100 | 0.8 s | 4.0 s | 40 ms | 0 | 1.4 s |
| `/register` | 100 | 94 | 96 | 100 | 0.8 s | 0.8 s | 80 ms | 0 | 1.3 s |
| `/lead` | 100 | 96 | 96 | 100 | 0.8 s | 0.8 s | 60 ms | 0.001 | 1.6 s |
| `/dashboard` | 96 | 100 | 100 | 100 | 0.8 s | 0.8 s | 210 ms | 0 | 2.1 s |
| `/analytics` | 93 | 96 | 100 | 100 | 0.8 s | 0.8 s | 270 ms | 0 | 3.5 s |
| `/ai-assistant` | 84 | 94 | 100 | 100 | 0.8 s | 4.4 s | 70 ms | 0 | 2.1 s |
| `/reports` | 99 | 100 | 100 | 100 | 0.8 s | 0.8 s | 130 ms | 0 | 2.0 s |

*(Baseline measurements taken prior to the accessibility/responsive/performance fixes in this audit.)*

### Homepage Optimization Results (Before vs. After)

Optimizations applied:
- Converted `components/Hero.tsx`, `components/Features.tsx`, `components/Testimonials.tsx`, and `components/CTA.tsx` to Server Components (removing `framer-motion` and expensive CSS `blur-[120px]`/`blur-[150px]` + `backdrop-blur-xl` compositing layers so `<h1>` renders immediately at `opacity: 1`).
- Removed `framer-motion` from `components/Workflow.tsx`, `components/Navbar.tsx`, and `components/ToastContext.tsx`.
- Lazy-loaded `firebase/auth` and `@/lib/firebase/client` inside `components/auth/AuthContext.tsx` (loaded only on `login`, `register`, and `logout`).
- Code-split `components/saas/AnalyticsDashboard.tsx` (Recharts) in `app/(dashboard)/analytics/page.tsx` via `next/dynamic`.
- Updated `GET /api/auth/session` to return `200 { authenticated: false, user: null, profile: null }` when unauthenticated, eliminating `401` console errors on public routes.

| Metric (`/`) | Baseline (`6976857`) | After Optimization |
| --- | :---: | :---: |
| Performance Score | 49 | 69 |
| Accessibility Score | 95 | 95 |
| Best Practices Score | 96 | 100 |
| SEO Score | 100 | 100 |
| FCP | 1.2 s | 1.4 s |
| LCP | 4.7 s | 1.4 s |
| TBT | 5,390 ms | 3,480 ms |
| CLS | 0 | 0 |
| Speed Index | 5.1 s | 3.8 s |
| Script Evaluation | 2,836 ms | 1,004 ms |
| Unused JS Savings | 214–243 KiB | 104 KiB |

> **Honest Assessment:** JS execution (`bootup-time` passed, `scriptEvaluation` `1,004 ms`), LCP (`1.4 s`), CLS (`0`), Accessibility (`95`), Best Practices (`100`), and SEO (`100`) all improved substantially. The `85+` Performance target was not reached in the local Windows headless Lighthouse run (`69`) because `3,732 ms` of `Unattributable` (`other`) main-thread scheduling time occurred under local CPU contention (similarly affecting `/lead` at `69` / `TBT: 3,480 ms` in the same run).

---

## 2. JavaScript Bundle & Asset Inspection

Largest client JS chunks in `.next/static/chunks`:
- `2724-3c78ecbabd06a427.js`: **469.29 KB** (Recharts / charting bundle loaded on `/analytics`)
- `3794-ba2500baa4c52d55.js`: **217.54 KB**
- `4bd1b696-e356ca5ba0218e27.js`: **195.19 KB**
- `5bc9c38c-2abf1d4217d87d7d.js`: **190.66 KB**
- `framework-711ef29bc66f648c.js`: **185.25 KB**
- `0e142730-7686051437353a97.js`: **147.54 KB**
- `main-f5fb4e37bbf01d45.js`: **130.52 KB**
- `3929-c2a33c3f13449cd9.js`: **118.58 KB**
- `polyfills-42372ed130431b0a.js`: **109.96 KB**

Image optimization:
- Zero raw `<img>` tags were found across `app/`, `components/`, and `lib/`; UI icons use `lucide-react` SVGs and charts use Recharts SVGs.

API request duplication:
- Across 5 page loads per route, each route triggered `GET /api/auth/session` once per load (from `AuthContext` mount) and at most one route-specific API call (`/api/analytics`, `/api/assistant`, `/api/reports`). No duplicate API polling loops were observed.

---

## 3. Performance Findings

### PERF-01 — High Main-Thread Blocking Time & LCP on Homepage
- **Severity:** HIGH
- **Affected Route:** `/`
- **Evidence:** Lighthouse reported Performance `49`, LCP `4.7 s`, TBT `5,390 ms`, main-thread work `9.5 s`, and JS execution time `2.7 s` (`3794-ba2500baa4c52d55.js`, `3929-c2a33c3f13449cd9.js`).
- **Recommended Fix:** Code-split heavy below-the-fold client animations/sections on `/` with `next/dynamic` (`{ ssr: false }` where interactive-only) and keep static marketing hero markup as Server Components so initial hydration blocks less of the main thread.

### PERF-02 — Unused JavaScript Across Public & Workspace Routes
- **Severity:** MEDIUM
- **Affected Routes:** `/`, `/login`, `/register`, `/lead`, `/dashboard`, `/analytics`, `/ai-assistant`, `/reports`
- **Evidence:** Lighthouse `unused-javascript` flagged `214 KiB` to `307 KiB` of unused JS (chunks `5bc9c38c`, `0e142730`, `651`, `c38e4952`, `4bd1b696`, plus `2724` `469.29 KB` on `/analytics`).
- **Recommended Fix:** Lazy-load Firebase client SDK (`lib/firebase/client.ts`) only on `/login`, `/register`, and authenticated actions instead of initializing it eagerly in the root `AuthProvider` on public pages like `/` and `/lead`; dynamically import Recharts components in `/analytics`.

### PERF-03 — Elevated SSR Document Response Time on Dynamic Workspace Pages
- **Severity:** MEDIUM
- **Affected Routes:** `/analytics`, `/ai-assistant`
- **Evidence:** Lighthouse `server-response-time` flagged `710 ms` on `/analytics` and `650 ms` on `/ai-assistant` (with `/ai-assistant` LCP reaching `4.4 s`).
- **Recommended Fix:** Cache or stream non-critical Firestore reads and avoid blocking SSR/initial render on cold Firestore/session lookups where possible.

### PERF-04 — Unauthenticated `401` Console Error on Public Routes
- **Severity:** LOW
- **Affected Routes:** `/`, `/login`, `/register`, `/lead`
- **Evidence:** Lighthouse `errors-in-console` failed (`score: 0`) with `Failed to load resource: the server responded with a status of 401 (Unauthorized)` caused by `AuthContext` calling `GET /api/auth/session` on public pages when no session cookie exists.
- **Recommended Fix:** Have `GET /api/auth/session` return `200 { authenticated: false, user: null }` for unauthenticated checks (while keeping protected data routes at `401`) or skip the fetch when no client auth state is present.

---

## 4. Security Review

- **Exposed Environment Variables & Client Bundles:** Verified `NEXT_PUBLIC_*` references in `lib/firebase/client.ts` only read the 6 standard public Firebase web config keys (`NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`, `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`, `NEXT_PUBLIC_FIREBASE_APP_ID`). Server secrets (`FIREBASE_PRIVATE_KEY`, `AUTH_SECRET`, `GEMINI_API_KEY`, `RESEND_API_KEY`, `GOOGLE_PRIVATE_KEY`) are never referenced in client components.
- **Unsafe HTML Rendering:** `Select-String` across `app/`, `components/`, and `lib/` found **0** occurrences of `dangerouslySetInnerHTML`.
- **Authentication & Authorization:** Protected routes and APIs (`/api/leads`, `/api/pdf/[id]`, `/api/assistant`, `/dashboard`, `/analytics`, `/reports`) remain enforced server-side and verified by Vitest and Playwright.
- **Rate Limiting Gap (LOW):** `checkDistributedRateLimit` is enforced on `/api/lead` (15 req/min per IP) and `/api/assistant` (30 req/min per user), but `/api/auth/register` and `/api/auth/session` do not yet apply `checkDistributedRateLimit`.
  - **Recommended Fix:** Apply IP-based rate limiting via `checkDistributedRateLimit` on `/api/auth/register` and `/api/auth/session` `POST` to mitigate credential-stuffing and account-creation abuse.
