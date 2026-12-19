# InsightForge AI — Responsive Test Report

**Repository:** `SAITEJA0217/InsightForge-AI`  
**Branch / Baseline Commit:** `staging` (`9a5431c`)  
**Audit Method:** Automated Playwright viewport inspection across `360px`, `390px`, `768px`, `1024px`, and `1440px` on the local production build (`http://127.0.0.1:3100`).

---

## 1. Viewport Matrix (Baseline Measurements)

| Route | 360px Mobile | 390px Mobile | 768px Tablet | 1024px Laptop | 1440px Desktop |
| --- | --- | --- | --- | --- | --- |
| `/` (Homepage) | `360/360` (0px overflow) | `390/390` (0px overflow) | **FAIL** `1017/768` (**+249px**) | `1025/1024` (1px subpixel) | `1440/1440` (0px) |
| `/login` | `360/360` (0px overflow) | `390/390` (0px overflow) | **FAIL** `1017/768` (**+249px**) | `1025/1024` (1px subpixel) | `1440/1440` (0px) |
| `/register` | `360/360` (0px overflow) | `390/390` (0px overflow) | **FAIL** `1017/768` (**+249px**) | `1025/1024` (1px subpixel) | `1440/1440` (0px) |
| `/lead` | `360/360` (0px overflow) | `390/390` (0px overflow) | **FAIL** `1017/768` (**+249px**) | `1025/1024` (1px subpixel) | `1440/1440` (0px) |
| `/dashboard` | `360/360` (0px overflow) | `390/390` (0px overflow) | `768/768` (0px overflow) | `1024/1024` (0px overflow) | `1440/1440` (0px) |
| `/analytics` | `360/360` (0px document overflow; table scrolls inside wrapper) | `390/390` (0px document overflow; table scrolls inside wrapper) | `768/768` (0px overflow) | `1024/1024` (0px overflow) | `1440/1440` (0px) |
| `/ai-assistant` | `360/360` (0px overflow) | `390/390` (0px overflow) | `768/768` (0px overflow) | `1024/1024` (0px overflow) | `1440/1440` (0px) |
| `/reports` | `360/360` (0px overflow) | `390/390` (0px overflow) | `768/768` (0px overflow) | `1024/1024` (0px overflow) | `1440/1440` (0px) |

---

## 2. Responsive Issues & Resolutions

### RESP-01 — Public Navbar Overflows `768px` Tablet Viewport by 249px
- **Severity:** HIGH
- **Affected Routes:** `/`, `/login`, `/register`, `/lead` (all routes rendering `components/Navbar.tsx`)
- **Evidence:** At `768px` (`md`), Playwright measured `document.documentElement.scrollWidth = 1017` vs `window.innerWidth = 768` (`+249px` horizontal overflow). The overflowing element was `div.hidden.md:flex.items-center.gap-3` (`right: 1017`) in `components/Navbar.tsx` because the 4 desktop nav links + user/CTA buttons exceeded `768px`.
- **Recommended Fix:** Switch desktop nav and CTA containers in `components/Navbar.tsx` from `md:flex` to `lg:flex` (`1024px+`), and keep the mobile drawer/toggle active below `lg` (`lg:hidden`).
- **Status:** **Fixed** in `components/Navbar.tsx`.

### RESP-02 — Analytics Data Table Horizontal Scroll Container on Narrow Mobile (`360px` / `390px`)
- **Severity:** LOW
- **Affected Route:** `/analytics`
- **Evidence:** At `360px` and `390px`, `table.w-full.text-left.text-sm` had `right: 455`, but `document.documentElement.scrollWidth` remained `360` / `390` (`overflowPx: 0`) because the table sits inside an `overflow-x-auto` container.
- **Recommended Fix:** Retain `overflow-x-auto` and optionally add `min-w-[460px]` or stacked mobile card rows if single-glance mobile readability without horizontal table scrolling is desired.

### RESP-03 — Decorative Hero Blur & Carousel Dots Right-Edge Overflow on `360px` / `390px`
- **Severity:** LOW
- **Affected Route:** `/`
- **Evidence:** At `360px` and `390px`, `scrollWidth` remained `360` / `390` (`overflowPx: 0`), while Playwright detected child bounding boxes (`div.absolute.bottom-1/4...`, `right: 462`, and carousel indicator `button` elements up to `right: 446`) clipped by an `overflow-hidden` ancestor.
- **Recommended Fix:** Ensure the hero preview indicator container wraps cleanly or centers within `max-w-full` on `360px` viewports so indicator buttons are never clipped.
