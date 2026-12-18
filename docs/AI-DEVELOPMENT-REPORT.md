# AI Development Report — InsightForge AI

## 1. AI Integrations

### Lead Audit Generation (`lib/gemini.ts`)
- Model: `gemini-2.5-flash` via `@google/generative-ai`.
- Synthesizes user-submitted goals/pain points with Cheerio-scraped website metadata into structured JSON (`AIAnalysis`) containing executive overview, UX/SEO analysis, automation opportunities, 3-phase roadmap, and audit scores.
- Fallback: When `GEMINI_API_KEY` is absent or the API call fails, `generateFallbackAIAnalysis` produces a deterministic structured report.

### Conversational AI Strategy Assistant (`lib/gemini-assistant.ts` & `/api/assistant`)
- Model: `gemini-2.5-flash` running strictly on the server (API key is never exposed to client bundles).
- Context Injection: Optionally injects live workspace lead audit summaries and SaaS analytics metrics into the system prompt.
- Streaming & Transparency: Supports SSE streaming (`text/event-stream`) and tags every assistant message with `source: "gemini" | "fallback"`, displayed in the UI as **Gemini AI Output** or **Local Fallback Output**.

## 2. Security & Reliability Guardrails

- **SSRF Prevention (`lib/security/ssrf.ts`)**: All target URLs are parsed, restricted to `http:`/`https:`, stripped of credentials, and DNS-resolved to block loopback (`127.0.0.0/8`, `::1`), private networks (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`), and cloud metadata IPs (`169.254.169.254`).
- **Malware Remediation**: During the repository audit, an obfuscated Ethereum-RPC C2 payload was discovered on line 11 of `postcss.config.mjs` in the initial commit and removed.
