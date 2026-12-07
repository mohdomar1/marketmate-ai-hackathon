import { AppDatabase } from "./database.js";
import type { AnalyticsRecord, BusinessProfile, Product } from "../types.js";
import { generateDeterministicSegments } from "../engine/segmentation.js";
import { generateDeterministicCampaign } from "../engine/campaigns.js";
import { generateDeterministicContent } from "../engine/content.js";
import { evaluateOfferProfitability } from "../engine/finance.js";

export function seedDemoScenarios(db: AppDatabase, forceReset = false): void {
  const existing = db.listBusinesses();
  if (!forceReset && existing.length > 0) {
    return;
  }

  if (forceReset) {
    for (const b of existing) {
      if (b.isDemo) {
        db.deleteBusiness(b.id);
      }
    }
  }

  const now = new Date().toISOString();

  // Scenario A — Local Café (₹2,000, increase weekday visits, students & office workers)
  const cafeId = "demo-cafe-roast";
  const cafe: BusinessProfile = {
    id: cafeId,
    name: "Brew & Bean Corner Café",
    category: "Café & Food Beverages",
    description: "Neighborhood specialty coffee bar serving cold brews, artisanal sandwiches, and fresh snacks with fast Wi-Fi.",
    location: "Indiranagar, Bengaluru",
    targetCustomers: "College students and nearby office workers",
    monthlyBudget: 2000,
    currency: "₹",
    primaryGoal: "attract_new_customers",
    preferredChannels: ["Instagram", "Google Business Profile", "WhatsApp Business"],
    brandTone: "Warm & Friendly",
    preferredLanguage: "English",
    challenges: "Slow Tuesday–Thursday afternoon footfall between 2 PM and 6 PM",
    isDemo: true,
    demoScenarioKey: "scenario_a_cafe",
    createdAt: now,
    updatedAt: now,
  };
  db.upsertBusiness(cafe);

  const cafeProduct: Product = {
    id: "demo-prod-cafe-1",
    businessId: cafeId,
    name: "Iced Cold Brew & Croissant Combo",
    category: "Beverage & Snack Combo",
    description: "18-hour steeped cold brew coffee paired with a freshly baked butter croissant.",
    sellingPrice: 240,
    costPrice: 95,
    estimatedMarginPercent: 60.4,
    isFeatured: true,
    createdAt: now,
    updatedAt: now,
  };
  db.upsertProduct(cafeProduct);
  db.upsertProduct({
    id: "demo-prod-cafe-2",
    businessId: cafeId,
    name: "Filter Coffee & Veg Panini",
    category: "Lunch Special",
    description: "Quick weekday lunch pairing for nearby office teams.",
    sellingPrice: 210,
    costPrice: 88,
    estimatedMarginPercent: 58.1,
    isFeatured: false,
    createdAt: now,
    updatedAt: now,
  });

  const cafeAnalytics: AnalyticsRecord[] = [
    {
      id: "demo-ana-cafe-1",
      businessId: cafeId,
      campaignId: null,
      campaignName: "Weekday Study Hour Reels (Demo Sample)",
      dateRangeStart: "2026-11-15",
      dateRangeEnd: "2026-11-28",
      impressions: 3200,
      reach: 2450,
      engagement: 195,
      clicks: 96,
      conversions: 24,
      spend: 1100,
      revenue: 5760,
      repeatCustomers: 8,
      productCostTotal: 2280,
      isDemoData: true,
      notes: "Sample fixture demonstrating healthy weekday footfall campaign.",
      createdAt: now,
    },
    {
      id: "demo-ana-cafe-2",
      businessId: cafeId,
      campaignId: null,
      campaignName: "Broad Weekend Banner Boost (Demo Sample)",
      dateRangeStart: "2026-11-01",
      dateRangeEnd: "2026-11-14",
      impressions: 4100,
      reach: 3600,
      engagement: 54,
      clicks: 28,
      conversions: 3,
      spend: 900,
      revenue: 720,
      repeatCustomers: 0,
      productCostTotal: 285,
      isDemoData: true,
      notes: "Sample fixture demonstrating low CTR and negative ROAS for improvement analysis.",
      createdAt: now,
    },
  ];
  for (const a of cafeAnalytics) db.insertAnalytics(a);

  const cafeSegments = generateDeterministicSegments(cafe, [cafeProduct], cafeAnalytics).map((s) => ({
    ...s,
    sourceMode: "demo_fixture" as const,
  }));
  db.replaceSegments(cafeId, cafeSegments);

  const cafeCampaign = {
    ...generateDeterministicCampaign({
      business: cafe,
      product: cafeProduct,
      objective: "attract_new_customers",
      budget: 2000,
      durationDays: 14,
      customFocus: "Increase Tuesday–Thursday 2–6 PM weekday visits",
    }),
    status: "active" as const,
    sourceMode: "demo_fixture" as const,
  };
  db.upsertCampaign(cafeCampaign);

  const cafeContent = {
    ...generateDeterministicContent({
      business: cafe,
      product: cafeProduct,
      campaign: cafeCampaign,
      platform: "Instagram",
      objective: "attract_new_customers",
      tone: cafe.brandTone,
      language: cafe.preferredLanguage,
    }),
    sourceMode: "demo_fixture" as const,
  };
  db.upsertContent(cafeContent);

  db.insertOffer({
    id: "demo-offer-cafe-1",
    businessId: cafeId,
    productId: cafeProduct.id,
    title: "Weekday Study Combo Bundle (12% Off)",
    strategyType: "product_bundle",
    discountValue: 12,
    discountUnit: "percent",
    objective: "attract_new_customers",
    targetAudience: cafe.targetCustomers,
    rationale: "Drives afternoon traffic while keeping gross profit well above break-even.",
    terms: "Valid Tue–Thu, 2 PM to 6 PM.",
    evaluation: evaluateOfferProfitability({
      sellingPrice: cafeProduct.sellingPrice,
      costPrice: cafeProduct.costPrice,
      estimatedMarginPercent: cafeProduct.estimatedMarginPercent,
      discountValue: 12,
      discountUnit: "percent",
      strategyType: "product_bundle",
      campaignBudget: 2000,
      currency: "₹",
    }),
    sourceMode: "demo_fixture",
    createdAt: now,
  });

  // Scenario B — Home-Based Bakery (₹500, increase online orders, local families & celebrations)
  const bakeryId = "demo-home-bakery";
  const bakery: BusinessProfile = {
    id: bakeryId,
    name: "Saffron Crumb Home Bakery",
    category: "Bakery & Homemade Cakes",
    description: "Eggless custom birthday cakes, tea-time loaves, and celebration dessert boxes baked fresh to order from home.",
    location: "Kothrud, Pune",
    targetCustomers: "Local families and celebration customers",
    monthlyBudget: 500,
    currency: "₹",
    primaryGoal: "increase_sales",
    preferredChannels: ["WhatsApp Business", "Instagram", "Facebook"],
    brandTone: "Warm & Friendly",
    preferredLanguage: "English",
    challenges: "Very tight ₹500 monthly marketing budget and inconsistent weekday online orders",
    isDemo: true,
    demoScenarioKey: "scenario_b_bakery",
    createdAt: now,
    updatedAt: now,
  };
  db.upsertBusiness(bakery);

  const bakeryProduct: Product = {
    id: "demo-prod-bakery-1",
    businessId: bakeryId,
    name: "Belgian Chocolate Celebration Cake (500g)",
    category: "Custom Cakes",
    description: "Freshly baked eggless dark chocolate ganache cake with custom message topper.",
    sellingPrice: 650,
    costPrice: 290,
    estimatedMarginPercent: 55.4,
    isFeatured: true,
    createdAt: now,
    updatedAt: now,
  };
  db.upsertProduct(bakeryProduct);

  const bakeryAnalytics: AnalyticsRecord[] = [
    {
      id: "demo-ana-bakery-1",
      businessId: bakeryId,
      campaignId: null,
      campaignName: "WhatsApp Weekend Pre-Order Broadcast (Demo Sample)",
      dateRangeStart: "2026-11-18",
      dateRangeEnd: "2026-11-25",
      impressions: 620,
      reach: 580,
      engagement: 94,
      clicks: 68,
      conversions: 9,
      spend: 250,
      revenue: 5850,
      repeatCustomers: 4,
      productCostTotal: 2610,
      isDemoData: true,
      notes: "Sample fixture demonstrating high efficiency of WhatsApp pre-orders on a micro budget.",
      createdAt: now,
    },
  ];
  for (const a of bakeryAnalytics) db.insertAnalytics(a);

  db.replaceSegments(
    bakeryId,
    generateDeterministicSegments(bakery, [bakeryProduct], bakeryAnalytics).map((s) => ({
      ...s,
      sourceMode: "demo_fixture" as const,
    }))
  );
  db.upsertCampaign({
    ...generateDeterministicCampaign({
      business: bakery,
      product: bakeryProduct,
      objective: "increase_sales",
      budget: 500,
      durationDays: 14,
      customFocus: "Maximize WhatsApp celebration cake pre-orders with ₹500 budget",
    }),
    status: "active",
    sourceMode: "demo_fixture",
  });
  db.upsertContent({
    ...generateDeterministicContent({
      business: bakery,
      product: bakeryProduct,
      campaign: null,
      platform: "WhatsApp Business",
      objective: "increase_sales",
      tone: bakery.brandTone,
      language: bakery.preferredLanguage,
    }),
    sourceMode: "demo_fixture",
  });

  // Scenario C — Clothing Store (₹5,000, increase repeat purchases, existing & potential retail customers)
  const clothingId = "demo-clothing-store";
  const clothing: BusinessProfile = {
    id: clothingId,
    name: "KalaWeave Boutique",
    category: "Retail Clothing Store",
    description: "Contemporary cotton kurtas, festive ethnic wear, and breathable everyday apparel for men and women.",
    location: "Jaipur, Rajasthan",
    targetCustomers: "Existing and potential retail customers",
    monthlyBudget: 5000,
    currency: "₹",
    primaryGoal: "improve_repeat_purchases",
    preferredChannels: ["Instagram", "WhatsApp Business", "Local Flyers & In-Store"],
    brandTone: "Premium & Curated",
    preferredLanguage: "English",
    challenges: "Many first-time festive shoppers do not return during regular months",
    isDemo: true,
    demoScenarioKey: "scenario_c_clothing",
    createdAt: now,
    updatedAt: now,
  };
  db.upsertBusiness(clothing);

  const clothingProduct: Product = {
    id: "demo-prod-clothing-1",
    businessId: clothingId,
    name: "Handblock Cotton Kurta Set",
    category: "Ethnic & Everyday Wear",
    description: "Breathable Jaipur cotton kurta paired with matching trousers.",
    sellingPrice: 1499,
    costPrice: 740,
    estimatedMarginPercent: 50.6,
    isFeatured: true,
    createdAt: now,
    updatedAt: now,
  };
  db.upsertProduct(clothingProduct);

  const clothingAnalytics: AnalyticsRecord[] = [
    {
      id: "demo-ana-clothing-1",
      businessId: clothingId,
      campaignId: null,
      campaignName: "New Season Lookbook Promo (Demo Sample)",
      dateRangeStart: "2026-11-05",
      dateRangeEnd: "2026-11-25",
      impressions: 9400,
      reach: 7100,
      engagement: 420,
      clicks: 310,
      conversions: 5,
      spend: 3200,
      revenue: 7495,
      repeatCustomers: 0,
      productCostTotal: 3700,
      isDemoData: true,
      notes: "Sample fixture showing high clicks (310) but low conversions (5) & 0 repeat buyers.",
      createdAt: now,
    },
  ];
  for (const a of clothingAnalytics) db.insertAnalytics(a);

  db.replaceSegments(
    clothingId,
    generateDeterministicSegments(clothing, [clothingProduct], clothingAnalytics).map((s) => ({
      ...s,
      sourceMode: "demo_fixture" as const,
    }))
  );
  db.upsertCampaign({
    ...generateDeterministicCampaign({
      business: clothing,
      product: clothingProduct,
      objective: "improve_repeat_purchases",
      budget: 5000,
      durationDays: 30,
      customFocus: "Convert festive shoppers into repeat seasonal buyers",
    }),
    status: "active",
    sourceMode: "demo_fixture",
  });
}
