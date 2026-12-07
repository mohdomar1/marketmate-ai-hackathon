# MarketMate AI — Smart Marketing Assistant for Small Businesses

> **Tagline:** Your AI Marketing Partner for Smarter Business Growth  
> **Hackathon Vertical:** Business + AI — Marketing and Web Development

MarketMate AI is a full-stack, context-aware digital marketing assistant built for local shops, cafés, restaurants, home-based businesses, and independent service providers. Rather than acting as a disconnected prompt wrapper, MarketMate AI combines a shared business context engine, deterministic financial/analytics rules, and optional server-side Google Gemini AI generation to guide small business owners from business profiling through campaign execution, profit-safe discounting, analytics tracking, and evidence-based improvements.

---

## 1. Problem Statement & Target Users

Small businesses often lack agency budgets, marketing expertise, and analytical tooling to promote their products effectively. They struggle to identify customer segments, craft platform-specific promotional copy, plan campaigns within tight budgets (e.g., ₹500–₹5,000), avoid margin-destroying discounts, and diagnose why campaigns get impressions or clicks without sales.

**Primary Users:** Local cafés, neighborhood restaurants, home-based bakeries/kitchens, boutique retail shops, and independent local service providers.

---

## 2. Coverage of All Seven Official Core Requirements

| # | Official Requirement | MarketMate AI Implementation | Application Page |
|---|---|---|---|
| 1 | Allow business owners to create a business profile | Guided 2-step onboarding + full profile & product catalog CRUD (`sellingPrice`, optional `costPrice` & margin) | `/onboarding`, `/profile` |
| 2 | Generate social media captions and promotional content | Context-aware generator for Instagram, Facebook, WhatsApp Business, Ad Headlines, Product Descriptions & Promo Announcements (edit, copy, regenerate, save) | `/content` |
| 3 | Suggest marketing campaigns based on product & audience | Intelligent Campaign Planner with deterministic channel budget allocation, tasks checklist, KPIs, and plain-language reasoning | `/campaigns` |
| 4 | Identify potential customer groups | Audience Intelligence separating **Data-Supported** segments (from recorded conversions) from clearly labeled **AI / Rule Hypotheses** | `/audience` |
| 5 | Recommend promotional offers and discounts | Deterministic unit-economics & break-even evaluator with **loss-making** / **thin-margin** warnings and missing-cost transparency | `/offers` |
| 6 | Display basic marketing performance analytics | Exact KPI dashboard (CTR, Conversion Rate, CPA, ROAS, True ROI), accessible SVG charts + data tables, date filtering, manual entry & CSV import | `/analytics` |
| 7 | Suggest improvements based on campaign results | Bottleneck analyzer (low CTR, clicks without sales, unprofitable ROAS, high CPA, low retention) with supporting evidence & uncertainty notes | `/analytics`, `/dashboard` |

**Signature Innovations:**
- **Adaptive Marketing Intelligence Engine:** Shared SQLite workspace context connects Business Profile → Products → Segments → Campaigns → Content → Offers → Analytics → Improvements.
- **Contextual AI Marketing Coach (`/coach`):** Conversational advisor grounded in live business data, offering prefilled workflow links and requiring explicit confirmation before creating persistent drafts.
- **Next Best Action Prioritization (`/dashboard`):** Transparent heuristic ranking (0–100) explained by objective alignment, urgency, financial risk, budget fit, and data readiness.

---

## 3. Technology Stack & Architecture Overview

- **Frontend:** React 19, TypeScript, Vite 6, React Router 7, Lucide Icons, custom WCAG 2.2 AA accessible SVG charts + data tables (`client/`)
- **Backend:** Node.js (v22+/v24), Express 4, Zod validation, Helmet security headers, restrictive CORS, rate limiting (`server/`)
- **Database:** Built-in SQLite (`node:sqlite` `DatabaseSync`) with WAL mode, foreign keys, indexed tables, and parameterized queries (`server/src/db/`)
- **AI Integration:** Server-side Google Gemini API (`gemini-2.5-flash` via `fetch` + `AbortController` timeout, bounded retry, structured JSON Zod validation) with automatic **Deterministic Intelligence Mode** fallback (`server/src/engine/aiProvider.ts`)
- **Testing:** Vitest, Supertest, React Testing Library + JSDOM (`tests/`)

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/DECISION-LOGIC.md](docs/DECISION-LOGIC.md) for deeper technical details.

---

## 4. AI Integration & Operating Modes

MarketMate AI never requires evaluators or small business owners to supply a paid API key to test every workflow. The current mode is always visibly badged in the UI:

1. **Live Gemini AI + Rules (`live_ai`):** Active when `GEMINI_API_KEY` is configured on the server. Creative copy, audience hypotheses, campaign phrasing, and coach explanations use Gemini while all financial math, budget splits, and KPI formulas stay 100% deterministic.
2. **Deterministic Intelligence Mode (`deterministic_fallback`):** Active automatically when `GEMINI_API_KEY` is unset, rate-limited, times out, or returns invalid JSON.
3. **Demo Sample Data (`demo_fixture`):** Clearly badged demonstration records for the three official business scenarios.

