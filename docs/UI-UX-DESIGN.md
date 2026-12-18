# UI / UX Design — InsightForge AI

## Design System

- **Theme**: Dark-mode SaaS palette (`bg-slate-950`, `bg-slate-900/60`, `border-slate-800/80`) with `sky-400`/`indigo-500` primary accents and `emerald-400`/`amber-400`/`rose-400` semantic status colors.
- **Typography**: `Inter` (body) and `Outfit` (headings) via `next/font/google`.
- **Layout Architecture**:
  - Public/Marketing routes retain the top `Navbar` and `Footer`.
  - Authenticated workspace routes (`app/(dashboard)/layout.tsx`) render `DashboardShell` with a collapsible mobile drawer, fixed desktop sidebar, active route highlighting, session mode indicator, and quick "New AI Audit" CTA.

## Key User Flows

1. **Authentication (`/login`, `/register`)**: Zod-validated forms, inline error alerts, and a clearly labeled Demo Account option when Firebase client keys are absent.
2. **SaaS Analytics (`/analytics`)**: Interactive Recharts (`AreaChart` for revenue trajectory, `BarChart` for channel breakdown), date range pills (`7d`, `30d`, `90d`, `12m`), channel filter, searchable activity table, and explicit "Demo Analytics Dataset" notice.
3. **AI Assistant (`/ai-assistant`)**: Streaming SSE responses, suggested prompt chips, optional dashboard context injection, conversation persistence, and `Gemini AI Output` vs `Local Fallback Output` badges.
4. **Reports (`/reports`, `/reports/[id]`)**: Search, status filter, sort by date/company/score, pagination, full `ReportPreview` view, delivery timeline badges, and Puppeteer PDF download.
5. **Accessibility**: Semantic `<main>`, `<nav>`, `<header>`, `<aside>`, `aria-label` on icon-only controls, `role="alert"` on error banners, and keyboard-focusable form controls.
