import { randomUUID } from "node:crypto";
import type {
  BudgetAllocationItem,
  BusinessGoal,
  BusinessProfile,
  Campaign,
  CampaignTask,
  MarketingChannel,
  Product,
} from "../types.js";

interface CampaignPlanInput {
  business: BusinessProfile;
  product: Product | null;
  objective: BusinessGoal;
  budget: number;
  durationDays: number;
  customFocus?: string;
}

const GOAL_LABELS: Record<BusinessGoal, string> = {
  increase_sales: "Increase Direct Sales",
  attract_new_customers: "Attract New Local Customers",
  improve_retention: "Improve Customer Retention",
  promote_new_products: "Launch & Promote Featured Product",
  increase_brand_awareness: "Grow Local Brand Awareness",
  improve_repeat_purchases: "Boost Repeat Purchases",
};

function buildBudgetAllocation(
  channels: MarketingChannel[],
  budget: number,
  objective: BusinessGoal
): BudgetAllocationItem[] {
  if (budget <= 0) {
    return channels.map((ch) => ({
      channel: ch,
      amount: 0,
      percentage: Math.round(100 / channels.length),
      rationale: "Organic zero-spend execution using consistent content and direct customer outreach.",
    }));
  }

  // Deterministic weighting by channel suitability for the selected goal & budget tier
  const weights: Record<MarketingChannel, number> = {
    "WhatsApp Business":
      objective === "improve_retention" || objective === "improve_repeat_purchases" ? 45 : budget <= 1000 ? 40 : 25,
    Instagram: objective === "increase_brand_awareness" || objective === "promote_new_products" ? 40 : 30,
    Facebook: 25,
    "Google Business Profile": objective === "attract_new_customers" ? 30 : 15,
    "Local Flyers & In-Store": budget <= 1000 ? 25 : 15,
    "Email / SMS": objective === "improve_repeat_purchases" ? 30 : 15,
  };

  const selected = channels.slice(0, 3);
  const totalWeight = selected.reduce((acc, ch) => acc + (weights[ch] ?? 20), 0);

  let allocatedSum = 0;
  const items: BudgetAllocationItem[] = selected.map((ch, idx) => {
    const isLast = idx === selected.length - 1;
    const rawPct = ((weights[ch] ?? 20) / totalWeight) * 100;
    const percentage = isLast
      ? Math.max(0, 100 - selected.slice(0, -1).reduce((s, c) => s + Math.round(((weights[c] ?? 20) / totalWeight) * 100), 0))
      : Math.round(rawPct);
    const amount = isLast ? Math.max(0, Math.round((budget - allocatedSum) * 100) / 100) : Math.round((budget * (percentage / 100)) * 100) / 100;
    allocatedSum += amount;

    let rationale = "Supports balanced reach and conversion.";
    if (ch === "WhatsApp Business") {
      rationale = "Direct zero-middleman conversion with existing contacts and fast order confirmations.";
    } else if (ch === "Instagram") {
      rationale = budget <= 1000 ? "Organic reels + local hashtags with minimal paid boost." : "Targeted local radius promotion + high-intent product showcase.";
    } else if (ch === "Google Business Profile") {
      rationale = "Captures high-intent 'near me' local search traffic at low cost.";
    } else if (ch === "Local Flyers & In-Store") {
      rationale = "Low-cost physical visibility for nearby foot traffic and takeaway bags.";
    } else if (ch === "Facebook") {
      rationale = "Effective for neighborhood community groups and local family demographics.";
    } else if (ch === "Email / SMS") {
      rationale = "Low-cost reminder channel for repeat buyers and seasonal drops.";
    }

    return { channel: ch, amount, percentage, rationale };
  });

  return items;
}