---

## 5. Local Setup, Running & Testing

### Prerequisites
- Node.js `>=22.13.0` (uses built-in `node:sqlite`)
- npm `>=10`

### Installation & Environment
```bash
git clone <your-public-repo-url>
cd marketmate-ai
npm install
cp .env.example .env   # Optional: add GEMINI_API_KEY if testing live Gemini mode
```

**Environment Variables (`.env.example`):**
- `PORT`: Backend HTTP port (default `4000`)
- `DATABASE_PATH`: SQLite database file path (default `./server/data/marketmate.db`)
- `ALLOWED_ORIGINS`: Comma-separated CORS origins (default `http://localhost:5173,http://127.0.0.1:5173`)
- `GEMINI_API_KEY`: Optional Google Gemini API key (server-side only; never exposed to browser)
- `GEMINI_MODEL`: Optional Gemini model name (default `gemini-2.5-flash`)

### Run in Development Mode
```bash
npm run dev
```
- Frontend Vite dev server: `http://localhost:5173`
- Backend API server: `http://localhost:4000` (health check: `GET /api/health`)

### Production Build & Run
```bash
npm run build
npm run start
```
Serves both the API and the compiled React SPA from `http://localhost:4000`.

### Run Automated Checks
```bash
npm run typecheck   # TypeScript verification for server & client
npm run lint        # ESLint verification
npm test            # Vitest unit, contextual intelligence, UI, and API integration tests
```

---

## 6. Accessing Demonstration Mode

Open the app at `/` (**Overview & Demo**) or use the **Active Business** selector in the top bar to switch instantly between:
- **Scenario A — Local Café:** *Brew & Bean Corner Café* (₹2,000 budget, weekday student & office footfall, includes sample low-CTR ad for improvement analysis)
- **Scenario B — Home-Based Bakery:** *Saffron Crumb Home Bakery* (₹500 micro-budget, celebration pre-orders via WhatsApp)
- **Scenario C — Clothing Store:** *KalaWeave Boutique* (₹5,000 budget, repeat purchases, includes high-click / low-conversion sample record)

You can also click **+ New Business** (`/onboarding`) to create a completely custom business from scratch, or reset demo fixtures anytime in **Settings & Help** (`/settings`).

---

## 7. Security, Accessibility & Business Documentation

- **Requirements & Traceability Matrix:** [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md)
- **Architecture & Data Flow:** [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- **Deterministic Decision Logic & Scoring:** [docs/DECISION-LOGIC.md](docs/DECISION-LOGIC.md)
- **Security & Privacy Controls:** [docs/SECURITY.md](docs/SECURITY.md)
- **Testing Strategy & Edge Cases:** [docs/TESTING.md](docs/TESTING.md)
- **Business Model, Competitors & Scalability:** [docs/BUSINESS-MODEL.md](docs/BUSINESS-MODEL.md) and `/about` page
- **Self-Evaluation & Readiness Notes:** [docs/EVALUATION.md](docs/EVALUATION.md)

---

## 8. Deployment Instructions

1. Build the unified bundle: `npm install && npm run build`.
2. Set `PORT`, `DATABASE_PATH` (on persistent disk), `ALLOWED_ORIGINS` (your production origin), and optionally `GEMINI_API_KEY` on your Node.js host (Render, Railway, Fly.io, or VPS).
3. Start command: `npm run start`.
4. Verify `GET /api/health` returns `{ "status": "ok" }`.

---

## 9. Assumptions, Known Limitations & Future Improvements

- **Assumptions:** Small business owners enter prices and unit costs manually; analytics metrics represent self-reported or CSV-imported figures rather than live ad-network webhooks.
- **Known Limitations:** Single-workspace local SQLite persistence without user login/OAuth (suitable for single-owner/demo use; multi-tenant auth is planned for SaaS launch); regional language selection passes context to copy generation rather than translating static UI chrome.
- **Future Improvements:** Native regional UI localization (Hindi, Marathi, Tamil, Kannada), Meta/Google Ads OAuth read-only sync, and multi-user authentication.

---

## 10. License

MIT License — Built for the MarketMate AI Hackathon Challenge.

## Live Deployment

- Live Website: https://marketmate-ai-hackathon-vercel-prox.vercel.app
- GitHub Repository: https://github.com/mohdomar1/marketmate-ai-hackathon
- Backend: https://marketmate-ai-hackathon.onrender.com

The application uses Vercel for public routing and Render
for the full-stack Node.js application.

The public demo operates in deterministic intelligence mode
when no Gemini API key is configured.

The demonstration database is temporary and shared.
Do not enter confidential business or customer information.
Data may reset when the backend restarts.

