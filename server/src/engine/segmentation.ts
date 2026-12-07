import type {
  AnalyticsRecord,
  BusinessProfile,
  CustomerSegment,
  MarketingChannel,
  Product,
} from "../types.js";
import { randomUUID } from "node:crypto";

function pickChannels(preferred: MarketingChannel[], fallback: MarketingChannel[]): MarketingChannel[] {
  const merged = [...new Set([...preferred, ...fallback])];
  return merged.slice(0, 3);
}

/**
 * Generates contextual customer segments, strictly separating data-supported
 * segments (backed by recorded campaign/product observations) from AI/rule
 * audience hypotheses.
 */
export function generateDeterministicSegments(
  business: BusinessProfile,
  products: Product[],
  analytics: AnalyticsRecord[]
): CustomerSegment[] {
  const now = new Date().toISOString();
  const cat = business.category.toLowerCase();
  const target = business.targetCustomers.toLowerCase();
  const topProduct = products.find((p) => p.isFeatured) ?? products[0];
  const productLabel = topProduct ? topProduct.name : business.category;
  const segments: CustomerSegment[] = [];

  const totalConversions = analytics.reduce((s, r) => s + r.conversions, 0);
  const totalRepeat = analytics.reduce((s, r) => s + (r.repeatCustomers ?? 0), 0);
  const hasHighConversionData = totalConversions >= 10;

  // 1. Data-supported segment ONLY if real/recorded campaign analytics or repeat customer data exists
  if (hasHighConversionData) {
    const repeatShare = totalConversions > 0 ? Math.round((totalRepeat / totalConversions) * 100) : 0;
    segments.push({
      id: randomUUID(),
      businessId: business.id,
      name: totalRepeat > 0 ? "Verified Repeat Buyers" : "Campaign Converters",
      evidenceType: "data_supported",
      evidenceSummary:
        totalRepeat > 0
          ? `Supported by ${totalRepeat} recorded repeat buyers out of ${totalConversions} conversions (${repeatShare}% repeat rate) across ${analytics.length} campaign log(s).`
          : `Supported by ${totalConversions} recorded conversions across ${analytics.length} campaign log(s) for ${business.name}.`,
      whoTheyAre:
        totalRepeat > 0
          ? `Returning local customers in ${business.location} who already purchased from ${business.name} and responded to prior offers.`
          : `Customers who clicked and converted through your recent tracked campaigns.`,
      whyRelevant:
        totalRepeat > 0
          ? "Acquiring a repeat order costs less than finding a cold customer and stabilizes weekly cash flow."
          : "These buyers demonstrate validated demand for your current pricing and product positioning.",
      purchasingBehavior:
        totalRepeat > 0
          ? "Periodic repeat orders with higher trust and lower sensitivity to first-time risk."
          : "Responded to recent promotional hooks and clear calls to action.",
      priceSensitivity: totalRepeat > 0 ? "Low" : "Medium",
      purchaseFrequency: totalRepeat > 0 ? "2–4x per month" : "1–2x per month",
      lifecycleStage: totalRepeat > 0 ? "Loyal / Repeat Customer" : "Active Recent Buyer",
      recommendedMessage: `Thank you for choosing ${business.name}! Enjoy early access or a loyalty perk on ${productLabel}.`,
      suitableChannels: pickChannels(business.preferredChannels, ["WhatsApp Business", "Email / SMS"]),
      promotionalApproach:
        totalRepeat > 0
          ? "Loyalty stamp card, VIP bundle, or referral reward rather than heavy blanket discounts."
          : "Follow-up thank-you message within 7 days with a complementary product suggestion.",
      potentialBusinessValue: "High — reliable margin preservation and strong word-of-mouth potential.",
      sourceMode: "deterministic_fallback",
      createdAt: now,
    });
  }

  // 2. Category & Target Audience Hypothesis Segments (explicitly labeled ai_hypothesis)
  if (cat.includes("cafe") || cat.includes("café") || cat.includes("coffee") || cat.includes("food") || cat.includes("restaurant")) {
    if (target.includes("student") || target.includes("college")) {
      segments.push({
        id: randomUUID(),
        businessId: business.id,
        name: "Budget-Conscious Students & Study Groups",
        evidenceType: "ai_hypothesis",
        evidenceSummary: `Audience hypothesis derived from business category (${business.category}) and target description ("${business.targetCustomers}").`,
        whoTheyAre: `College students and young learners near ${business.location} looking for affordable hangout spots and Wi-Fi-friendly seating.`,
        whyRelevant: "Students frequently visit in small groups during off-peak weekday afternoons, increasing table utilization.",
        purchasingBehavior: "Price-sensitive; favors snack + beverage combos and shareable deals.",
        priceSensitivity: "High",
        purchaseFrequency: "2–3x per week during weekdays",
        lifecycleStage: "Discovery & Habit Formation",
        recommendedMessage: `Weekday Study Fuel at ${business.name}: pair ${productLabel} with a friend-friendly snack combo.`,
        suitableChannels: pickChannels(business.preferredChannels, ["Instagram", "Google Business Profile"]),
        promotionalApproach: "Weekday 2 PM–6 PM combo pricing or 'Bring a study partner' add-on instead of steep flat discounts.",
        potentialBusinessValue: "Medium-High — drives high weekday volume during slower afternoon hours.",
        sourceMode: "deterministic_fallback",
        createdAt: now,
      });
    }

    if (target.includes("office") || target.includes("worker") || target.includes("professional") || segments.length < 2) {
      segments.push({
        id: randomUUID(),
        businessId: business.id,
        name: "Local Office Commuters & Lunch Crowd",
        evidenceType: "ai_hypothesis",
        evidenceSummary: `Audience hypothesis based on weekday traffic patterns for ${business.category} in ${business.location}.`,
        whoTheyAre: `Working professionals within 2 km of ${business.location} seeking fast morning coffee, quick lunches, or evening takeaways.`,
        whyRelevant: "Values speed and consistency over deep discounting; ideal for predictable weekday recurring revenue.",
        purchasingBehavior: "Time-constrained; orders quickly via WhatsApp pre-order or counter pickup.",
        priceSensitivity: "Low",
        purchaseFrequency: "3–5x per week (morning/lunch peak)",
        lifecycleStage: "Routine / Convenience Buyer",
        recommendedMessage: `Skip the wait at ${business.name} — pre-order ${productLabel} on WhatsApp for 5-minute pickup.`,
        suitableChannels: pickChannels(business.preferredChannels, ["WhatsApp Business", "Google Business Profile"]),
        promotionalApproach: "5-visit punch card or express takeaway bundle with minimal margin erosion.",
        potentialBusinessValue: "High — high visit frequency and strong margin stability.",
        sourceMode: "deterministic_fallback",
        createdAt: now,
      });
    }
  } else if (cat.includes("bak") || cat.includes("cake") || cat.includes("dessert") || cat.includes("home")) {
    segments.push({
      id: randomUUID(),
      businessId: business.id,
      name: "Celebration & Custom Order Planners",
      evidenceType: "ai_hypothesis",
      evidenceSummary: `Audience hypothesis inferred from ${business.category} products and celebration target audience.`,
      whoTheyAre: `Local families and event hosts in ${business.location} ordering birthday cakes, anniversary treats, and festival gift boxes.`,
      whyRelevant: "Highest average order value (AOV) segment; plans 2–7 days in advance via direct chat.",
      purchasingBehavior: "Quality- and customization-driven; inspects photos/reviews before messaging on WhatsApp or Instagram.",
      priceSensitivity: "Low",
      purchaseFrequency: "Occasional (events/festivals), high basket size",
      lifecycleStage: "High-Intent Consideration",
      recommendedMessage: `Freshly baked to order in ${business.location}: customize ${productLabel} for your next family celebration.`,
      suitableChannels: pickChannels(business.preferredChannels, ["WhatsApp Business", "Instagram"]),
      promotionalApproach: "Free personalized topper or complimentary tasting box on pre-booked celebration orders.",
      potentialBusinessValue: "High — strong ticket size and zero inventory waste on pre-orders.",
      sourceMode: "deterministic_fallback",
      createdAt: now,
    });

    segments.push({
      id: randomUUID(),
      businessId: business.id,
      name: "Neighborhood Weekend Treat Buyers",
      evidenceType: "ai_hypothesis",
      evidenceSummary: `Audience hypothesis for recurring local orders in ${business.location}.`,
      whoTheyAre: "Nearby households looking for fresh weekend snacks, tea-time boxes, or guilt-free homemade treats.",
      whyRelevant: "Builds steady weekly baseline orders without relying only on special occasions.",
      purchasingBehavior: "Responds to Friday evening WhatsApp broadcast menus with limited fresh batches.",
      priceSensitivity: "Medium",
      purchaseFrequency: "2–4x per month",
      lifecycleStage: "Warm Prospect / Repeat",
      recommendedMessage: `Weekend Fresh Batch Alert from ${business.name}: limited boxes of ${productLabel} baking Saturday morning.`,
      suitableChannels: pickChannels(business.preferredChannels, ["WhatsApp Business", "Facebook"]),
      promotionalApproach: "Limited-batch scarcity announcement + family saver pack.",
      potentialBusinessValue: "Medium-High — smooths weekly order volume at zero ad cost.",
      sourceMode: "deterministic_fallback",
      createdAt: now,
    });
  } else if (cat.includes("cloth") || cat.includes("apparel") || cat.includes("fashion") || cat.includes("retail") || cat.includes("shop")) {
    segments.push({
      id: randomUUID(),
      businessId: business.id,
      name: "Seasonal Style & Wardrobe Updaters",
      evidenceType: "ai_hypothesis",
      evidenceSummary: `Audience hypothesis based on retail category (${business.category}) and ${business.currency}${business.monthlyBudget} budget context.`,
      whoTheyAre: `Style-conscious local shoppers in ${business.location} refreshing wardrobes for festivals, workwear, or seasonal weather.`,
      whyRelevant: "Drives multi-item baskets when shown curated outfit pairings instead of single product photos.",
      purchasingBehavior: "Browses Instagram reels/stories and saves posts before visiting in-store or DMing for sizes.",
      priceSensitivity: "Medium",
      purchaseFrequency: "Monthly / Seasonal",
      lifecycleStage: "Consideration & Basket Building",
      recommendedMessage: `Complete your look at ${business.name}: pair ${productLabel} with matching essentials.`,
      suitableChannels: pickChannels(business.preferredChannels, ["Instagram", "WhatsApp Business"]),
      promotionalApproach: "Curated 2-piece bundle or tiered spend threshold ('Save on ₹1,500+ basket') to lift AOV.",
      potentialBusinessValue: "High — increases units per transaction.",
      sourceMode: "deterministic_fallback",
      createdAt: now,
    });

    segments.push({
      id: randomUUID(),
      businessId: business.id,
      name: "Value-Seeking First-Time Walk-Ins",
      evidenceType: "ai_hypothesis",
      evidenceSummary: `Audience hypothesis for local footfall discovery around ${business.location}.`,
      whoTheyAre: "Nearby residents comparing local boutiques against online marketplaces for fit, fabric quality, and immediate availability.",
      whyRelevant: "Can be converted into repeat buyers if given a strong first-visit experience and WhatsApp VIP opt-in.",
      purchasingBehavior: "Price-aware on entry items; values try-on convenience and local exchange assurance.",
      priceSensitivity: "High",
      purchaseFrequency: "1–2x per quarter unless nurtured",
      lifecycleStage: "New Prospect",
      recommendedMessage: `Try the fit today in ${business.location} — ${business.name} brings curated ${productLabel} with instant sizing.`,
      suitableChannels: pickChannels(business.preferredChannels, ["Google Business Profile", "Facebook", "Local Flyers & In-Store"]),
      promotionalApproach: "First-purchase welcome perk redeemable on second visit (drives repeat footfall).",
      potentialBusinessValue: "Medium — feeds the long-term repeat customer pipeline.",
      sourceMode: "deterministic_fallback",
      createdAt: now,
    });
  }

  // Generic fallback segment if custom category didn't hit specialized branches
  if (segments.length < 2) {
    segments.push({
      id: randomUUID(),
      businessId: business.id,
      name: `Core Local Prospects (${business.location})`,
      evidenceType: "ai_hypothesis",
      evidenceSummary: `Audience hypothesis generated from your target description ("${business.targetCustomers}") and primary goal (${business.primaryGoal}).`,
      whoTheyAre: `${business.targetCustomers} located in or around ${business.location}.`,
      whyRelevant: `Directly aligns with ${business.name}'s primary offering (${productLabel}) and ${business.primaryGoal.replace(/_/g, " ")} goal.`,
      purchasingBehavior: "Evaluates local trust signals, clear pricing, and quick response on preferred channels.",
      priceSensitivity: "Medium",
      purchaseFrequency: "1–3x per month",
      lifecycleStage: "Awareness to First Purchase",
      recommendedMessage: `Discover ${productLabel} at ${business.name} — tailored for ${business.targetCustomers}.`,
      suitableChannels: pickChannels(business.preferredChannels, ["WhatsApp Business", "Instagram"]),
      promotionalApproach: "Introductory bundle or value-add bonus with clear expiry window.",
      potentialBusinessValue: "High — foundational customer base for sustainable growth.",
      sourceMode: "deterministic_fallback",
      createdAt: now,
    });
  }

  // Always include a high-intent referral / community champion segment when < 3 segments
  if (segments.length < 3) {
    segments.push({
      id: randomUUID(),
      businessId: business.id,
      name: "Neighborhood Advocates & Word-of-Mouth Referrers",
      evidenceType: "ai_hypothesis",
      evidenceSummary: `Low-budget growth hypothesis suited for ${business.currency}${business.monthlyBudget}/month marketing budget.`,
      whoTheyAre: "Satisfied local buyers, neighbors, and community group members who actively share trusted local finds.",
      whyRelevant: "Ideal for small marketing budgets because referral acquisition avoids rising paid ad costs.",
      purchasingBehavior: "Shares recommendations in WhatsApp family/apartment groups when rewarded fairly.",
      priceSensitivity: "Low",
      purchaseFrequency: "Regular + brings 1–2 referred buyers",
      lifecycleStage: "Advocacy",
      recommendedMessage: `Love ${business.name}? Share with a friend and both unlock a special treat on ${productLabel}.`,
      suitableChannels: pickChannels(business.preferredChannels, ["WhatsApp Business", "Local Flyers & In-Store"]),
      promotionalApproach: "Two-sided referral perk (e.g., friend gets introductory bonus, referrer gets loyalty credit).",
      potentialBusinessValue: "High — lowest acquisition cost channel for small local businesses.",
      sourceMode: "deterministic_fallback",
      createdAt: now,
    });
  }

  return segments;
}
