import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import { createApp } from "../../server/src/app.js";

describe("MarketMate AI API Integration Tests", () => {
  let app: ReturnType<typeof createApp>["app"];
  let db: ReturnType<typeof createApp>["db"];

  beforeEach(() => {
    const created = createApp({ dbPath: ":memory:" });
    app = created.app;
    db = created.db;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    delete process.env.GEMINI_API_KEY;
    db.close();
  });

  it("exposes health status and seeds the 3 official demo scenarios", async () => {
    const health = await request(app).get("/api/health").expect(200);
    expect(health.body.status).toBe("ok");
    expect(health.body.ai.activeMode).toBe("deterministic_fallback");

    const list = await request(app).get("/api/businesses").expect(200);
    expect(list.body.businesses).toHaveLength(3);
    const names = list.body.businesses.map((b: { name: string }) => b.name);
    expect(names).toContain("Brew & Bean Corner Café");
    expect(names).toContain("Saffron Crumb Home Bakery");
    expect(names).toContain("KalaWeave Boutique");
  });

  it("supports end-to-end business creation -> product -> segment -> campaign -> content -> offer -> analytics -> coach", async () => {
    // 1. Create business
    const createRes = await request(app)
      .post("/api/businesses")
      .send({
        name: "SpiceBox Tiffin Kitchen",
        category: "Home-Based Food Delivery",
        description: "Fresh homemade lunch tiffins for local tech offices.",
        location: "HSR Layout, Bengaluru",
        targetCustomers: "Working professionals and bachelors",
        monthlyBudget: 1200,
        currency: "₹",
        primaryGoal: "increase_sales",
        preferredChannels: ["WhatsApp Business", "Instagram"],
        brandTone: "Warm & Friendly",
        preferredLanguage: "English",
      })
      .expect(201);

    const businessId = createRes.body.business.id;
    expect(businessId).toBeTruthy();

    // 2. Add product
    const prodRes = await request(app)
      .post(`/api/businesses/${businessId}/products`)
      .send({
        name: "Executive Homestyle Meal Box",
        category: "Lunch Tiffin",
        description: "Balanced 4-item homemade lunch",
        sellingPrice: 180,
        costPrice: 90,
        isFeatured: true,
      })
      .expect(201);
    const productId = prodRes.body.product.id;
    expect(prodRes.body.product.estimatedMarginPercent).toBe(50);

    // 3. Generate segments
    const segRes = await request(app)
      .post("/api/segments/generate")
      .send({ businessId })
      .expect(200);
    expect(segRes.body.segments.length).toBeGreaterThanOrEqual(2);

    // 4. Generate campaign
    const campRes = await request(app)
      .post("/api/campaigns/generate")
      .send({ businessId, productId, durationDays: 14 })
      .expect(201);
    const campaignId = campRes.body.campaign.id;
    expect(campRes.body.campaign.totalBudget).toBe(1200);

    // 5. Generate & edit content
    const contentRes = await request(app)
      .post("/api/content/generate")
      .send({ businessId, productId, campaignId, platform: "WhatsApp Business" })
      .expect(201);
    const contentId = contentRes.body.content.id;
    expect(contentRes.body.content.body).toContain("SpiceBox Tiffin Kitchen");

    await request(app)
      .put(`/api/businesses/${businessId}/contents/${contentId}`)
      .send({
        headline: "Updated Tiffin Headline",
        body: "Fresh lunch delivered at 12:30 PM!",
        callToAction: "Reply 1 to order",
        hashtags: ["#SpiceBox"],
      })
      .expect(200);

    // 6. Evaluate profitable offer AND loss-making offer
    const safeOffer = await request(app)
      .post("/api/offers/evaluate")
      .send({
        businessId,
        productId,
        strategyType: "product_bundle",
        discountValue: 10,
        discountUnit: "percent",
      })
      .expect(201);
    expect(safeOffer.body.offer.evaluation.safetyLevel).toBe("safe");

    const lossOffer = await request(app)
      .post("/api/offers/evaluate")
      .send({
        businessId,
        productId,
        strategyType: "percentage_discount",
        discountValue: 60,
        discountUnit: "percent",
      })
      .expect(201);
    expect(lossOffer.body.offer.evaluation.safetyLevel).toBe("high_risk");

    // 6b. Evaluate offer on product without cost data (must NOT fabricate cost = 0)
    const noCostProd = await request(app)
      .post(`/api/businesses/${businessId}/products`)
      .send({
        name: "Festive Sweet Box",
        category: "Desserts",
        sellingPrice: 400,
      })
      .expect(201);
    expect(noCostProd.body.product.costPrice).toBeNull();
    expect(noCostProd.body.product.estimatedMarginPercent).toBeNull();

    const noCostOffer = await request(app)
      .post("/api/offers/evaluate")
      .send({
        businessId,
        productId: noCostProd.body.product.id,
        strategyType: "percentage_discount",
        discountValue: 10,
        discountUnit: "percent",
      })
      .expect(201);
    expect(noCostOffer.body.offer.evaluation.safetyLevel).toBe("insufficient_cost_data");
    expect(noCostOffer.body.offer.evaluation.estimatedProductCost).toBeNull();

    // 7. Record analytics with bottleneck (high clicks, 0 conversions)
    const anaRes = await request(app)
      .post("/api/analytics")
      .send({
        businessId,
        campaignId,
        campaignName: "Week 1 Tiffin Promo",
        dateRangeStart: "2026-12-01",
        dateRangeEnd: "2026-12-07",
        impressions: 2000,
        reach: 1600,
        engagement: 90,
        clicks: 120,
        conversions: 1,
        spend: 600,
        revenue: 180,
      })
      .expect(201);
    expect(anaRes.body.metrics.ctrPercent).toBe(6);
    expect(anaRes.body.improvements.some((i: { priority: string }) => i.priority === "high")).toBe(true);

    // 8. Ask contextual coach
    const coachRes = await request(app)
      .post("/api/coach/ask")
      .send({ businessId, question: "Why is my campaign getting clicks but no sales?" })
      .expect(200);
    expect(coachRes.body.reply.answer).toContain("SpiceBox Tiffin Kitchen");
    expect(coachRes.body.reply.sourceMode).toBe("deterministic_fallback");
  });

  it("gracefully falls back to deterministic mode when live Gemini API fails or returns HTTP 503", async () => {
    process.env.GEMINI_API_KEY = "fake-test-key-not-used-externally";
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ error: "Service unavailable" }), { status: 503 })
    );

    const list = await request(app).get("/api/businesses").expect(200);
    const businessId = list.body.businesses[0].id;

    const res = await request(app)
      .post("/api/content/generate")
      .send({ businessId, platform: "Instagram" })
      .expect(201);

    expect(res.body.sourceMode).toBe("deterministic_fallback");
    expect(res.body.content.headline.length).toBeGreaterThan(3);
  });

  it("rejects invalid payloads, unauthorized CORS origins, and non-existent business IDs cleanly", async () => {
    await request(app)
      .post("/api/businesses")
      .send({ name: "", monthlyBudget: -50 })
      .expect(400);

    await request(app).get("/api/businesses/nonexistent-id").expect(404);

    await request(app)
      .get("/api/health")
      .set("Origin", "https://untrusted-origin.example.com")
      .expect(403);
  });
});
