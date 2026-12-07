# Architecture Overview

## Design Goals
1. **Context Continuity:** Every module reads and writes to a unified business workspace in SQLite rather than acting as isolated calculators.
2. **Hybrid Intelligence:** Probabilistic/creative tasks (optional Gemini API) are strictly separated from deterministic business math (pricing, margins, break-even, KPI formulas, budget splits, prioritization).
3. **Zero-Key Operability:** Works end-to-end out of the box without requiring external API keys, while supporting live Gemini API enrichment when `GEMINI_API_KEY` is configured.

## Stack Decisions & Trade-offs
- **Node.js built-in `node:sqlite` (`DatabaseSync`):** Eliminates native C++ build-toolchain failures on Windows/Linux and keeps repository + dependency footprint minimal while supporting WAL mode, foreign keys, and parameterized queries.
- **Custom Accessible SVG Charts (`AccessibleBarChart.tsx`):** Avoids heavyweight charting dependencies and provides built-in `role="img"` summaries plus one-click HTML data table toggles for screen readers.
- **Single-Origin Express Static Serving in Production:** `npm run build` compiles the Vite SPA into `client/dist/` and Express serves both `/api/*` and SPA fallback routes on a single port, simplifying deployment and avoiding CORS complexity in production.

## Data Flow
```text
React SPA (client/src)
   │  fetch("/api/...")
   ▼
Express API + Security Middleware (helmet, cors, express-rate-limit, zod)
   ├──► Deterministic Engine (finance.ts, analytics.ts, campaigns.ts, segmentation.ts, improvements.ts, nextBestActions.ts)
   ├──► Optional Gemini AI Provider (aiProvider.ts -> timeout + retry + Zod schema check -> deterministic fallback on failure)
   └──► SQLite Persistence (database.ts -> businesses, products, segments, campaigns, contents, offers, analytics)
```
