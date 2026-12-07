import type {
  AnalyticsRecord,
  BusinessProfile,
  Campaign,
  CustomerSegment,
  GeneratedContent,
  NextBestAction,
  Offer,
  Product,
} from "../types.js";
import { analyzeCampaignImprovements } from "./improvements.js";

/**
 * Documented Heuristic Scoring Weights (Total = 100 max):
 * - Objective Alignment: 0–25
 * - Urgency / Performance Issue Severity: 0–25
 * - Financial Risk / Impact: 0–20
 * - Data Readiness: 0–10
 * - Budget Compatibility: 0–10
 * - Ease of Execution (lower effort = higher score): 0–10
 *
 * Note: Heuristic scores are deterministic prioritization aids for UX ordering,
 * NOT statistical or scientifically validated predictions.
 */
export function computeNextBestActions(context: {
  business: BusinessProfile;
  products: Product[];
  segments: CustomerSegment[];
  campaigns: Campaign[];
  contents: GeneratedContent[];
  offers: Offer[];
  analytics: AnalyticsRecord[];
}): NextBestAction[] {
  const actions: NextBestAction[] = [];
  const { business, products, segments, campaigns, contents, offers, analytics } = context;

  // 1. Check missing product or missing cost data
  if (products.length === 0) {
    actions.push({
      id: "nba-add-product",
      title: "Add your first product or service with pricing",
      priorityScore: 92,
      priorityLevel: "high",
      whatIsRecommended: "Add at least one core product/service (and unit cost if known) in Business Profile.",
      whySuitable: "Campaigns, promotional content, and safe discount math all depend on knowing what you sell and at what price.",
      influencingInputs: [`Business profile "${business.name}" currently has 0 products`],
      nextStepLabel: "Add Product",
      targetRoute: "/profile",
      howToMeasure: "Product appears in your catalog and powers personalized campaigns and margin checks.",
      scoringBreakdown: {
        objectiveAlignment: 22,
        urgency: 25,
        financialImpactOrRisk: 18,
        dataReadiness: 10,
        budgetFit: 9,
        effortEase: 8,
      },
    });
  } else if (products.some((p) => p.costPrice === null && p.estimatedMarginPercent === null)) {
    actions.push({
      id: "nba-add-cost",
      title: "Add unit cost or margin % to protect profits",
      priorityScore: 76,
      priorityLevel: "medium",
      whatIsRecommended: "Enter approximate unit cost or profit margin for products missing cost data.",
      whySuitable: "Prevents accidentally recommending discounts that cause a loss per sale.",
      influencingInputs: ["One or more catalog products have no cost or margin data"],
      nextStepLabel: "Update Product Costs",
      targetRoute: "/profile",
      howToMeasure: "Offers & Profitability will unlock exact post-discount profit and break-even calculations.",
      scoringBreakdown: {
        objectiveAlignment: 18,
        urgency: 16,
        financialImpactOrRisk: 20,
        dataReadiness: 8,
        budgetFit: 7,
        effortEase: 7,
      },
    });
  }

  // 2. Check high-risk offers
  const riskyOffer = offers.find((o) => o.evaluation.safetyLevel === "high_risk");
  if (riskyOffer) {
    actions.push({
      id: "nba-fix-risky-offer",
      title: `Review unprofitable offer: "${riskyOffer.title}"`,
      priorityScore: 95,
      priorityLevel: "high",
      whatIsRecommended: "Replace or adjust this loss-making discount into a bundle or smaller margin-safe incentive.",
      whySuitable: `Current offer structure loses ${business.currency}${Math.abs(riskyOffer.evaluation.estimatedProfitAfterDiscount ?? 0)} per unit sold.`,
      influencingInputs: [`Offer "${riskyOffer.title}" flagged as high_risk`, `Margin check failed`],
      nextStepLabel: "Fix Offer Margin",
      targetRoute: "/offers",
      howToMeasure: "Offer safety indicator turns Green ('safe') with positive gross profit per unit.",
      scoringBreakdown: {
        objectiveAlignment: 23,
        urgency: 25,
        financialImpactOrRisk: 20,
        dataReadiness: 10,
        budgetFit: 9,
        effortEase: 8,
      },
    });
  }

  // 3. Check performance issues from recorded analytics
  const improvements = analyzeCampaignImprovements(business, analytics);
  const topHighImprovement = improvements.find((i) => i.priority === "high");
  if (topHighImprovement) {
    actions.push({
      id: "nba-fix-campaign-perf",
      title: `Fix campaign bottleneck: ${topHighImprovement.campaignName}`,
      priorityScore: 90,
      priorityLevel: "high",
      whatIsRecommended: topHighImprovement.recommendedAction,
      whySuitable: topHighImprovement.observedIssue,
      influencingInputs: [topHighImprovement.supportingEvidence],
      nextStepLabel: "Inspect Analytics & Improve",
      targetRoute: topHighImprovement.targetPage,
      howToMeasure: "Track CTR, Conversion Rate, and ROAS in your next 7-day analytics entry.",
      scoringBreakdown: {
        objectiveAlignment: 24,
        urgency: 24,
        financialImpactOrRisk: 18,
        dataReadiness: 9,
        budgetFit: 8,
        effortEase: 7,
      },
    });
  }

  // 4. Customer segmentation
  if (segments.length === 0) {
    actions.push({
      id: "nba-generate-segments",
      title: "Identify your key customer segments",
      priorityScore: 84,
      priorityLevel: "high",
      whatIsRecommended: "Generate audience segments tailored to your products and neighborhood.",
      whySuitable: `Targeting "${business.targetCustomers}" with tailored messages outperforms one-size-fits-all ads.`,
      influencingInputs: [`Target customers: ${business.targetCustomers}`, "0 segments generated"],
      nextStepLabel: "Open Audience Intelligence",
      targetRoute: "/audience",
      howToMeasure: "2–3 actionable customer segments created with channel & message recommendations.",
      scoringBreakdown: {
        objectiveAlignment: 22,
        urgency: 20,
        financialImpactOrRisk: 14,
        dataReadiness: 9,
        budgetFit: 10,
        effortEase: 9,
      },
    });
  }

  // 5. Campaign planning
  if (campaigns.length === 0 && products.length > 0) {
    actions.push({
      id: "nba-create-campaign",
      title: `Create a ${business.currency}${business.monthlyBudget} campaign for ${products[0].name}`,
      priorityScore: 86,
      priorityLevel: "high",
      whatIsRecommended: `Generate an actionable campaign plan aligned to "${business.primaryGoal.replace(/_/g, " ")}".`,
      whySuitable: `Provides a clear budget split across ${business.preferredChannels.join(", ")} and step-by-step tasks.`,
      influencingInputs: [
        `Goal: ${business.primaryGoal}`,
        `Budget: ${business.currency}${business.monthlyBudget}`,
        `Featured product: ${products[0].name}`,
      ],
      nextStepLabel: "Plan Campaign",
      targetRoute: "/campaigns",
      howToMeasure: "Campaign saved with tasks and KPIs ready for execution.",
      scoringBreakdown: {
        objectiveAlignment: 25,
        urgency: 19,
        financialImpactOrRisk: 15,
        dataReadiness: 9,
        budgetFit: 10,
        effortEase: 8,
      },
    });
  }

  // 6. Content generation
  if (contents.length === 0) {
    actions.push({
      id: "nba-generate-content",
      title: `Generate ${business.preferredChannels[0] ?? "Instagram"} promo content`,
      priorityScore: 79,
      priorityLevel: "medium",
      whatIsRecommended: "Create ready-to-post captions, WhatsApp messages, and CTAs matching your brand tone.",
      whySuitable: `Eliminates writer's block while keeping messaging tailored to ${business.name} (${business.brandTone}).`,
      influencingInputs: [`Brand tone: ${business.brandTone}`, `Preferred channel: ${business.preferredChannels[0]}`],
      nextStepLabel: "Open AI Content Studio",
      targetRoute: "/content",
      howToMeasure: "At least 2 pieces of content saved and ready to copy/publish.",
      scoringBreakdown: {
        objectiveAlignment: 20,
        urgency: 17,
        financialImpactOrRisk: 12,
        dataReadiness: 10,
        budgetFit: 10,
        effortEase: 10,
      },
    });
  }

  // 7. Missing analytics logging
  if (campaigns.length > 0 && analytics.length === 0) {
    actions.push({
      id: "nba-log-analytics",
      title: "Record initial campaign performance numbers",
      priorityScore: 74,
      priorityLevel: "medium",
      whatIsRecommended: "Enter impressions, clicks, spend, and conversions from your first campaign run.",
      whySuitable: "Unlocks automated bottleneck diagnosis and continuous improvement recommendations.",
      influencingInputs: [`${campaigns.length} campaign(s) exist`, "0 analytics records logged"],
      nextStepLabel: "Log Campaign Data",
      targetRoute: "/analytics",
      howToMeasure: "Analytics dashboard displays calculated CTR, Conversion Rate, and ROAS.",
      scoringBreakdown: {
        objectiveAlignment: 19,
        urgency: 16,
        financialImpactOrRisk: 14,
        dataReadiness: 7,
        budgetFit: 10,
        effortEase: 8,
      },
    });
  }

  return actions.sort((a, b) => b.priorityScore - a.priorityScore).slice(0, 5);
}
