# Credential Rotation & Incident Closure — InsightForge AI

## 1. Incident Summary
- Root commit `e915855` (`SAITEJA0217/InsightForge-AI`) contained an obfuscated EtherHiding / C2 payload in `postcss.config.mjs` (line 11).
- `postcss.config.mjs` was cleaned in working commits (`251cde4`, `26d4df6`, `ebfbd0d`), and a full-repo scan confirmed 0 other suspicious files.
- Remote repository: `https://github.com/SAITEJA0217/InsightForge-AI.git` (`main` branch). No `.env*` files were ever committed.

## 2. Credential Rotation Status
- **Status**: **Required Operational Action (Pending User Execution)**
- Any credentials used on developer machines that ran `npm run dev` or `npm run build` against `e915855` must be rotated:
  1. `GEMINI_API_KEY` — Revoke old key in Google AI Studio and generate a new key.
  2. `FIREBASE_PRIVATE_KEY` — Delete old Service Account key in Firebase/GCP IAM and generate a new key.
  3. `RESEND_API_KEY` — Revoke and recreate in Resend dashboard.
  4. `GOOGLE_PRIVATE_KEY` — Rotate Google Sheets/Drive Service Account key in GCP IAM.
  5. `AUTH_SECRET` — Generate a fresh 32+ byte random secret (`openssl rand -base64 32`).
