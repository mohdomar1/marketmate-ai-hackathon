import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { AppDatabase } from "./db/database.js";
import { seedDemoScenarios } from "./db/seed.js";
import {
  analyticsRecordInputSchema,
  businessProfileInputSchema,
  campaignGenerateSchema,
  campaignUpdateSchema,
  coachQuerySchema,
  contentGenerateSchema,
  contentUpdateSchema,
  offerGenerateSchema,
  productInputSchema,
} from "./engine/validation.js";
import { callGeminiStructured, getAiProviderStatus } from "./engine/aiProvider.js";
import { generateDeterministicSegments } from "./engine/segmentation.js";
import { generateDeterministicCampaign } from "./engine/campaigns.js";
import { generateDeterministicContent } from "./engine/content.js";
import { evaluateOfferProfitability } from "./engine/finance.js";
import { calculateMetrics, filterAnalyticsByDateRange } from "./engine/analytics.js";
import { analyzeCampaignImprovements } from "./engine/improvements.js";
import { computeNextBestActions } from "./engine/nextBestActions.js";
import { generateDeterministicCoachReply } from "./engine/coach.js";
import type { BusinessProfile, Offer, OperatingMode, Product } from "./types.js";

export function createApp(options?: { dbPath?: string; staticDir?: string }) {
  const dbPath = options?.dbPath ?? process.env.DATABASE_PATH ?? "./server/data/marketmate.db";
  const db = new AppDatabase(dbPath);
  seedDemoScenarios(db, false);

  const app = express();

  // Security headers
  app.use(
    helmet({
      contentSecurityPolicy: false, // handled gracefully for Vite SPA + SVG inline styles
    })
  );

  // Restrictive CORS configuration (automatically permits same-origin requests on any host/port)
  const allowedOrigins = (process.env.ALLOWED_ORIGINS || "http://localhost:5173,http://127.0.0.1:5173")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  app.use(
    cors((req, callback) => {
      const origin = req.headers.origin;
      const host = req.headers.host;
      const isSameOrigin =
        Boolean(origin && host) &&
        (origin === `http://${host}` || origin === `https://${host}`);

      if (!origin || isSameOrigin || allowedOrigins.includes(origin)) {
        callback(null, {
          origin: true,
          methods: ["GET", "POST", "PATCH", "PUT", "DELETE"],
        });
      } else {
        callback(new Error("CORS origin denied"));
      }
    })
  );

  // Strict JSON payload size limit
  app.use(express.json({ limit: "256kb" }));

  // Rate limiting (protect API & AI generation endpoints)
  const generalLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 180,
    standardHeaders: true,
    legacyHeaders: false,
  });

  const aiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 30,
    message: { error: "Rate limit exceeded for AI generation endpoints. Please wait a minute." },
    standardHeaders: true,
    legacyHeaders: false,
  });

  app.use("/api", generalLimiter);

  // Health & Mode Status
  app.get("/api/health", (_req, res) => {
    const aiStatus = getAiProviderStatus();
    res.json({
      status: "ok",
      timestamp: new Date().toISOString(),
      ai: aiStatus,
    });
  });

  // ---- Businesses ----
  app.get("/api/businesses", (_req, res) => {
    res.json({ businesses: db.listBusinesses() });
  });

  app.get("/api/businesses/:id", (req, res) => {
    const business = db.getBusiness(req.params.id);
    if (!business) return res.status(404).json({ error: "Business not found" });
    const products = db.listProducts(business.id);
    const segments = db.listSegments(business.id);
    const campaigns = db.listCampaigns(business.id);
    const contents = db.listContents(business.id);
    const offers = db.listOffers(business.id);
    const analytics = db.listAnalytics(business.id);
    const metrics = calculateMetrics(analytics);
    const improvements = analyzeCampaignImprovements(business, analytics);
    const nextBestActions = computeNextBestActions({
      business,
      products,
      segments,
      campaigns,
      contents,
      offers,
      analytics,
    });

    return res.json({
      business,
      products,
      segments,
      campaigns,
      contents,
      offers,
      analytics,
      metrics,
      improvements,
      nextBestActions,
      aiStatus: getAiProviderStatus(),
    });
  });

  app.post("/api/businesses", (req, res) => {
    const parsed = businessProfileInputSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "Validation failed", details: parsed.error.flatten() });
    }
    const now = new Date().toISOString();
    const business: BusinessProfile = {
      id: randomUUID(),
      ...parsed.data,
      isDemo: false,
      demoScenarioKey: null,
      createdAt: now,
      updatedAt: now,
    };
    db.upsertBusiness(business);
    return res.status(201).json({ business });
  });

  app.put("/api/businesses/:id", (req, res) => {
    const existing = db.getBusiness(req.params.id);
    if (!existing) return res.status(404).json({ error: "Business not found" });
    const parsed = businessProfileInputSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "Validation failed", details: parsed.error.flatten() });
    }
    const updated: BusinessProfile = {
      ...existing,
      ...parsed.data,
      updatedAt: new Date().toISOString(),
    };
    db.upsertBusiness(updated);
    return res.json({ business: updated });
  });

  app.delete("/api/businesses/:id", (req, res) => {
    const deleted = db.deleteBusiness(req.params.id);
    if (!deleted) return res.status(404).json({ error: "Business not found" });
    return res.json({ deleted: true });
  });

  app.post("/api/demo/reset", (_req, res) => {
    seedDemoScenarios(db, true);
    res.json({ reset: true, businesses: db.listBusinesses() });
  });

  // ---- Products ----
  app.post("/api/businesses/:businessId/products", (req, res) => {
    const business = db.getBusiness(req.params.businessId);
    if (!business) return res.status(404).json({ error: "Business not found" });
    const parsed = productInputSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "Validation failed", details: parsed.error.flatten() });
    }

    // Derive margin % deterministically if costPrice was provided and margin wasn't
    let estimatedMarginPercent = parsed.data.estimatedMarginPercent ?? null;
    if (estimatedMarginPercent === null && parsed.data.costPrice !== null && parsed.data.sellingPrice > 0) {
      estimatedMarginPercent = Math.round(((parsed.data.sellingPrice - parsed.data.costPrice) / parsed.data.sellingPrice) * 1000) / 10;
    }

    const now = new Date().toISOString();
    const product: Product = {
      id: randomUUID(),
      businessId: business.id,
      ...parsed.data,
      estimatedMarginPercent,
      createdAt: now,
      updatedAt: now,
    };
    db.upsertProduct(product);
    return res.status(201).json({ product });
  });

  app.put("/api/businesses/:businessId/products/:productId", (req, res) => {
    const existing = db.getProduct(req.params.productId, req.params.businessId);
    if (!existing) return res.status(404).json({ error: "Product not found" });
    const parsed = productInputSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "Validation failed", details: parsed.error.flatten() });
    }
    let estimatedMarginPercent = parsed.data.estimatedMarginPercent ?? null;
    if (estimatedMarginPercent === null && parsed.data.costPrice !== null && parsed.data.sellingPrice > 0) {
      estimatedMarginPercent = Math.round(((parsed.data.sellingPrice - parsed.data.costPrice) / parsed.data.sellingPrice) * 1000) / 10;
    }
    const updated: Product = {
      ...existing,
      ...parsed.data,
      estimatedMarginPercent,
      updatedAt: new Date().toISOString(),
    };
    db.upsertProduct(updated);
    return res.json({ product: updated });
  });

  app.delete("/api/businesses/:businessId/products/:productId", (req, res) => {
    const deleted = db.deleteProduct(req.params.productId, req.params.businessId);
    if (!deleted) return res.status(404).json({ error: "Product not found" });
    return res.json({ deleted: true });
  });

  // ---- Customer Segmentation ----
  app.post("/api/segments/generate", aiLimiter, async (req, res) => {
    const schema = z.object({ businessId: z.string().min(1) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "businessId is required" });

    const business = db.getBusiness(parsed.data.businessId);
    if (!business) return res.status(404).json({ error: "Business not found" });
    const products = db.listProducts(business.id);
    const analytics = db.listAnalytics(business.id);

    const baselineSegments = generateDeterministicSegments(business, products, analytics);

    const aiResponse = await callGeminiStructured({
      systemInstruction:
        "You are a small-business marketing strategist. Return JSON { segments: Array<{ name, whoTheyAre, whyRelevant, purchasingBehavior, priceSensitivity: 'Low'|'Medium'|'High', purchaseFrequency, lifecycleStage, recommendedMessage, promotionalApproach, potentialBusinessValue }> } with 2 concise audience hypotheses tailored strictly to the business context. Never invent customer statistics.",
      userPayload: {
        businessName: business.name,
        category: business.category,
        location: business.location,
        targetCustomers: business.targetCustomers,
        budget: `${business.currency}${business.monthlyBudget}`,
        products: products.slice(0, 5).map((p) => ({ name: p.name, price: p.sellingPrice })),
      },
      schema: z.object({
        segments: z
          .array(
            z.object({
              name: z.string().min(2).max(100),
              whoTheyAre: z.string().min(5).max(300),
              whyRelevant: z.string().min(5).max(300),
              purchasingBehavior: z.string().min(3).max(250),
              priceSensitivity: z.enum(["Low", "Medium", "High"]),
              purchaseFrequency: z.string().min(2).max(100),
              lifecycleStage: z.string().min(2).max(100),
              recommendedMessage: z.string().min(5).max(300),
              promotionalApproach: z.string().min(5).max(300),
              potentialBusinessValue: z.string().min(3).max(200),
            })
          )
          .min(1)
          .max(4),
      }),
    });

    let finalSegments = baselineSegments;
    let sourceMode: OperatingMode = "deterministic_fallback";

    if (aiResponse) {
      sourceMode = "live_ai";
      const dataSupported = baselineSegments.filter((s) => s.evidenceType === "data_supported");
      const now = new Date().toISOString();
      const aiHypotheses = aiResponse.data.segments.map((s) => ({
        id: randomUUID(),
        businessId: business.id,
        name: s.name,
        evidenceType: "ai_hypothesis" as const,
        evidenceSummary: `AI-generated audience hypothesis based on ${business.category} profile and target description.`,
        whoTheyAre: s.whoTheyAre,
        whyRelevant: s.whyRelevant,
        purchasingBehavior: s.purchasingBehavior,
        priceSensitivity: s.priceSensitivity,
        purchaseFrequency: s.purchaseFrequency,
        lifecycleStage: s.lifecycleStage,
        recommendedMessage: s.recommendedMessage,
        suitableChannels: business.preferredChannels.slice(0, 3),
        promotionalApproach: s.promotionalApproach,
        potentialBusinessValue: s.potentialBusinessValue,
        sourceMode: "live_ai" as const,
        createdAt: now,
      }));
      finalSegments = [...dataSupported, ...aiHypotheses];
    }

    db.replaceSegments(business.id, finalSegments);
    return res.json({ segments: finalSegments, sourceMode });
  });

  // ---- Campaigns ----
  app.post("/api/campaigns/generate", aiLimiter, async (req, res) => {
    const parsed = campaignGenerateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "Validation failed", details: parsed.error.flatten() });
    }
    const business = db.getBusiness(parsed.data.businessId);
    if (!business) return res.status(404).json({ error: "Business not found" });

    const product = parsed.data.productId ? db.getProduct(parsed.data.productId, business.id) : db.listProducts(business.id)[0] ?? null;
    const objective = parsed.data.objective ?? business.primaryGoal;
    const budget = parsed.data.budgetOverride ?? business.monthlyBudget;

    // Deterministic campaign builds exact budget math & actionable tasks
    const campaign = generateDeterministicCampaign({
      business,
      product,
      objective,
      budget,
      durationDays: parsed.data.durationDays,
      customFocus: parsed.data.customFocus,
    });

    // Optional live AI enrichment for strategy & content tips (budget math stays deterministic)
    const aiPlan = await callGeminiStructured({
      systemInstruction:
        "You are a practical small-business marketing planner. Return JSON { name, promotionalStrategy, contentRecommendations: string[3], reasoning }. Keep advice realistic for the exact budget.",
      userPayload: {
        businessName: business.name,
        category: business.category,
        location: business.location,
        product: product ? { name: product.name, price: product.sellingPrice } : null,
        objective,
        budget: `${business.currency}${budget}`,
        durationDays: parsed.data.durationDays,
        channels: campaign.recommendedChannels,
        customFocus: parsed.data.customFocus,
      },
      schema: z.object({
        name: z.string().min(3).max(140),
        promotionalStrategy: z.string().min(10).max(500),
        contentRecommendations: z.array(z.string().min(5).max(240)).min(2).max(4),
        reasoning: z.string().min(10).max(500),
      }),
    });

    if (aiPlan) {
      campaign.name = aiPlan.data.name;
      campaign.promotionalStrategy = aiPlan.data.promotionalStrategy;
      campaign.contentRecommendations = aiPlan.data.contentRecommendations;
      campaign.reasoning = aiPlan.data.reasoning;
      campaign.sourceMode = "live_ai";
    }

    db.upsertCampaign(campaign);
    return res.status(201).json({ campaign, sourceMode: campaign.sourceMode });
  });

  app.patch("/api/businesses/:businessId/campaigns/:campaignId", (req, res) => {
    const existing = db.getCampaign(req.params.campaignId, req.params.businessId);
    if (!existing) return res.status(404).json({ error: "Campaign not found" });
    const parsed = campaignUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "Validation failed", details: parsed.error.flatten() });
    }
    const updated = {
      ...existing,
      ...parsed.data,
      updatedAt: new Date().toISOString(),
    };
    db.upsertCampaign(updated);
    return res.json({ campaign: updated });
  });

  app.delete("/api/businesses/:businessId/campaigns/:campaignId", (req, res) => {
    const deleted = db.deleteCampaign(req.params.campaignId, req.params.businessId);
    if (!deleted) return res.status(404).json({ error: "Campaign not found" });
    return res.json({ deleted: true });
  });

  // ---- AI Content Studio ----
  app.post("/api/content/generate", aiLimiter, async (req, res) => {
    const parsed = contentGenerateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "Validation failed", details: parsed.error.flatten() });
    }
    const business = db.getBusiness(parsed.data.businessId);
    if (!business) return res.status(404).json({ error: "Business not found" });

    const product = parsed.data.productId ? db.getProduct(parsed.data.productId, business.id) : db.listProducts(business.id)[0] ?? null;
    const campaign = parsed.data.campaignId ? db.getCampaign(parsed.data.campaignId, business.id) : null;
    const objective = parsed.data.objective ?? business.primaryGoal;
    const tone = parsed.data.tone ?? business.brandTone;
    const language = parsed.data.language ?? business.preferredLanguage;

    const content = generateDeterministicContent({
      business,
      product,
      campaign,
      platform: parsed.data.platform,
      objective,
      tone,
      language,
      extraContext: parsed.data.extraContext,
    });

    const aiCopy = await callGeminiStructured({
      systemInstruction:
        "You are a small-business copywriter. Write specific, authentic promotional content for the exact business, product, price, audience, platform, tone, and language. Avoid generic filler. Return JSON { headline, body, callToAction, hashtags: string[] }.",
      userPayload: {
        businessName: business.name,
        category: business.category,
        description: business.description,
        location: business.location,
        product: product ? { name: product.name, price: `${business.currency}${product.sellingPrice}`, description: product.description } : null,
        platform: parsed.data.platform,
        objective,
        tone,
        language,
        targetCustomers: business.targetCustomers,
        extraContext: parsed.data.extraContext,
      },
      schema: z.object({
        headline: z.string().min(3).max(180),
        body: z.string().min(15).max(2000),
        callToAction: z.string().min(3).max(220),
        hashtags: z.array(z.string().min(2).max(50)).min(1).max(8),
      }),
    });

    if (aiCopy) {
      content.headline = aiCopy.data.headline;
      content.body = aiCopy.data.body;
      content.callToAction = aiCopy.data.callToAction;
      content.hashtags = aiCopy.data.hashtags;
      content.sourceMode = "live_ai";
    }

    db.upsertContent(content);
    return res.status(201).json({ content, sourceMode: content.sourceMode });
  });

  app.put("/api/businesses/:businessId/contents/:contentId", (req, res) => {
    const existing = db.getContent(req.params.contentId, req.params.businessId);
    if (!existing) return res.status(404).json({ error: "Content item not found" });
    const parsed = contentUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "Validation failed", details: parsed.error.flatten() });
    }
    const updated = {
      ...existing,
      ...parsed.data,
      updatedAt: new Date().toISOString(),
    };
    db.upsertContent(updated);
    return res.json({ content: updated });
  });

  app.delete("/api/businesses/:businessId/contents/:contentId", (req, res) => {
    const deleted = db.deleteContent(req.params.contentId, req.params.businessId);
    if (!deleted) return res.status(404).json({ error: "Content item not found" });
    return res.json({ deleted: true });
  });

  // ---- Offers & Profitability ----
  app.post("/api/offers/evaluate", (req, res) => {
    const parsed = offerGenerateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "Validation failed", details: parsed.error.flatten() });
    }
    const business = db.getBusiness(parsed.data.businessId);
    if (!business) return res.status(404).json({ error: "Business not found" });

    const product = parsed.data.productId
      ? db.getProduct(parsed.data.productId, business.id)
      : db.listProducts(business.id)[0] ?? null;

    const sellingPrice = parsed.data.sellingPriceOverride ?? product?.sellingPrice;
    if (!sellingPrice || sellingPrice <= 0) {
      return res.status(400).json({
        error: "A valid selling price is required (add a product or provide a selling price override).",
      });
    }

    const costPrice =
      parsed.data.costPriceOverride !== undefined ? parsed.data.costPriceOverride : (product?.costPrice ?? null);
    const estimatedMarginPercent =
      parsed.data.costPriceOverride !== undefined ? null : (product?.estimatedMarginPercent ?? null);

    const evaluation = evaluateOfferProfitability({
      sellingPrice,
      costPrice,
      estimatedMarginPercent,
      discountValue: parsed.data.discountValue,
      discountUnit: parsed.data.discountUnit,
      strategyType: parsed.data.strategyType,
      campaignBudget: parsed.data.campaignBudget ?? business.monthlyBudget,
      currency: business.currency,
    });

    const discountDisplay =
      parsed.data.discountUnit === "percent"
        ? `${parsed.data.discountValue}% Off`
        : `${business.currency}${parsed.data.discountValue} Off`;

    const strategyLabels: Record<Offer["strategyType"], string> = {
      percentage_discount: "Percentage Discount",
      fixed_discount: "Fixed Discount",
      product_bundle: "Value Bundle",
      loyalty_reward: "Loyalty Reward",
      referral_offer: "Referral Perk",
      limited_time_promo: "Limited-Time Promo",
      first_purchase_offer: "First-Purchase Welcome",
      repeat_customer_incentive: "Repeat-Buyer Incentive",
    };

    const offer: Offer = {
      id: randomUUID(),
      businessId: business.id,
      productId: product?.id ?? null,
      title: `${strategyLabels[parsed.data.strategyType]} (${discountDisplay})${product ? ` on ${product.name}` : ""}`,
      strategyType: parsed.data.strategyType,
      discountValue: parsed.data.discountValue,
      discountUnit: parsed.data.discountUnit,
      objective: parsed.data.objective ?? business.primaryGoal,
      targetAudience: business.targetCustomers,
      rationale:
        evaluation.safetyLevel === "safe"
          ? `Preserves positive margin (${evaluation.profitMarginAfterDiscountPercent}%) while giving ${business.targetCustomers} a clear purchase incentive.`
          : evaluation.safetyLevel === "high_risk"
            ? "Flagged as financially unsafe — adjust discount or convert into a bundle."
            : evaluation.safetyLevel === "caution"
              ? "Thin profit margin after discount; consider pairing with a minimum order value."
              : "Cost data missing — enter unit cost or margin % before launching this discount.",
      terms: `Applies to ${product?.name ?? business.category}. Limit 1 redemption per order.`,
      evaluation,
      sourceMode: "deterministic_fallback",
      createdAt: new Date().toISOString(),
    };

    db.insertOffer(offer);
    return res.status(201).json({ offer });
  });

  app.delete("/api/businesses/:businessId/offers/:offerId", (req, res) => {
    const deleted = db.deleteOffer(req.params.offerId, req.params.businessId);
    if (!deleted) return res.status(404).json({ error: "Offer not found" });
    return res.json({ deleted: true });
  });

  // ---- Analytics & Improvements ----
  app.get("/api/businesses/:businessId/analytics", (req, res) => {
    const business = db.getBusiness(req.params.businessId);
    if (!business) return res.status(404).json({ error: "Business not found" });

    const startDate = typeof req.query.startDate === "string" ? req.query.startDate : undefined;
    const endDate = typeof req.query.endDate === "string" ? req.query.endDate : undefined;
    const allRecords = db.listAnalytics(business.id);
    const filtered = filterAnalyticsByDateRange(allRecords, startDate, endDate);
    const metrics = calculateMetrics(filtered);
    const improvements = analyzeCampaignImprovements(business, filtered);

    return res.json({ records: filtered, metrics, improvements });
  });

  app.post("/api/analytics", (req, res) => {
    const parsed = analyticsRecordInputSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "Validation failed", details: parsed.error.flatten() });
    }
    const business = db.getBusiness(parsed.data.businessId);
    if (!business) return res.status(404).json({ error: "Business not found" });

    const record = db.insertAnalytics({
      id: randomUUID(),
      ...parsed.data,
      isDemoData: false,
      createdAt: new Date().toISOString(),
    });

    const all = db.listAnalytics(business.id);
    const metrics = calculateMetrics(all);
    const improvements = analyzeCampaignImprovements(business, all);
    return res.status(201).json({ record, metrics, improvements });
  });

  app.delete("/api/businesses/:businessId/analytics/:recordId", (req, res) => {
    const deleted = db.deleteAnalytics(req.params.recordId, req.params.businessId);
    if (!deleted) return res.status(404).json({ error: "Analytics record not found" });
    return res.json({ deleted: true });
  });

  // ---- AI Marketing Coach ----
  app.post("/api/coach/ask", aiLimiter, async (req, res) => {
    const parsed = coachQuerySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "Validation failed", details: parsed.error.flatten() });
    }
    const business = db.getBusiness(parsed.data.businessId);
    if (!business) return res.status(404).json({ error: "Business not found" });

    const ctx = {
      business,
      products: db.listProducts(business.id),
      segments: db.listSegments(business.id),
      campaigns: db.listCampaigns(business.id),
      contents: db.listContents(business.id),
      offers: db.listOffers(business.id),
      analytics: db.listAnalytics(business.id),
    };

    const reply = generateDeterministicCoachReply(parsed.data.question, ctx);

    const aiCoach = await callGeminiStructured({
      systemInstruction:
        "You are MarketMate AI Marketing Coach for a small business owner. Answer practically using ONLY the provided business data, products, budget, and analytics. Do not invent metrics or promise guaranteed results. Return JSON { answer, reasoningSummary, howToMeasure }.",
      userPayload: {
        question: parsed.data.question,
        business: {
          name: business.name,
          category: business.category,
          location: business.location,
          budget: `${business.currency}${business.monthlyBudget}`,
          goal: business.primaryGoal,
          targetCustomers: business.targetCustomers,
          channels: business.preferredChannels,
        },
        products: ctx.products.slice(0, 5).map((p) => ({
          name: p.name,
          price: p.sellingPrice,
          cost: p.costPrice,
        })),
        analyticsSummary: calculateMetrics(ctx.analytics),
      },
      schema: z.object({
        answer: z.string().min(10).max(2000),
        reasoningSummary: z.string().min(5).max(400),
        howToMeasure: z.string().min(5).max(300),
      }),
    });

    if (aiCoach) {
      reply.answer = aiCoach.data.answer;
      reply.reasoningSummary = aiCoach.data.reasoningSummary;
      reply.howToMeasure = aiCoach.data.howToMeasure;
      reply.sourceMode = "live_ai";
    }

    return res.json({ reply });
  });

  // Serve built client static files in production if present
  const moduleDir = path.dirname(fileURLToPath(import.meta.url));

const staticDir =
  options?.staticDir ??
  path.resolve(moduleDir, "..", "..", "client", "dist");
  if (fs.existsSync(staticDir)) {
    app.use(express.static(staticDir));
    app.get("*", (req, res, next) => {
      if (req.path.startsWith("/api")) return next();
      res.sendFile(path.join(staticDir, "index.html"));
    });
  }

  // Centralized safe error handler (never leaks stack traces to clients)
  app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    if (err.message === "CORS origin denied") {
      return res.status(403).json({ error: "Origin not allowed by CORS policy." });
    }
    return res.status(500).json({ error: "An internal server error occurred." });
  });

  return { app, db };
}
