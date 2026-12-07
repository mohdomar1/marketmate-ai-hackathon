import { describe, expect, it } from "vitest";
import { evaluateOfferProfitability } from "../../server/src/engine/finance.js";
import { calculateMetrics, filterAnalyticsByDateRange } from "../../server/src/engine/analytics.js";
import type { AnalyticsRecord } from "../../server/src/types.js";

describe("Offer & Discount Profitability Engine", () => {
  it("computes exact post-discount profit and break-even for a profitable offer", () => {
    const res = evaluateOfferProfitability({
      sellingPrice: 240,
      costPrice: 95,
      estimatedMarginPercent: null,
      discountValue: 10,
      discountUnit: "percent",
      strategyType: "product_bundle",
      campaignBudget: 1000,
      currency: "₹",
    });

    expect(res.discountAmount).toBe(24);
    expect(res.discountedSellingPrice).toBe(216);
    expect(res.estimatedProductCost).toBe(95);
    expect(res.originalProfitPerUnit).toBe(145);
    expect(res.estimatedProfitAfterDiscount).toBe(121);
    expect(res.breakEvenAdditionalUnits).toBe(9); // ceil(1000 / 121)
    expect(res.safetyLevel).toBe("safe");
    expect(res.warnings).toHaveLength(0);
  });

  it("flags loss-making discounts as high_risk when cost exceeds discounted price", () => {
    const res = evaluateOfferProfitability({
      sellingPrice: 200,
      costPrice: 150,
      estimatedMarginPercent: null,
      discountValue: 35,
      discountUnit: "percent",
      strategyType: "percentage_discount",
      currency: "₹",
    });

    expect(res.discountedSellingPrice).toBe(130);
    expect(res.estimatedProfitAfterDiscount).toBe(-20);
    expect(res.safetyLevel).toBe("high_risk");
    expect(res.breakEvenAdditionalUnits).toBeNull();
    expect(res.warnings.some((w) => w.includes("Loss-making offer"))).toBe(true);
  });

  it("warns when fixed discount exceeds selling price", () => {
    const res = evaluateOfferProfitability({
      sellingPrice: 150,
      costPrice: 80,
      estimatedMarginPercent: null,
      discountValue: 200,
      discountUnit: "fixed",
      strategyType: "fixed_discount",
      currency: "₹",
    });

    expect(res.discountedSellingPrice).toBe(0);
    expect(res.safetyLevel).toBe("high_risk");
    expect(res.warnings.some((w) => w.includes("exceeds the selling price"))).toBe(true);
  });

  it("never fabricates cost data when cost and margin are missing", () => {
    const res = evaluateOfferProfitability({
      sellingPrice: 500,
      costPrice: null,
      estimatedMarginPercent: null,
      discountValue: 15,
      discountUnit: "percent",
      strategyType: "percentage_discount",
    });

    expect(res.estimatedProductCost).toBeNull();
    expect(res.estimatedProfitAfterDiscount).toBeNull();
    expect(res.safetyLevel).toBe("insufficient_cost_data");
    expect(res.missingInputs.length).toBeGreaterThan(0);
  });
});

describe("Marketing Analytics Calculator", () => {
  const baseRecord: AnalyticsRecord = {
    id: "r1",
    businessId: "b1",
    campaignId: null,
    campaignName: "Test Campaign",
    dateRangeStart: "2026-11-01",
    dateRangeEnd: "2026-11-10",
    impressions: 2000,
    reach: 1500,
    engagement: 150,
    clicks: 100,
    conversions: 10,
    spend: 500,
    revenue: 2500,
    repeatCustomers: 3,
    productCostTotal: 1000,
    isDemoData: false,
    notes: "",
    createdAt: "2026-11-11T00:00:00Z",
  };

  it("computes mathematically exact KPIs including true ROI when cost exists", () => {
    const m = calculateMetrics([baseRecord]);
    expect(m.ctrPercent).toBe(5);
    expect(m.conversionRatePercent).toBe(10);
    expect(m.engagementRatePercent).toBe(10);
    expect(m.cpa).toBe(50);
    expect(m.roas).toBe(5);
    // ROI = (2500 - (500 + 1000)) / 1500 * 100 = 66.67%
    expect(m.roiPercent).toBe(66.67);
    expect(m.repeatCustomerRatePercent).toBe(30);
  });

  it("handles zero denominators and missing product cost safely", () => {
    const zeroRec: AnalyticsRecord = {
      ...baseRecord,
      impressions: 0,
      reach: 0,
      engagement: 0,
      clicks: 0,
      conversions: 0,
      spend: 0,
      revenue: 0,
      productCostTotal: null,
    };
    const m = calculateMetrics([zeroRec]);
    expect(m.ctrPercent).toBeNull();
    expect(m.conversionRatePercent).toBeNull();
    expect(m.cpa).toBeNull();
    expect(m.roas).toBeNull();
    expect(m.roiPercent).toBeNull();
    expect(m.metricNotes.length).toBeGreaterThanOrEqual(3);
  });

  it("handles empty datasets cleanly", () => {
    const m = calculateMetrics([]);
    expect(m.impressions).toBe(0);
    expect(m.ctrPercent).toBeNull();
    expect(m.roas).toBeNull();
  });

  it("filters records by date range accurately", () => {
    const r2: AnalyticsRecord = {
      ...baseRecord,
      id: "r2",
      dateRangeStart: "2026-12-01",
      dateRangeEnd: "2026-12-07",
    };
    const decOnly = filterAnalyticsByDateRange([baseRecord, r2], "2026-12-01", "2026-12-31");
    expect(decOnly).toHaveLength(1);
    expect(decOnly[0].id).toBe("r2");
  });
});