export function generateDeterministicCampaign(input: CampaignPlanInput): Campaign {
  const { business, product, objective, budget, durationDays, customFocus } = input;
  const now = new Date().toISOString();
  const productLabel = product ? product.name : business.category;
  const budgetTier = budget === 0 ? "Zero-Budget Organic" : budget <= 1000 ? "Lean Micro-Budget" : budget <= 3500 ? "Focused Starter" : "Growth Multi-Channel";

  // Select optimal channels combining user preference with goal & budget intelligence
  const recommendedChannels: MarketingChannel[] = [...business.preferredChannels];
  if (budget <= 1000 && !recommendedChannels.includes("WhatsApp Business")) {
    recommendedChannels.unshift("WhatsApp Business");
  }
  if (objective === "attract_new_customers" && !recommendedChannels.includes("Google Business Profile")) {
    recommendedChannels.push("Google Business Profile");
  }
  if ((objective === "improve_retention" || objective === "improve_repeat_purchases") && !recommendedChannels.includes("WhatsApp Business")) {
    recommendedChannels.unshift("WhatsApp Business");
  }
  const finalChannels = [...new Set(recommendedChannels)].slice(0, 3);

  const allocation = buildBudgetAllocation(finalChannels, budget, objective);

  const strategyByGoal: Record<BusinessGoal, string> = {
    increase_sales: `Drive immediate orders for ${productLabel} using a margin-safe bundle or limited-time offer paired with clear pricing and fast ordering.`,
    attract_new_customers: `Focus on hyper-local discovery within 3 km of ${business.location} using visual proof, Google Maps updates, and an introductory first-visit hook.`,
    improve_retention: `Re-engage past buyers through personalized WhatsApp updates, appreciation perks, and VIP early access without heavy public discounting.`,
    promote_new_products: `Build curiosity around ${productLabel} with behind-the-scenes stories, launch-week limited availability, and customer feedback prompts.`,
    increase_brand_awareness: `Maximize neighborhood visibility through consistent short-form local storytelling, community tags, and memorable brand positioning.`,
    improve_repeat_purchases: `Increase purchase frequency with a 2nd-order incentive, curated add-ons, and scheduled reminder touchpoints.`,
  };

  const tasks: CampaignTask[] = [
    {
      id: randomUUID(),
      title: `Finalize hero offer for ${productLabel} and verify unit profit margin`,
      completed: false,
    },
    {
      id: randomUUID(),
      title: `Generate 3 platform-ready posts (${finalChannels.join(", ")}) in ${business.brandTone} tone`,
      completed: false,
    },
    {
      id: randomUUID(),
      title:
        budget > 0
          ? `Allocate ${business.currency}${budget} across ${finalChannels[0]} (${allocation[0]?.percentage ?? 100}%) and track spend daily`
          : `Schedule 4 organic posts & direct broadcast updates at zero ad spend`,
      completed: false,
    },
    {
      id: randomUUID(),
      title: `Update ${business.name} storefront / WhatsApp catalog link with clear CTA`,
      completed: false,
    },
    {
      id: randomUUID(),
      title: `Log week-1 impressions, clicks, and orders in Analytics to review improvements`,
      completed: false,
    },
  ];

  const successMetrics =
    objective === "increase_brand_awareness"
      ? ["Local Reach & Impressions", "Profile Visits / Map Clicks", "Engagement Rate (%)"]
      : objective === "improve_retention" || objective === "improve_repeat_purchases"
        ? ["Repeat Customer Rate (%)", "WhatsApp / Direct Reorders", "Return on Ad Spend (ROAS)"]
        : ["Click-Through Rate (CTR %)", "Cost Per Acquisition (CPA)", "Conversions & Net Revenue"];

  const focusNote = customFocus ? ` Focus note: ${customFocus}.` : "";

  return {
    id: randomUUID(),
    businessId: business.id,
    productId: product?.id ?? null,
    name: `${GOAL_LABELS[objective]} — ${productLabel}`,
    objective,
    targetAudience: business.targetCustomers,
    recommendedChannels: finalChannels,
    durationDays,
    totalBudget: budget,
    budgetAllocation: allocation,
    contentRecommendations: [
      `Lead with a specific benefit for ${business.targetCustomers} rather than generic slogans.`,
      `Include transparent price or starter value${product ? ` (${business.currency}${product.sellingPrice})` : ""} to pre-qualify buyers.`,
      `Use a single low-friction CTA (WhatsApp order, walk-in code, or direct link).`,
    ],
    promotionalStrategy: `${strategyByGoal[objective]}${focusNote}`,
    tasks,
    successMetrics,
    reasoning: `Selected "${budgetTier}" strategy for a ${business.category} business targeting ${business.targetCustomers} with a ${business.currency}${budget} budget over ${durationDays} days. Prioritizes ${finalChannels.join(" + ")} because ${
      budget <= 1000
        ? "smaller budgets perform best on high-intent direct channels and organic local discovery rather than broad paid ads."
        : "your budget supports combining targeted local promotion with direct conversion follow-up."
    }`,
    status: "planned",
    sourceMode: "deterministic_fallback",
    createdAt: now,
    updatedAt: now,
  };
}
