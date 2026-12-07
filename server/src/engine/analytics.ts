import type { AnalyticsRecord, CalculatedMetrics } from "../types.js";

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * Computes exact marketing metrics with explicit zero-denominator and
 * missing-data safety checks. Never fabricates figures.
 */
export function calculateMetrics(records: AnalyticsRecord[]): CalculatedMetrics {
  const metricNotes: string[] = [];

  if (records.length === 0) {
    metricNotes.push("No campaign performance records exist yet for the selected filter.");
    return {
      impressions: 0,
      reach: 0,
      engagement: 0,
      clicks: 0,
      conversions: 0,
      spend: 0,
      revenue: 0,
      ctrPercent: null,
      conversionRatePercent: null,
      engagementRatePercent: null,
      cpa: null,
      roas: null,
      roiPercent: null,
      netReturnBeforeProductCost: 0,
      repeatCustomerRatePercent: null,
      metricNotes,
    };
  }

  let impressions = 0;
  let reach = 0;
  let engagement = 0;
  let clicks = 0;
  let conversions = 0;
  let spend = 0;
  let revenue = 0;
  let repeatCustomersSum = 0;
  let conversionsWithRepeatData = 0;
  let productCostSum = 0;
  let hasCompleteProductCost = true;

  for (const r of records) {
    impressions += Math.max(0, r.impressions);
    reach += Math.max(0, r.reach);
    engagement += Math.max(0, r.engagement);
    clicks += Math.max(0, r.clicks);
    conversions += Math.max(0, r.conversions);
    spend += Math.max(0, r.spend);
    revenue += Math.max(0, r.revenue);

    if (r.repeatCustomers !== null && r.repeatCustomers !== undefined) {
      repeatCustomersSum += Math.max(0, r.repeatCustomers);
      conversionsWithRepeatData += Math.max(0, r.conversions);
    }

    if (r.productCostTotal !== null && r.productCostTotal !== undefined) {
      productCostSum += Math.max(0, r.productCostTotal);
    } else {
      hasCompleteProductCost = false;
    }

    if (r.clicks > r.impressions && r.impressions > 0) {
      metricNotes.push(`Note on "${r.campaignName}": clicks (${r.clicks}) exceed impressions (${r.impressions}); verify tracking source.`);
    }
    if (r.conversions > r.clicks && r.clicks > 0) {
      metricNotes.push(`Note on "${r.campaignName}": conversions (${r.conversions}) exceed clicks (${r.clicks}) — this can happen for offline/walk-in redemptions.`);
    }
  }

  const ctrPercent = impressions > 0 ? round2((clicks / impressions) * 100) : null;
  if (impressions === 0) metricNotes.push("CTR unavailable because total impressions are 0.");

  const conversionRatePercent = clicks > 0 ? round2((conversions / clicks) * 100) : null;
  if (clicks === 0) metricNotes.push("Conversion Rate unavailable because total clicks are 0.");

  const engagementRatePercent =
    reach > 0
      ? round2((engagement / reach) * 100)
      : impressions > 0
        ? round2((engagement / impressions) * 100)
        : null;

  const cpa = conversions > 0 ? round2(spend / conversions) : null;
  if (conversions === 0 && spend > 0) {
    metricNotes.push("Cost Per Acquisition (CPA) is undefined because 0 conversions were recorded.");
  }

  const roas = spend > 0 ? round2(revenue / spend) : null;
  if (spend === 0) {
    metricNotes.push("ROAS is undefined because campaign expenditure is 0 (organic/zero-spend campaign).");
  }

  // True ROI requires both ad spend AND product cost data
  let roiPercent: number | null = null;
  if (spend > 0 && hasCompleteProductCost) {
    const totalCost = spend + productCostSum;
    roiPercent = totalCost > 0 ? round2(((revenue - totalCost) / totalCost) * 100) : null;
  } else if (spend > 0 && !hasCompleteProductCost) {
    metricNotes.push("True ROI (%) is withheld because product cost totals were not entered for all records (ROAS is shown instead).");
  }

  const repeatCustomerRatePercent =
    conversionsWithRepeatData > 0
      ? round2((repeatCustomersSum / conversionsWithRepeatData) * 100)
      : null;

  return {
    impressions,
    reach,
    engagement,
    clicks,
    conversions,
    spend: round2(spend),
    revenue: round2(revenue),
    ctrPercent,
    conversionRatePercent,
    engagementRatePercent,
    cpa,
    roas,
    roiPercent,
    netReturnBeforeProductCost: round2(revenue - spend),
    repeatCustomerRatePercent,
    metricNotes,
  };
}

export function filterAnalyticsByDateRange(
  records: AnalyticsRecord[],
  startDate?: string,
  endDate?: string
): AnalyticsRecord[] {
  return records.filter((r) => {
    if (startDate && r.dateRangeEnd < startDate) return false;
    if (endDate && r.dateRangeStart > endDate) return false;
    return true;
  });
}
