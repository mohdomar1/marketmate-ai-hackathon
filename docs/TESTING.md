# Testing & Verification Guide

## Automated Test Suites
Run all tests with:
```bash
npm test
```

### Suite Coverage
1. **`tests/unit/finance-analytics.test.ts` (8 tests):**
   - Profitable vs loss-making offer profitability & break-even volume
   - Fixed discount exceeding selling price
   - Missing cost data non-fabrication guarantee (`insufficient_cost_data`)
   - Exact CTR, Conversion Rate, Engagement Rate, CPA, ROAS, True ROI
   - Zero denominators, empty datasets, and date-range filtering
2. **`tests/unit/intelligence-context.test.ts` (7 tests):**
   - Validation edge cases (empty names, negative budgets, inverted date ranges, negative metrics)
   - Prompt injection sanitization & truncation
   - Context adaptation: Café vs Clothing Store segmentation; ₹500 vs ₹5,000 budget & objective changes
   - Data-supported vs AI-hypothesis segment distinction
   - Bottleneck improvement diagnostics & Next Best Action ranking
3. **`tests/integration/api.test.ts` (4 tests):**
   - Health check & 3 seeded demo scenarios
   - Full end-to-end API flow (business → product → segments → campaign → content → safe/unsafe/no-cost offers → analytics → coach)
   - Mocked Gemini HTTP 503 failure graceful fallback to `deterministic_fallback`
   - Invalid payload (400) and missing resource (404) handling
4. **`tests/unit/ui.test.tsx` (3 tests):**
   - `AccessibleBarChart` SVG-to-table toggle for screen readers
   - `AboutPage` business model & proposed pricing disclosure
   - `ModeBadge` operating mode labels
