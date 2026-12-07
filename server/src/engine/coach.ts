import type {
  AnalyticsRecord,
  BusinessProfile,
  Campaign,
  CoachActionSuggestion,
  CoachReply,
  CustomerSegment,
  GeneratedContent,
  Offer,
  Product,
} from "../types.js";
import { calculateMetrics } from "./analytics.js";
import { evaluateOfferProfitability } from "./finance.js";
import { analyzeCampaignImprovements } from "./improvements.js";
import { computeNextBestActions } from "./nextBestActions.js";

export interface CoachContext {
  business: BusinessProfile;
  products: Product[];
  segments: CustomerSegment[];
  campaigns: Campaign[];
  contents: GeneratedContent[];
  offers: Offer[];
  analytics: AnalyticsRecord[];
}

export function generateDeterministicCoachReply(
  question: string,
  ctx: CoachContext
): CoachReply {
  const q = question.toLowerCase();
  const { business, products, segments, campaigns, offers, analytics } = ctx;
  const currency = business.currency || "₹";
  const topProduct = products.find((p) => p.isFeatured) ?? products[0] ?? null;
  const metrics = calculateMetrics(analytics);
  const improvements = analyzeCampaignImprovements(business, analytics);
  const nextActions = computeNextBestActions(ctx);

  const influencingContext: string[] = [
    `Business: ${business.name} (${business.category}, ${business.location})`,
    `Monthly Budget: ${currency}${business.monthlyBudget}`,
    `Goal: ${business.primaryGoal.replace(/_/g, " ")}`,
    `Products: ${products.length} (${topProduct ? `featured: ${topProduct.name} @ ${currency}${topProduct.sellingPrice}` : "none added yet"})`,
  ];

  if (analytics.length > 0) {
    influencingContext.push(
      `Recorded Analytics: ${analytics.length} record(s), CTR ${metrics.ctrPercent ?? "N/A"}%, Conv Rate ${metrics.conversionRatePercent ?? "N/A"}%, ROAS ${metrics.roas ?? "N/A"}x`
    );
  }

  const suggestedActions: CoachActionSuggestion[] = [];
  let answer = "";
  let reasoningSummary = "";
  let howToMeasure = "Track impressions, clicks, spend, and orders over 7 days in Marketing Analytics.";

  // Detect budget mention in question (e.g. "only have ₹500" or "budget 500")
  const budgetMatch = question.match(/(?:₹|\$|rs\.?\s*)?(\d{2,6})/i);
  const mentionedBudget = budgetMatch ? Number(budgetMatch[1]) : null;

  if (q.includes("click") && (q.includes("no sale") || q.includes("conversion") || q.includes("not buying"))) {
    const convIssue = improvements.find((i) => i.observedIssue.toLowerCase().includes("conversion"));
    answer = convIssue
      ? `For ${business.name}, your analytics confirm this exact pattern on "${convIssue.campaignName}": ${convIssue.supportingEvidence}\n\nWhat to fix first:\n1. Check buying friction — add upfront pricing (${topProduct ? `${currency}${topProduct.sellingPrice}` : "clear starter prices"}) and a 1-tap WhatsApp order link.\n2. Audit your offer value in Offers & Profitability so customers have a clear reason to act now.\n3. Verify that the audience clicking matches "${business.targetCustomers}".`
      : `When ads or posts get clicks without sales for a ${business.category} business, interest is there — friction happens after the click.\n\nChecklist for ${business.name}:\n1. State product price (${topProduct ? `${currency}${topProduct.sellingPrice} for ${topProduct.name}` : "clear price"}) directly in the caption so window-shoppers don't bounce.\n2. Make ordering effortless via ${business.preferredChannels.includes("WhatsApp Business") ? "WhatsApp direct reply" : business.preferredChannels[0]}.\n3. Test a margin-safe bundle or first-visit bonus instead of a generic link.`;
    reasoningSummary = "Diagnosed post-click drop-off using your analytics funnel and channel setup.";
    howToMeasure = "Compare Conversion Rate (%) before and after simplifying the ordering step (target +1–2 percentage points).";
    suggestedActions.push(
      { label: "Review Bottlenecks in Analytics", route: "/analytics", requiresConfirmation: false, actionType: "navigate" },
      { label: "Check Offer Margin Safety", route: "/offers", requiresConfirmation: false, actionType: "navigate" }
    );
  } else if (q.includes("offer") || q.includes("discount") || q.includes("losing money") || q.includes("margin") || q.includes("profit")) {
    if (topProduct && (topProduct.costPrice !== null || topProduct.estimatedMarginPercent !== null)) {
      const safe10 = evaluateOfferProfitability({
        sellingPrice: topProduct.sellingPrice,
        costPrice: topProduct.costPrice,
        estimatedMarginPercent: topProduct.estimatedMarginPercent,
        discountValue: 10,
        discountUnit: "percent",
        strategyType: "product_bundle",
        campaignBudget: business.monthlyBudget,
        currency,
      });
      answer = `Based on "${topProduct.name}" (${currency}${topProduct.sellingPrice} selling price, ${
        safe10.estimatedProductCost !== null ? `${currency}${safe10.estimatedProductCost} cost` : "margin provided"
      }):\n\n• A 10% discount leaves ${currency}${safe10.estimatedProfitAfterDiscount} gross profit per unit (${safe10.profitMarginAfterDiscountPercent}% margin) — status: ${safe10.safetyLevel.toUpperCase()}.\n• Better than flat discounting: bundle "${topProduct.name}" with a low-cost add-on or require a minimum basket size to protect your ${currency}${safe10.originalProfitPerUnit} unit profit.`;
      if (offers.some((o) => o.evaluation.safetyLevel === "high_risk")) {
        answer += `\n\nAlert: You currently have a high-risk offer saved that loses money per unit — review it before promoting.`;
      }
    } else {
      answer = `To recommend a discount for ${business.name} without risking a loss, I need the unit cost or approximate profit margin (%) for ${topProduct ? topProduct.name : "your products"}.\n\nSafe default rule while cost is unknown: avoid flat >15% discounts and instead use value-add bundles, free add-ons on minimum spend, or a 2nd-visit loyalty perk.`;
    }
    reasoningSummary = "Used deterministic unit-economics checks from your product catalog so no fabricated cost assumptions are made.";
    howToMeasure = "Verify post-discount unit profit remains positive and track total basket revenue in Offers & Profitability.";
    suggestedActions.push({ label: "Test Offer in Profitability Calculator", route: "/offers", requiresConfirmation: false, actionType: "navigate" });
  } else if (q.includes("whatsapp") || q.includes("caption") || q.includes("post") || q.includes("content") || q.includes("write")) {
    const targetPlatform = q.includes("whatsapp") ? "WhatsApp Business" : q.includes("facebook") ? "Facebook" : "Instagram";
    answer = `Here is a tailored draft direction for ${business.name} on ${targetPlatform}:\n\n• Product spotlight: ${topProduct ? `${topProduct.name} (${currency}${topProduct.sellingPrice})` : business.category}\n• Audience angle: Speak directly to ${business.targetCustomers} in ${business.location}.\n• Tone: ${business.brandTone} (${business.preferredLanguage}).\n\nWould you like me to create and save this ${targetPlatform} content draft into your Content Studio? (Requires your confirmation before saving.)`;
    reasoningSummary = `Matched your request to ${business.name}'s brand tone (${business.brandTone}) and featured product.`;
    suggestedActions.push({
      label: `Create ${targetPlatform} Draft (Confirm)`,
      route: "/content",
      requiresConfirmation: true,
      actionType: "create_content_draft",
      prefill: {
        platform: targetPlatform,
        productId: topProduct?.id ?? null,
        objective: business.primaryGoal,
      },
    });
  } else if (q.includes("segment") || q.includes("customer group") || q.includes("who should i target") || q.includes("audience")) {
    if (segments.length > 0) {
      const lines = segments
        .slice(0, 3)
        .map((s) => `• ${s.name} [${s.evidenceType === "data_supported" ? "Data-Supported" : "AI Hypothesis"}]: ${s.recommendedMessage} (Channels: ${s.suitableChannels.join(", ")})`);
      answer = `For ${business.name}, your strongest customer groups right now are:\n\n${lines.join("\n")}\n\nStart with the group matching your ${business.primaryGoal.replace(/_/g, " ")} objective and ${currency}${business.monthlyBudget} budget.`;
    } else {
      answer = `You haven't generated customer segments for ${business.name} yet. Based on your profile ("${business.targetCustomers}" in ${business.location}), we can identify 2–3 tailored segments in Audience Intelligence.`;
    }
    reasoningSummary = "Pulled existing segmentation records and clearly distinguished data-supported buyers from audience hypotheses.";
    suggestedActions.push({ label: "Open Audience Intelligence", route: "/audience", requiresConfirmation: false, actionType: "navigate" });
  } else if (q.includes("budget") || mentionedBudget !== null || q.includes("promote this week") || q.includes("attract") || q.includes("campaign") || q.includes("improve my next")) {
    const activeBudget = mentionedBudget ?? business.monthlyBudget;
    const recChannel = activeBudget <= 1000 ? "WhatsApp Business + organic Instagram/Google Business Profile" : business.preferredChannels.slice(0, 2).join(" + ");
    answer = `Action plan for ${business.name} with ${currency}${activeBudget}:\n\n1. What to promote: ${topProduct ? `${topProduct.name} (${currency}${topProduct.sellingPrice})` : `Your core ${business.category} offering`}.\n2. Channel mix: Focus on ${recChannel} — ${activeBudget <= 1000 ? "stretches small budgets via zero-fee direct outreach before spending on broad ads" : "balances local discovery with direct conversion follow-up"}.\n3. Top priority from your workspace: ${nextActions[0]?.title ?? "Launch a 14-day focused campaign"}.\n\nI can draft a complete ${currency}${activeBudget} campaign plan for your review if you confirm.`;
    reasoningSummary = `Combined your ${currency}${activeBudget} constraint, ${business.category} context, and top Next Best Action (${nextActions[0]?.priorityScore ?? 80}/100).`;
    howToMeasure = "Track cost per order and ROAS after 7 days in Marketing Analytics.";
    suggestedActions.push({
      label: `Draft ${currency}${activeBudget} Campaign (Confirm)`,
      route: "/campaigns",
      requiresConfirmation: true,
      actionType: "create_campaign_draft",
      prefill: {
        budgetOverride: activeBudget,
        productId: topProduct?.id ?? null,
        objective: business.primaryGoal,
      },
    });
  } else {
    const topAction = nextActions[0];
    const topImprovement = improvements[0];
    answer = `Here is the most practical next step for ${business.name} (${business.category}, ${currency}${business.monthlyBudget} budget):\n\n• Highest-priority action: ${topAction ? `${topAction.title} — ${topAction.whySuitable}` : "Create a targeted campaign for your featured product."}\n${topImprovement ? `• Analytics insight: ${topImprovement.observedIssue} (${topImprovement.recommendedAction})` : ""}\n\nAsk me about your budget, a specific product offer, WhatsApp promos, or why a campaign is underperforming!`;
    reasoningSummary = "Synthesized live workspace state from Business Profile, Next Best Actions, and Analytics.";
    if (topAction) {
      suggestedActions.push({
        label: topAction.nextStepLabel,
        route: topAction.targetRoute,
        requiresConfirmation: false,
        actionType: "navigate",
      });
    }
    if (campaigns.length === 0) {
      suggestedActions.push({
        label: "Draft Starter Campaign (Confirm)",
        route: "/campaigns",
        requiresConfirmation: true,
        actionType: "create_campaign_draft",
        prefill: { budgetOverride: business.monthlyBudget, productId: topProduct?.id ?? null },
      });
    }
  }

  return {
    answer,
    reasoningSummary,
    influencingContext,
    suggestedActions,
    howToMeasure,
    sourceMode: "deterministic_fallback",
  };
}
