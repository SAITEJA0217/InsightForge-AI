# Security Audit — InsightForge AI

## 1. Security Incident Closure (`postcss.config.mjs`)

- **Classification**: **Verified** (working tree remediated; Git history audited)
- **Scope & History**:
  - `e915855` (`Initial commit: InsightForge AI complete platform`) is the root commit (`git rev-list --parents -n 1 e915855` shows no parent).
  - Reachable commits on `main`: `e915855`, `251cde4`, `26d4df6`. Branches: `main`, `remotes/origin/main`. Tag: `checkpoint/pre-saas-upgrade` (`e915855`).
  - `e915855:postcss.config.mjs` contained an obfuscated EtherHiding / C2 payload on line 11 querying Ethereum RPCs (`1rpc.io`, `eth.drpc.org`, `ethereum-rpc.publicnode.com`, `eth-mainnet.public.blastapi.io`) and executing remote code via `eval` and `child_process.spawn('node', ['-i'])`.
  - Full-repo scan across `.ts`, `.tsx`, `.js`, `.jsx`, `.mjs`, `.cjs`, `.json` (excluding `node_modules`, `.next`, `.git`) for `eval(`, `new Function`, `child_process`, `atob(`, `fromCharCode`, `1rpc`, `eth_getBlock`, `x-payload-b64` returned **0 matches**.
  - `.github/workflows/ci.yml`, `package.json` scripts, and `next.config.ts` were inspected and contain no suspicious commands.
- **Operational Requirement — Credential Rotation**:
  - Any machine that executed `npm run dev` or `npm run build` against `e915855` must rotate `GEMINI_API_KEY`, `RESEND_API_KEY`, `GOOGLE_PRIVATE_KEY`, `FIREBASE_PRIVATE_KEY`, and `AUTH_SECRET` before production deployment.

## 2. Authorization, Ownership & Security Controls

| Control | Classification | Evidence | Remaining Risk |
| --- | --- | --- | --- |
| Admin Authorization (`/admin`, `/api/leads`, `/api/leads/[id]`) | **Verified** | `lib/auth/session.ts` (`isAdminSession`), `proxy.ts`, `app/admin/page.tsx`, `app/api/leads/route.ts`, `app/api/leads/[id]/route.ts` | Requires `ADMIN_EMAILS` or Firebase custom claim `admin: true` in prod |
| Privilege Escalation Guard (`PATCH /api/profile`) | **Verified** | `app/api/profile/route.ts` prevents setting `role` to `'admin'` | None |
| Report & PDF Ownership (`/api/pdf/[id]`, `/preview/[id]`) | **Verified** | `app/api/pdf/[id]/route.ts`, `app/preview/[id]/page.tsx` enforce `401` unauth, `403` non-owner/non-admin, and regex `/^[a-zA-Z0-9_-]+$/` | None |
| SSRF Protection | **Verified** | `lib/security/ssrf.ts`, `lib/scraper.ts` | DNS rebinding window between lookup and fetch |
| Rate Limiting | **Partially verified** | `lib/security/rate-limit.ts` on `POST /api/lead` | In-memory bucket resets across serverless instances |
| Firestore Security Rules | **Partially verified** | `firestore.rules` enforces `request.auth != null` and owner `uid` | Not executed against a live Firestore emulator/project |
