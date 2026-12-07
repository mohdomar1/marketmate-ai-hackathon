import { z } from "zod";

export const BUSINESS_GOALS = [
  "increase_sales",
  "attract_new_customers",
  "improve_retention",
  "promote_new_products",
  "increase_brand_awareness",
  "improve_repeat_purchases",
] as const;

export const MARKETING_CHANNELS = [
  "Instagram",
  "Facebook",
  "WhatsApp Business",
  "Google Business Profile",
  "Local Flyers & In-Store",
  "Email / SMS",
] as const;

export const BRAND_TONES = [
  "Warm & Friendly",
  "Modern & Crisp",
  "Playful & Energetic",
  "Premium & Curated",
  "Trustworthy & Local",
] as const;

export const CONTENT_PLATFORMS = [
  "Instagram",
  "Facebook",
  "WhatsApp Business",
  "Ad Headline",
  "Product Description",
  "Promo Announcement",
] as const;

export const OFFER_STRATEGIES = [
  "percentage_discount",
  "fixed_discount",
  "product_bundle",
  "loyalty_reward",
  "referral_offer",
  "limited_time_promo",
  "first_purchase_offer",
  "repeat_customer_incentive",
] as const;

/**
 * Strips control characters and neutralizes common prompt-injection directives
 * inside untrusted user/imported text before embedding into AI prompts.
 */
export function sanitizeUntrustedText(input: string, maxLen = 1000): string {
  const cleaned = input
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);

  // Neutralize explicit role/instruction spoofing tokens if present in business fields
  return cleaned
    .replace(/ignore\s+(all\s+)?(previous|above|system)\s+instructions?/gi, "[filtered-phrase]")
    .replace(/<\/?(system|assistant|developer|instructions?)>/gi, "[tag]");
}

export const businessProfileInputSchema = z.object({
  name: z.string().trim().min(2, "Business name must be at least 2 characters").max(120),
  category: z.string().trim().min(2, "Business category is required").max(80),
  description: z.string().trim().min(5, "Please describe your business briefly").max(1200),
  location: z.string().trim().max(120).default("Local"),
  targetCustomers: z.string().trim().min(3, "Describe your target customers").max(400),
  monthlyBudget: z.coerce.number().min(0, "Budget cannot be negative").max(10_000_000),
  currency: z.string().trim().min(1).max(6).default("₹"),
  primaryGoal: z.enum(BUSINESS_GOALS),
  preferredChannels: z.array(z.enum(MARKETING_CHANNELS)).min(1, "Select at least one channel").max(6),
  brandTone: z.enum(BRAND_TONES).default("Warm & Friendly"),
  preferredLanguage: z.string().trim().min(2).max(40).default("English"),
  challenges: z.string().trim().max(600).default(""),
});

const optionalNullableNumber = (min: number, max: number) =>
  z.preprocess(
    (v) => (v === null || v === undefined || v === "" ? null : v),
    z.coerce.number().min(min).max(max).nullable()
  );

export const productInputSchema = z.object({
  name: z.string().trim().min(2, "Product name must be at least 2 characters").max(120),
  category: z.string().trim().min(2, "Product category is required").max(80),
  description: z.string().trim().max(800).default(""),
  sellingPrice: z.coerce.number().positive("Selling price must be greater than 0").max(1_000_000),
  costPrice: optionalNullableNumber(0, 1_000_000).default(null),
  estimatedMarginPercent: optionalNullableNumber(0, 99.9).default(null),
  isFeatured: z.boolean().optional().default(false),
});

export const contentGenerateSchema = z.object({
  businessId: z.string().min(1),
  productId: z.string().nullable().optional().default(null),
  campaignId: z.string().nullable().optional().default(null),
  platform: z.enum(CONTENT_PLATFORMS),
  objective: z.enum(BUSINESS_GOALS).optional(),
  tone: z.enum(BRAND_TONES).optional(),
  language: z.string().trim().min(2).max(40).optional(),
  extraContext: z.string().trim().max(300).optional().default(""),
});

export const contentUpdateSchema = z.object({
  headline: z.string().trim().min(1).max(200),
  body: z.string().trim().min(1).max(3000),
  callToAction: z.string().trim().min(1).max(250),
  hashtags: z.array(z.string().trim().max(60)).max(20),
});

export const campaignGenerateSchema = z.object({
  businessId: z.string().min(1),
  productId: z.string().nullable().optional().default(null),
  objective: z.enum(BUSINESS_GOALS).optional(),
  budgetOverride: z.coerce.number().min(0).max(10_000_000).optional(),
  durationDays: z.coerce.number().int().min(3).max(180).optional().default(14),
  customFocus: z.string().trim().max(300).optional().default(""),
});

export const campaignUpdateSchema = z.object({
  name: z.string().trim().min(2).max(160).optional(),
  status: z.enum(["planned", "active", "completed", "paused"]).optional(),
  tasks: z
    .array(
      z.object({
        id: z.string().min(1),
        title: z.string().trim().min(1).max(200),
        completed: z.boolean(),
      })
    )
    .optional(),
});

export const offerGenerateSchema = z.object({
  businessId: z.string().min(1),
  productId: z.string().nullable().optional().default(null),
  strategyType: z.enum(OFFER_STRATEGIES),
  discountValue: z.coerce.number().min(0, "Discount cannot be negative").max(1_000_000),
  discountUnit: z.enum(["percent", "fixed"]).default("percent"),
  objective: z.enum(BUSINESS_GOALS).optional(),
  sellingPriceOverride: z.coerce.number().positive().max(1_000_000).optional(),
  costPriceOverride: optionalNullableNumber(0, 1_000_000).optional(),
  campaignBudget: z.coerce.number().min(0).max(10_000_000).optional(),
});

export const analyticsRecordInputSchema = z
  .object({
    businessId: z.string().min(1),
    campaignId: z.string().nullable().optional().default(null),
    campaignName: z.string().trim().min(2, "Campaign name is required").max(160),
    dateRangeStart: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format"),
    dateRangeEnd: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format"),
    impressions: z.coerce.number().int().min(0, "Impressions cannot be negative").max(100_000_000),
    reach: z.coerce.number().int().min(0, "Reach cannot be negative").max(100_000_000),
    engagement: z.coerce.number().int().min(0, "Engagement cannot be negative").max(100_000_000),
    clicks: z.coerce.number().int().min(0, "Clicks cannot be negative").max(100_000_000),
    conversions: z.coerce.number().int().min(0, "Conversions cannot be negative").max(100_000_000),
    spend: z.coerce.number().min(0, "Spend cannot be negative").max(100_000_000),
    revenue: z.coerce.number().min(0, "Revenue cannot be negative").max(100_000_000),
    repeatCustomers: optionalNullableNumber(0, 100_000_000).default(null),
    productCostTotal: optionalNullableNumber(0, 100_000_000).default(null),
    notes: z.string().trim().max(500).optional().default(""),
  })
  .refine((data) => data.dateRangeEnd >= data.dateRangeStart, {
    message: "End date must be on or after start date",
    path: ["dateRangeEnd"],
  });

export const coachQuerySchema = z.object({
  businessId: z.string().min(1),
  question: z.string().trim().min(2, "Ask a question for your coach").max(800),
});
