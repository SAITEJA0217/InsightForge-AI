# API Documentation — InsightForge AI

All protected endpoints verify the `insightforge_session` HttpOnly cookie via `getServerSession()` and return `401 Unauthorized` when unauthenticated.

## Authentication & Profile

### `GET /api/auth/session`
Returns `{ authenticated, user, profile }` or `401`.

### `POST /api/auth/session`
Creates an `HttpOnly` session cookie from either `{ idToken }` (Firebase) or `{ email, password, mode: "demo" }`.

### `DELETE /api/auth/session`
Clears the session cookie.

### `POST /api/auth/register`
Validates `{ displayName, email, password, companyName }` with `registerSchema` and creates the user profile + session cookie.

### `GET /api/profile` & `PATCH /api/profile`
- `GET`: Returns authenticated user's profile (`401` if unauthenticated).
- `PATCH`: Validates `{ displayName, companyName, role, notificationsEnabled, weeklyDigestEnabled }` with `profileUpdateSchema` and persists to Firestore or local fallback.

## SaaS Workspace Endpoints

### `GET /api/analytics?range=30d&search=&channel=all`
- Auth required (`401` if unauthenticated).
- Validates query parameters with `analyticsQuerySchema`.
- Returns `{ success: true, snapshot }` with `isDemo: true`, KPIs, `revenueSeries`, `channelBreakdown`, and `recentActivity`.

### `GET /api/assistant`, `POST /api/assistant`, `DELETE /api/assistant`
- Auth required (`401` if unauthenticated).
- `GET`: Returns persisted conversation history (`messages`).
- `POST`: Validates `{ message, includeContext, stream }` with `assistantMessageSchema`. Supports `text/event-stream` SSE streaming or JSON response, tagging each reply with `source: "gemini" | "fallback"`.
- `DELETE`: Clears the user's conversation history.

### `GET /api/reports?search=&status=all&sortBy=timestamp&sortOrder=desc&page=1&pageSize=6`
- Auth required (`401` if unauthenticated).
- Returns user-scoped paginated reports and `{ page, pageSize, total, totalPages }`.

## Lead Enrichment Endpoints (Preserved)

### `POST /api/lead`
Rate-limited (`15 req/min`), Zod-validated (`leadFormSchema`), SSRF-guarded website scrape, Gemini AI audit, Puppeteer PDF generation, Resend email, Google Drive & Sheets archival.

### `GET /api/leads`, `GET /api/leads/[id]`, `GET /api/pdf/[id]`
Preserved for `/admin` and `/preview/[id]`. `/api/pdf/[id]` validates `id` against `/^[a-zA-Z0-9_-]+$/` to prevent path traversal.
