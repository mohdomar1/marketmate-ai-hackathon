import { randomUUID } from "node:crypto";
import type { AnalyticsRecord, BusinessProfile, ImprovementRecommendation } from "../types.js";
import { calculateMetrics } from "./analytics.js";

/**
 * Analyzes real/recorded campaign analytics to generate evidence-backed
 * improvement recommendations. Never claims correlation proves causation
 * and explicitly notes uncertainties/limitations.
 */
export function analyzeCampaignImprovements(
  business: BusinessProfile,
  records: AnalyticsRecord[]
): ImprovementRecommendation[] {
  const recommendations: ImprovementRecommendation[] = [];
  const currency = business.currency || "₹";

  if (records.length === 0) {
    return [
      {
        id: randomUUID(),
        campaignId: null,
        campaignName: "All Campaigns",
        observedIssue: "No campaign performance data recorded yet",
        supportingEvidence: "0 analytics records exist for this business.",
        possibleExplanation:
          "Without impressions, clicks, spend, and conversions, it is not possible to diagnose funnel bottlenecks reliably.",
        recommendedAction:
          "Run a small test campaign for 5–7 days and log impressions, clicks, spend, and orders in Marketing Analytics.",
        priority: "medium",
        expectedBenefit: "Establishes a real performance baseline so future budget decisions are evidence-based.",
        uncertaintyOrLimitation: "Baseline metrics vary widely by season, neighborhood footfall, and offer type.",
        targetPage: "/analytics",
      },
    ];
  }

  for (const record of records) {
    const m = calculateMetrics([record]);

    // 1. High impressions but low clicks -> Creative / Hook / Targeting mismatch
    if (m.impressions >= 500 && m.ctrPercent !== null && m.ctrPercent < 1.2) {
      recommendations.push({
        id: randomUUID(),
        campaignId: record.campaignId,
        campaignName: record.campaignName,
        observedIssue: `Low click-through rate (${m.ctrPercent}% CTR on ${m.impressions.toLocaleString()} impressions)`,
        supportingEvidence: `Recorded ${m.clicks} clicks from ${m.impressions} impressions (${m.ctrPercent}% CTR, below typical 1.5%+ local promo engagement).`,
        possibleExplanation:
          "The visual creative, opening headline, or audience targeting may not clearly signal relevance to viewers scrolling their feed (though seasonality or ad frequency can also contribute).",
        recommendedAction:
          "Rewrite the opening hook in AI Content Studio to highlight a concrete local benefit or product price, and narrow targeting to your core neighborhood audience.",
        priority: "high",
        expectedBenefit: "Stronger hook clarity typically increases qualified clicks without raising ad spend.",
        uncertaintyOrLimitation:
          "Observational metric only — lower CTR does not prove the creative alone caused fewer clicks; audience overlap or posting time may also play a role.",
        targetPage: "/content",
      });
    }

    // 2. High clicks but low conversions -> Landing page / Offer / Checkout / Price friction
    if (m.clicks >= 40 && m.conversionRatePercent !== null && m.conversionRatePercent < 2.0) {
      recommendations.push({
        id: randomUUID(),
        campaignId: record.campaignId,
        campaignName: record.campaignName,
        observedIssue: `Clicks are not converting into sales (${m.conversionRatePercent}% conversion rate)`,
        supportingEvidence: `${m.clicks} clicks generated only ${m.conversions} conversion(s) (${m.conversionRatePercent}% conversion rate).`,
        possibleExplanation:
          "Visitors showed initial interest by clicking, but may face friction such as unclear pricing, slow WhatsApp/checkout flow, out-of-stock items, or an uncompelling offer.",
        recommendedAction:
          "Simplify the buying step (add direct WhatsApp order link + upfront price) and test a margin-safe bundle or first-purchase bonus in Offers & Profitability.",
        priority: "high",
        expectedBenefit: "Removing purchase friction captures more value from clicks you already paid for.",
        uncertaintyOrLimitation:
          "Correlation between clicks and low conversions may also reflect accidental mobile ad clicks or walk-in sales not attributed back to this campaign.",
        targetPage: "/offers",
      });
    }

    // 3. Unprofitable campaign (ROAS < 1.0 or negative ROI)
    if ((m.roas !== null && m.roas < 1.0) || (m.roiPercent !== null && m.roiPercent < 0)) {
      recommendations.push({
        id: randomUUID(),
        campaignId: record.campaignId,
        campaignName: record.campaignName,
        observedIssue: `Campaign spend exceeds generated return (ROAS ${m.roas ?? "N/A"}x)`,
        supportingEvidence: `Spent ${currency}${m.spend} and recorded ${currency}${m.revenue} in revenue${m.roiPercent !== null ? ` (${m.roiPercent}% ROI including product cost)` : ""}.`,
        possibleExplanation:
          "Either customer acquisition cost is too high relative to basket size, or the promotional discount reduced revenue per order too aggressively.",
        recommendedAction:
          "Pause broad paid promotion for this campaign, audit unit profitability in Offers & Profitability, and shift budget toward higher-margin bundles or organic WhatsApp retention.",
        priority: "high",
        expectedBenefit: "Prevents ongoing cash loss and redirects limited marketing funds to profitable channels.",
        uncertaintyOrLimitation:
          "Short-window revenue excludes delayed walk-in purchases or future repeat orders from newly acquired customers.",
        targetPage: "/offers",
      });
    }

    // 4. High Cost Per Acquisition relative to budget / typical order value
    const avgOrderValue = m.conversions > 0 ? m.revenue / m.conversions : 0;
    if (m.cpa !== null && avgOrderValue > 0 && m.cpa > avgOrderValue * 0.45 && (m.roas === null || m.roas >= 1.0)) {
      recommendations.push({
        id: randomUUID(),
        campaignId: record.campaignId,
        campaignName: record.campaignName,
        observedIssue: `High acquisition cost (${currency}${m.cpa} CPA vs ${currency}${Math.round(avgOrderValue)} avg order value)`,
        supportingEvidence: `Cost per acquisition is ${Math.round((m.cpa / avgOrderValue) * 100)}% of average revenue per conversion.`,
        possibleExplanation:
          "Paid channel targeting may be too broad or focused on single low-priced items rather than multi-item bundles.",
        recommendedAction:
          "Tighten geographic radius around your shop, focus on your highest-margin product, and introduce a minimum-spend bundle to raise order value.",
        priority: "medium",
        expectedBenefit: "Improves net profit per acquired customer without requiring more total clicks.",
        uncertaintyOrLimitation:
          "High first-order CPA can still be acceptable if those customers return frequently without repeat ad spend.",
        targetPage: "/campaigns",
      });
    }

    // 5. Low customer retention / repeat purchases
    if (m.repeatCustomerRatePercent !== null && m.conversions >= 5 && m.repeatCustomerRatePercent < 20) {
      recommendations.push({
        id: randomUUID(),
        campaignId: record.campaignId,
        campaignName: record.campaignName,
        observedIssue: `Low repeat customer share (${m.repeatCustomerRatePercent}%)`,
        supportingEvidence: `Only ${record.repeatCustomers ?? 0} of ${m.conversions} conversions (${m.repeatCustomerRatePercent}%) came from returning buyers.`,
        possibleExplanation:
          "Campaign focus appears heavily weighted toward one-time promos without a follow-up retention mechanism.",
        recommendedAction:
          "Launch a retention-focused campaign with a 2nd-purchase perk or WhatsApp VIP list in Campaign Planner.",
        priority: "medium",
        expectedBenefit: "Increasing repeat visits stabilizes revenue and reduces dependence on paid acquisition.",
        uncertaintyOrLimitation:
          "Repeat tracking depends on manual customer identification; some returning walk-ins may not be logged.",
        targetPage: "/campaigns",
      });
    }
  }

  // If all campaigns are healthy, provide a constructive optimization recommendation
  if (recommendations.length === 0) {
    const overall = calculateMetrics(records);
    recommendations.push({
      id: randomUUID(),
      campaignId: records[0].campaignId,
      campaignName: records[0].campaignName,
      observedIssue: "Campaign fundamentals look healthy — opportunity to scale selectively",
      supportingEvidence: `Overall CTR is ${overall.ctrPercent ?? "N/A"}%, Conversion Rate is ${overall.conversionRatePercent ?? "N/A"}%, and ROAS is ${overall.roas ?? "N/A"}x across ${records.length} record(s).`,
      possibleExplanation:
        "Current messaging and offer alignment appear well-matched to your audience within the tested budget.",
      recommendedAction:
        "Duplicate your top-performing campaign angle for a secondary product or test a referral incentive to grow organically.",
      priority: "low",
      expectedBenefit: "Expands reach while keeping acquisition costs controlled.",
      uncertaintyOrLimitation:
        "Scaling spend does not guarantee linear returns; monitor CPA closely when increasing budget.",
      targetPage: "/campaigns",
    });
  }

  const priorityOrder = { high: 0, medium: 1, low: 2 };
  return recommendations.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);
}
