import type { OfferEvaluation, OfferStrategyType } from "../types.js";

export interface OfferEvaluationInput {
  sellingPrice: number;
  costPrice: number | null;
  estimatedMarginPercent: number | null;
  discountValue: number;
  discountUnit: "percent" | "fixed";
  strategyType: OfferStrategyType;
  campaignBudget?: number;
  currency?: string;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * Deterministic financial evaluation for promotional offers and discounts.
 * Never fabricates missing cost or margin data; transparently lists assumptions
 * and missing inputs when cost data is unavailable.
 */
export function evaluateOfferProfitability(input: OfferEvaluationInput): OfferEvaluation {
  const currency = input.currency ?? "₹";
  const warnings: string[] = [];
  const assumptions: string[] = [];
  const missingInputs: string[] = [];

  const originalSellingPrice = round2(input.sellingPrice);
  if (originalSellingPrice <= 0) {
    throw new Error("Original selling price must be greater than zero.");
  }
  if (input.discountValue < 0) {
    throw new Error("Discount value cannot be negative.");
  }

  let discountAmount = 0;
  if (input.discountUnit === "percent") {
    if (input.discountValue > 100) {
      warnings.push("Percentage discount exceeds 100%, which would result in a negative selling price.");
    }
    discountAmount = round2((originalSellingPrice * Math.min(input.discountValue, 100)) / 100);
  } else {
    discountAmount = round2(input.discountValue);
    if (discountAmount > originalSellingPrice) {
      warnings.push(
        `Fixed discount (${currency}${discountAmount}) exceeds the selling price (${currency}${originalSellingPrice}).`
      );
    }
  }

  const discountedSellingPrice = round2(Math.max(0, originalSellingPrice - discountAmount));

  // Determine cost ONLY from explicit user-provided cost or explicit margin %
  let estimatedProductCost: number | null = null;
  if (input.costPrice !== null && input.costPrice !== undefined) {
    estimatedProductCost = round2(input.costPrice);
    assumptions.push(`Using user-provided unit cost of ${currency}${estimatedProductCost}.`);
  } else if (input.estimatedMarginPercent !== null && input.estimatedMarginPercent !== undefined) {
    estimatedProductCost = round2(originalSellingPrice * (1 - input.estimatedMarginPercent / 100));
    assumptions.push(
      `Estimated unit cost (${currency}${estimatedProductCost}) derived from user-provided ${input.estimatedMarginPercent}% profit margin.`
    );
  } else {
    missingInputs.push("Product unit cost or approximate profit margin (%)");
    assumptions.push(
      "Product cost was not provided. Profit after discount cannot be computed without fabricating cost data."
    );
  }

  if (discountedSellingPrice === 0) {
    warnings.push("Discount reduces selling price to zero (100% giveaway). Only use for controlled sampling.");
  }

  if (estimatedProductCost === null) {
    return {
      originalSellingPrice,
      discountAmount,
      discountedSellingPrice,
      estimatedProductCost: null,
      originalProfitPerUnit: null,
      estimatedProfitAfterDiscount: null,
      profitMarginAfterDiscountPercent: null,
      breakEvenAdditionalUnits: null,
      breakEvenRevenueNeeded: null,
      safetyLevel: "insufficient_cost_data",
      warnings,
      assumptions,
      missingInputs,
    };
  }

  const originalProfitPerUnit = round2(originalSellingPrice - estimatedProductCost);
  const estimatedProfitAfterDiscount = round2(discountedSellingPrice - estimatedProductCost);
  const profitMarginAfterDiscountPercent =
    discountedSellingPrice > 0
      ? round2((estimatedProfitAfterDiscount / discountedSellingPrice) * 100)
      : -100;

  let breakEvenAdditionalUnits: number | null = null;
  let breakEvenRevenueNeeded: number | null = null;

  const campaignBudget = input.campaignBudget ?? 0;
  if (estimatedProfitAfterDiscount > 0) {
    if (campaignBudget > 0) {
      breakEvenAdditionalUnits = Math.ceil(campaignBudget / estimatedProfitAfterDiscount);
      breakEvenRevenueNeeded = round2(breakEvenAdditionalUnits * discountedSellingPrice);
      assumptions.push(
        `Break-even calculated against ${currency}${campaignBudget} campaign spend (${breakEvenAdditionalUnits} discounted units needed to cover ad/promo spend).`
      );
    } else if (originalProfitPerUnit > 0 && discountAmount > 0) {
      // Units required at discounted profit to match profit of 10 full-price baseline units
      const baselineProfitFor10 = originalProfitPerUnit * 10;
      const unitsToMatch = Math.ceil(baselineProfitFor10 / estimatedProfitAfterDiscount);
      breakEvenAdditionalUnits = Math.max(0, unitsToMatch - 10);
      breakEvenRevenueNeeded = round2(unitsToMatch * discountedSellingPrice);
      assumptions.push(
        `Assuming a 10-unit baseline without discount, you need +${breakEvenAdditionalUnits} extra units (${unitsToMatch} total) to match the same total gross profit.`
      );
    }
  } else {
    warnings.push(
      "Break-even volume cannot be reached because each discounted unit generates zero or negative gross profit."
    );
  }

  let safetyLevel: OfferEvaluation["safetyLevel"] = "safe";
  if (estimatedProfitAfterDiscount <= 0) {
    safetyLevel = "high_risk";
    warnings.push(
      `Loss-making offer: Discounted price (${currency}${discountedSellingPrice}) is at or below product cost (${currency}${estimatedProductCost}), losing ${currency}${Math.abs(estimatedProfitAfterDiscount)} per unit.`
    );
  } else if (profitMarginAfterDiscountPercent < 12 || (originalProfitPerUnit > 0 && estimatedProfitAfterDiscount < originalProfitPerUnit * 0.4)) {
    safetyLevel = "caution";
    warnings.push(
      `Thin margin warning: Profit drops from ${currency}${originalProfitPerUnit} to ${currency}${estimatedProfitAfterDiscount} per unit (${profitMarginAfterDiscountPercent}% margin). Consider a bundle or minimum-order threshold instead.`
    );
  }

  if (input.strategyType === "product_bundle" && safetyLevel === "caution") {
    assumptions.push("Bundling with a high-margin add-on can restore overall basket margin.");
  }

  return {
    originalSellingPrice,
    discountAmount,
    discountedSellingPrice,
    estimatedProductCost,
    originalProfitPerUnit,
    estimatedProfitAfterDiscount,
    profitMarginAfterDiscountPercent,
    breakEvenAdditionalUnits,
    breakEvenRevenueNeeded,
    safetyLevel,
    warnings,
    assumptions,
    missingInputs,
  };
}
