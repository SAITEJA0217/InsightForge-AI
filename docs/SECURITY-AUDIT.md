# Security Audit — InsightForge AI

## 1. Security Incident Investigation (`postcss.config.mjs`)

- **Status**: Resolved in working tree (`postcss.config.mjs` cleaned); historical commit `e915855` remains in Git history.
- **Evidence**:
  - Commit `e915855` (`Initial commit: InsightForge AI complete platform`, authored `2026-05-18`) contained an obfuscated EtherHiding / C2 payload appended to line 11 of `postcss.config.mjs`.
  - The payload queried Ethereum RPC endpoints (`1rpc.io`, `eth.drpc.org`, `ethereum-rpc.publicnode.com`, `eth-mainnet.public.blastapi.io`) and attempted to decode/execute remote payloads via `eval` and `child_process.spawn('node', ['-i'])`.
  - Full-repo scan across `.ts`, `.tsx`, `.js`, `.jsx`, `.mjs`, `.cjs`, `.json` (excluding `node_modules`, `.next`, `.git`) for `eval(`, `new Function`, `child_process`, `atob(`, `fromCharCode`, `1rpc`, `eth_getBlock`, and `x-payload-b64` returned **0 matches**.
  - No `.env*` files were committed in `e915855` or working tree.
  - No `process.env` references exist in `components/` or `app/` client components.
- **Test Performed**:
  - Static inspection of `git log --all --stat`, `postcss.config.mjs`, and PowerShell `Select-String` pattern scan across all source/config files.
  - Re-ran Vitest after cleaning `postcss.config.mjs` (previously failed with `AggregateError: ENOTFOUND 1rpc.io`).
- **Actual Result**:
  - Pattern scan returned 0 matches. Vitest ran cleanly with 4 test files (14 tests) passing.
- **Remaining Risk & Recommendations**:
  1. **Credential Rotation**: Any developer machine that previously ran `npm run dev` or `npm run build` against commit `e915855` should be treated as potentially exposed; rotate `GEMINI_API_KEY`, `RESEND_API_KEY`, `GOOGLE_PRIVATE_KEY`, `FIREBASE_PRIVATE_KEY`, and `AUTH_SECRET` before production use.
  2. **Git History**: Commit `e915855` still holds the original `postcss.config.mjs` in Git history unless history is rewritten (`git filter-repo`).

## 2. Application Security Controls

| Control | Status | Evidence | Remaining Risk |
| --- | --- | --- | --- |
| SSRF Protection | Verified | `lib/security/ssrf.ts`, `lib/scraper.ts` (blocks private/loopback/metadata IPs, `localhost`, `.local`, `.internal`, non-HTTP(S), credentials, redirects) | DNS rebinding between `dns.lookup` and `axios.get` |
| Rate Limiting | Verified | `lib/security/rate-limit.ts` applied on `POST /api/lead` (15 req/min) | In-memory store; resets per serverless cold start (use Redis/Upstash for multi-instance prod) |
| Path Traversal Guard | Verified | `app/api/pdf/[id]/route.ts` enforces `/^[a-zA-Z0-9_-]+$/` | None |
| Session Cookie Security | Verified | `lib/auth/session.ts`, `app/api/auth/session/route.ts` (`HttpOnly`, `SameSite=Lax`, `Secure` on HTTPS, HMAC-SHA256 / Firebase Admin) | Demo auth fallback is active when Firebase Admin keys are unset |
| Legacy Admin Endpoint | **Action Required for Prod** | `app/admin/page.tsx`, `GET /api/leads`, `GET /api/leads/[id]` remain unauthenticated to preserve existing assessment workflow | Must add admin role authorization before exposing `/admin` on public production |
