# Demo Script — InsightForge AI SaaS Platform

1. **Landing & Legacy Lead Funnel (`/`, `/lead`)**
   - Open `/` to show the marketing landing page and navigation to **SaaS Workspace** and **Sign In**.
   - Optionally open `/lead` to demonstrate the 7-stage autonomous lead enrichment pipeline (Zod validation -> SSRF-safe scraping -> Gemini audit -> Puppeteer PDF -> Resend email -> Google Drive & Sheets).

2. **Authentication (`/login`, `/register`)**
   - Navigate to `/dashboard` while signed out to demonstrate automatic redirect via `proxy.ts` to `/login`.
   - Click **Continue with Demo Account** (or sign in with Firebase Auth when configured) to establish a server-verified `HttpOnly` session cookie.

3. **SaaS Overview (`/dashboard`)**
   - Highlight workspace audit counts, average AI readiness score, active auth mode, and quick navigation cards.

4. **Analytics Dashboard (`/analytics`)**
   - Point out the **Demo Analytics Dataset** banner.
   - Switch date ranges (`Last 7 Days` -> `Last 30 Days` -> `Last 12 Months`) to show KPIs and Recharts graphs updating dynamically.
   - Filter by channel and search the recent activity table.

5. **AI Strategy Assistant (`/ai-assistant`)**
   - Click a suggested prompt (e.g., *"Which acquisition channel has the highest conversion rate?"*).
   - Observe streaming output and the **Gemini AI Output** / **Local Fallback Output** source badge.

6. **Reports & PDF Download (`/reports`, `/reports/[id]`)**
   - Search, sort, and filter reports, open `/reports/[id]` to inspect the full `ReportPreview` and delivery history, and download the generated PDF.

7. **Profile & Settings (`/profile`, `/settings`)**
   - Update display name/company/role on `/profile` and toggle notification preferences on `/settings`.
