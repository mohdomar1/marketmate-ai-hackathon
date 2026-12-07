import { randomUUID } from "node:crypto";
import type {
  BrandTone,
  BusinessGoal,
  BusinessProfile,
  Campaign,
  GeneratedContent,
  Product,
} from "../types.js";

export interface ContentGenInput {
  business: BusinessProfile;
  product: Product | null;
  campaign: Campaign | null;
  platform: GeneratedContent["platform"];
  objective: BusinessGoal;
  tone: BrandTone;
  language: string;
  extraContext?: string;
}

function cleanHashtag(raw: string): string {
  return "#" + raw.replace(/[^a-zA-Z0-9]/g, "");
}

export function generateDeterministicContent(input: ContentGenInput): GeneratedContent {
  const { business, product, campaign, platform, objective, tone, language, extraContext } = input;
  const now = new Date().toISOString();
  const productName = product ? product.name : `${business.category} specials`;
  const priceTag = product ? `${business.currency}${product.sellingPrice}` : "";
  const locationTag = business.location || "your neighborhood";

  const toneOpening: Record<BrandTone, string> = {
    "Warm & Friendly": `Drop by ${business.name} in ${locationTag} —`,
    "Modern & Crisp": `${productName} at ${business.name}:`,
    "Playful & Energetic": `Ready to brighten your day? ${business.name} brings you`,
    "Premium & Curated": `Thoughtfully crafted at ${business.name} (${locationTag}) —`,
    "Trustworthy & Local": `Your neighborhood favorite ${business.name} presents`,
  };

  const goalHook: Record<BusinessGoal, string> = {
    increase_sales: `Enjoy ${productName}${priceTag ? ` at ${priceTag}` : ""} — made fresh for ${business.targetCustomers}.`,
    attract_new_customers: `First time visiting ${business.name}? Discover why ${business.targetCustomers} in ${locationTag} love our ${productName}.`,
    improve_retention: `A special thank-you to our regulars! Come back for ${productName} and ask about our loyal-customer perk.`,
    promote_new_products: `Just launched: ${productName}${priceTag ? ` (${priceTag})` : ""}! Crafted specifically for ${business.targetCustomers}.`,
    increase_brand_awareness: `Proudly serving ${locationTag} with ${business.description}.`,
    improve_repeat_purchases: `Missing ${productName}? Re-order today and pair it with a curated favorite from ${business.name}.`,
  };

  const campaignLine = campaign
    ? ` Part of our "${campaign.name}" campaign (${business.currency}${campaign.totalBudget} budget plan).`
    : "";

  const extraLine = extraContext ? ` ${extraContext.trim()}` : "";
  const languageNote =
    language.toLowerCase() !== "english"
      ? ` [Adapted for ${language} audience — review local phrasing before posting]`
      : "";

  let headline = `${productName} — ${business.name}`;
  let body = "";
  let callToAction = `Visit ${business.name} in ${locationTag} or message us today!`;

  switch (platform) {
    case "Instagram":
      headline = `${productName} | ${business.name} (${locationTag})`;
      body = `${toneOpening[tone]} ${goalHook[objective]}${campaignLine}${extraLine}\n\nWhy ${business.targetCustomers} choose us: ${business.description}${languageNote}`;
      callToAction = `Save this post & DM us "ORDER" or stop by ${locationTag} today.`;
      break;
    case "Facebook":
      headline = `Local Favorite in ${locationTag}: ${productName} at ${business.name}`;
      body = `Hello ${locationTag} neighbors! ${goalHook[objective]}${campaignLine}${extraLine}\n\nWhether you are shopping for yourself or sharing with family, ${business.name} delivers reliable quality${priceTag ? ` starting at ${priceTag}` : ""}.${languageNote}`;
      callToAction = `Comment "INFO" or message our page to reserve yours today.`;
      break;
    case "WhatsApp Business":
      headline = `Quick Update from ${business.name}`;
      body = `Hi! *${business.name}* (${locationTag}) here 👋\n\n${goalHook[objective]}${priceTag ? `\nPrice: *${priceTag}*` : ""}${extraLine}\n\nReply with *1* to book/order or *MENU* to see our latest catalog.${languageNote}`;
      callToAction = `Reply directly on WhatsApp to confirm your order in 60 seconds.`;
      break;
    case "Ad Headline":
      headline = priceTag
        ? `${productName} at ${priceTag} — ${business.name} (${locationTag})`
        : `${business.name}: ${productName} for ${business.targetCustomers}`;
      body = `${goalHook[objective]} Tailored for ${business.targetCustomers}. ${business.challenges ? `Designed to solve: ${business.challenges}.` : ""}${languageNote}`;
      callToAction = `Order Now / Get Directions`;
      break;
    case "Product Description":
      headline = `${productName}${priceTag ? ` — ${priceTag}` : ""}`;
      body = `${product?.description || business.description}\n\nIdeal for: ${business.targetCustomers}. Offered by ${business.name} in ${locationTag} with a ${tone.toLowerCase()} service promise.${extraLine}${languageNote}`;
      callToAction = `Available in-store and via direct order at ${business.name}.`;
      break;
    case "Promo Announcement":
      headline = `Special Announcement from ${business.name}: ${productName}`;
      body = `${toneOpening[tone]} ${goalHook[objective]}${campaignLine}${extraLine}\n\nValid for ${business.targetCustomers} in ${locationTag}. Limited batch / seasonal availability applies.${languageNote}`;
      callToAction = `Claim your spot today — walk in or message ${business.name}.`;
      break;
  }

  const hashtags = [
    cleanHashtag(business.name),
    cleanHashtag(business.category),
    cleanHashtag(locationTag),
    cleanHashtag(productName.split(" ").slice(0, 2).join("")),
    "#SupportLocalBusiness",
  ].filter((h) => h.length > 2);

  return {
    id: randomUUID(),
    businessId: business.id,
    productId: product?.id ?? null,
    campaignId: campaign?.id ?? null,
    platform,
    objective,
    tone,
    language,
    headline,
    body,
    callToAction,
    hashtags: [...new Set(hashtags)].slice(0, 6),
    contextSummary: `Category: ${business.category} | Audience: ${business.targetCustomers} | Tone: ${tone} | Language: ${language}`,
    sourceMode: "deterministic_fallback",
    createdAt: now,
    updatedAt: now,
  };
}
