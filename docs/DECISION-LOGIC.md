# Decision Logic & Scoring Rules

## 1. Financial & Offer Profitability (`server/src/engine/finance.ts`)
- **Discounted Price:** `max(0, sellingPrice - discountAmount)`
- **Cost Resolution:** Uses ONLY explicit `costPrice` or explicit `estimatedMarginPercent`. If neither is provided, cost is `null` and `safetyLevel = "insufficient_cost_data"` (never guessed as 0).
- **Safety Classification:**
  - `high_risk`: `estimatedProfitAfterDiscount <= 0` (loss-making or giveaway).
  - `caution`: post-discount margin `< 12%` or profit drops below `40%` of original unit profit.
  - `safe`: positive, sustainable margin preserved.

## 2. Marketing Analytics Formulas (`server/src/engine/analytics.ts`)
- `CTR (%) = (clicks / impressions) * 100` (returns `null` when `impressions === 0`).
- `Conversion Rate (%) = (conversions / clicks) * 100` (returns `null` when `clicks === 0`).
- `CPA = spend / conversions` (returns `null` when `conversions === 0`).
- `ROAS = revenue / spend` (returns `null` when `spend === 0`).
- `True ROI (%) = ((revenue - (spend + productCostTotal)) / (spend + productCostTotal)) * 100` (computed ONLY when `productCostTotal` is provided for all filtered records).

## 3. Performance-Based Improvements (`server/src/engine/improvements.ts`)
- **Low CTR (`impressions >= 500 && ctr < 1.2%`):** Recommends improving creative hook/value clarity in Content Studio.
- **Clicks Without Sales (`clicks >= 40 && conversionRate < 2.0%`):** Recommends checking checkout/WhatsApp ordering friction and offer attractiveness.
- **Unprofitable Spend (`roas < 1.0 || roi < 0`):** Recommends pausing broad spend, auditing offer margins, and shifting to low-cost channels.
- **High CPA (`cpa > 45% of avg order value`):** Recommends tightening local radius and bundling.
- **Low Retention (`repeatCustomerRate < 20%`):** Recommends repeat-buyer incentives.
- Every rule attaches an explicit `uncertaintyOrLimitation` noting that observational metrics do not prove sole causation.

## 4. Next Best Action Heuristic Weights (`server/src/engine/nextBestActions.ts`)
Scores range 0–100 as an operational prioritization aid (not a statistical prediction):
- Objective Alignment: 0–25
- Urgency / Bottleneck Severity: 0–25
- Financial Risk / Impact: 0–20
- Data Readiness: 0–10
- Budget Compatibility: 0–10
- Effort Ease: 0–10
