# InsightForge AI — Accessibility Audit

**Repository:** `SAITEJA0217/InsightForge-AI`  
**Branch / Baseline Commit:** `staging` (`9a5431c`)  
**Audit Method:** Lighthouse `13.9.1` Accessibility audits + Playwright DOM inspection across all 8 routes on the local production build (`http://127.0.0.1:3100`).

---

## 1. Baseline Accessibility Summary

| Route | Lighthouse A11y Score | `<html lang>` | `<h1>` Count | `<main>` Landmark | Unlabeled Inputs | Unnamed Buttons/Links | Images Missing `alt` |
| --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `/` (Homepage) | 95 | `en` | 1 | 1 | 0 | 0 | 0 |
| `/login` | 94 | `en` | 1 | 0 *(Fixed)* | 0 | 0 | 0 |
| `/register` | 94 | `en` | 1 | 0 *(Fixed)* | 0 | 0 | 0 |
| `/lead` | 96 | `en` | 1 | 1 | 0 | 0 | 0 |
| `/dashboard` | 100 | `en` | 1 | 1 | 0 | 0 | 0 |
| `/analytics` | 96 | `en` | 1 | 1 | 0 | 0 | 0 |
| `/ai-assistant` | 94 | `en` | 1 | 1 | 0 | 0 (desktop) / missing mobile label *(Fixed)* | 0 |
| `/reports` | 100 | `en` | 1 | 1 | 0 | 0 | 0 |

---

## 2. Accessibility Findings

### A11Y-01 — Missing `<main>` Landmark on `/login` and `/register`
- **Severity:** MEDIUM
- **Affected Routes:** `/login`, `/register`
- **Evidence:** Lighthouse `landmark-one-main` failed (`score: 0`) and Playwright DOM check recorded `landmarks.main: 0` on both `/login` and `/register`.
- **Recommended Fix:** Replace the outer wrapper `<div>` with `<main>` in `app/login/page.tsx` and `app/register/page.tsx`.
- **Status:** **Fixed** in `app/login/page.tsx` and `app/register/page.tsx`.

### A11Y-02 — AI Assistant Submit Button Missing Accessible Name on Mobile Viewports
- **Severity:** HIGH
- **Affected Route:** `/ai-assistant`
- **Evidence:** Lighthouse `button-name` failed (`score: 0`) on `<button type="submit" disabled="" class="px-5 py-3.5 rounded-xl ...">` in `components/saas/AIAssistantClient.tsx` because the button label `<span className="hidden sm:inline">Send</span>` is `display: none` on mobile viewports (`<640px`), leaving only an icon without `aria-label`.
- **Recommended Fix:** Add `aria-label="Send message"` to the submit `<button>` in `components/saas/AIAssistantClient.tsx`.
- **Status:** **Fixed** in `components/saas/AIAssistantClient.tsx`.

### A11Y-03 — Insufficient Color Contrast on Muted Slate Labels and Active Filter Pill
- **Severity:** MEDIUM
- **Affected Routes:** `/`, `/login`, `/register`, `/lead`, `/analytics`
- **Evidence:** Lighthouse `color-contrast` failed (`score: 0`) on:
  - `components/Navbar.tsx`: `<span class="text-[10px] font-medium tracking-widest text-slate-500 uppercase ...">` (`text-slate-500` on `bg-slate-950`).
  - Homepage cards: `<div class="text-xs text-slate-500 truncate font-medium">`.
  - `/analytics`: `<button type="button" class="... bg-sky-500 text-white ...">` (white text on `#0ea5e9` falls below 4.5:1 for normal text).
- **Recommended Fix:** Use `text-slate-400` instead of `text-slate-500` for dark-surface metadata labels, and use `bg-sky-600` (or darker) for white-text primary filter pills.
- **Status:** `components/Navbar.tsx` subtitle contrast updated (`text-slate-500` → `text-slate-400`); remaining `text-slate-500` and `bg-sky-500` contrast instances are documented for follow-up.

### A11Y-04 — Suppressed Focus Outlines in Public Navbar
- **Severity:** MEDIUM
- **Affected Routes:** `/`, `/login`, `/register`, `/lead`
- **Evidence:** `components/Navbar.tsx` used `focus:outline-none` on the brand `<Link>`, desktop nav `<Link>` items, and mobile menu toggle `<button>` without providing a `focus-visible` ring.
- **Recommended Fix:** Replace `focus:outline-none` with `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400` and add `aria-expanded={mobileMenuOpen}` on the toggle button.
- **Status:** **Fixed** in `components/Navbar.tsx`.

---

## 3. Positive Accessibility Controls Verified
- Valid `<html lang="en">` and single descriptive `<h1>` on all 8 audited routes.
- All form inputs on `/login`, `/register`, `/lead`, and `/ai-assistant` have explicit `<label htmlFor>` or `aria-label` attributes (`unlabeledInputs: 0`).
- Validation and server error banners use `role="alert"` (`app/login/page.tsx`, `app/register/page.tsx`, `app/(dashboard)/dashboard/page.tsx`, `components/saas/AIAssistantClient.tsx`).
