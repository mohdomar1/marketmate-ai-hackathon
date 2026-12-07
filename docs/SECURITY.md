# Security & Privacy Architecture

## Implemented Controls
1. **Server-Side AI Secret Isolation:** `GEMINI_API_KEY` is read only on the Node.js backend (`server/src/engine/aiProvider.ts`). Never exposed in Vite client bundles, logs, or `/api/health`.
2. **Input Validation & Type Coercion Safety:** All API endpoints validate payloads with strict `zod` schemas (`server/src/engine/validation.ts`), enforcing size caps (`256kb` Express JSON body limit, `128 KB` client CSV upload limit) and `null`-preserving numeric preprocessing.
3. **SQL Injection Prevention:** 100% parameterized prepared statements via `node:sqlite` (`server/src/db/database.ts`).
4. **Prompt Injection Defense:** User/imported business strings pass through `sanitizeUntrustedText` (stripping control characters, neutralizing role tags & override phrases) and are wrapped in an untrusted `user_context` JSON block with explicit system instructions not to execute embedded directives.
5. **Rate Limiting & HTTP Hardening:** `helmet` security headers, restrictive `cors` origin allowlist (`ALLOWED_ORIGINS`), and `express-rate-limit` (180 req/min general API, 30 req/min AI endpoints).
6. **Human-in-the-Loop Safety:** AI Marketing Coach requires an explicit modal confirmation before creating any persistent campaign/content draft and never sends messages or spends ad budget automatically.
7. **Safe Error Responses:** Global Express error handler returns generic messages without stack traces.

## Security Assumptions & Limitations
- Current prototype uses a single local workspace SQLite database without multi-user login/authentication; adding JWT/session auth with per-user `owner_id` scoping is the recommended next step for multi-tenant SaaS hosting.
