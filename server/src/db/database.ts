import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import type {
  AnalyticsRecord,
  BusinessProfile,
  Campaign,
  CustomerSegment,
  GeneratedContent,
  Offer,
  Product,
} from "../types.js";

export class AppDatabase {
  public readonly db: DatabaseSync;

  constructor(dbPath: string) {
    if (dbPath !== ":memory:") {
      const dir = path.dirname(dbPath);
      fs.mkdirSync(dir, { recursive: true });
    }
    this.db = new DatabaseSync(dbPath);
    this.db.exec("PRAGMA foreign_keys = ON;");
    if (dbPath !== ":memory:") {
      this.db.exec("PRAGMA journal_mode = WAL;");
    }
    this.initSchema();
  }

  private initSchema(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS businesses (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        category TEXT NOT NULL,
        description TEXT NOT NULL,
        location TEXT NOT NULL,
        target_customers TEXT NOT NULL,
        monthly_budget REAL NOT NULL,
        currency TEXT NOT NULL DEFAULT '₹',
        primary_goal TEXT NOT NULL,
        preferred_channels_json TEXT NOT NULL,
        brand_tone TEXT NOT NULL,
        preferred_language TEXT NOT NULL,
        challenges TEXT NOT NULL DEFAULT '',
        is_demo INTEGER NOT NULL DEFAULT 0,
        demo_scenario_key TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS products (
        id TEXT PRIMARY KEY,
        business_id TEXT NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        category TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        selling_price REAL NOT NULL,
        cost_price REAL,
        estimated_margin_percent REAL,
        is_featured INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS segments (
        id TEXT PRIMARY KEY,
        business_id TEXT NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        evidence_type TEXT NOT NULL,
        evidence_summary TEXT NOT NULL,
        who_they_are TEXT NOT NULL,
        why_relevant TEXT NOT NULL,
        purchasing_behavior TEXT NOT NULL,
        price_sensitivity TEXT NOT NULL,
        purchase_frequency TEXT NOT NULL,
        lifecycle_stage TEXT NOT NULL,
        recommended_message TEXT NOT NULL,
        suitable_channels_json TEXT NOT NULL,
        promotional_approach TEXT NOT NULL,
        potential_business_value TEXT NOT NULL,
        source_mode TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS campaigns (
        id TEXT PRIMARY KEY,
        business_id TEXT NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
        product_id TEXT REFERENCES products(id) ON DELETE SET NULL,
        name TEXT NOT NULL,
        objective TEXT NOT NULL,
        target_audience TEXT NOT NULL,
        recommended_channels_json TEXT NOT NULL,
        duration_days INTEGER NOT NULL,
        total_budget REAL NOT NULL,
        budget_allocation_json TEXT NOT NULL,
        content_recommendations_json TEXT NOT NULL,
        promotional_strategy TEXT NOT NULL,
        tasks_json TEXT NOT NULL,
        success_metrics_json TEXT NOT NULL,
        reasoning TEXT NOT NULL,
        status TEXT NOT NULL,
        source_mode TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS contents (
        id TEXT PRIMARY KEY,
        business_id TEXT NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
        product_id TEXT REFERENCES products(id) ON DELETE SET NULL,
        campaign_id TEXT REFERENCES campaigns(id) ON DELETE SET NULL,
        platform TEXT NOT NULL,
        objective TEXT NOT NULL,
        tone TEXT NOT NULL,
        language TEXT NOT NULL,
        headline TEXT NOT NULL,
        body TEXT NOT NULL,
        call_to_action TEXT NOT NULL,
        hashtags_json TEXT NOT NULL,
        context_summary TEXT NOT NULL,
        source_mode TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS offers (
        id TEXT PRIMARY KEY,
        business_id TEXT NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
        product_id TEXT REFERENCES products(id) ON DELETE SET NULL,
        title TEXT NOT NULL,
        strategy_type TEXT NOT NULL,
        discount_value REAL NOT NULL,
        discount_unit TEXT NOT NULL,
        objective TEXT NOT NULL,
        target_audience TEXT NOT NULL,
        rationale TEXT NOT NULL,
        terms TEXT NOT NULL,
        evaluation_json TEXT NOT NULL,
        source_mode TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS analytics (
        id TEXT PRIMARY KEY,
        business_id TEXT NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
        campaign_id TEXT REFERENCES campaigns(id) ON DELETE SET NULL,
        campaign_name TEXT NOT NULL,
        date_range_start TEXT NOT NULL,
        date_range_end TEXT NOT NULL,
        impressions INTEGER NOT NULL,
        reach INTEGER NOT NULL,
        engagement INTEGER NOT NULL,
        clicks INTEGER NOT NULL,
        conversions INTEGER NOT NULL,
        spend REAL NOT NULL,
        revenue REAL NOT NULL,
        repeat_customers INTEGER,
        product_cost_total REAL,
        is_demo_data INTEGER NOT NULL DEFAULT 0,
        notes TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_products_business ON products(business_id);
      CREATE INDEX IF NOT EXISTS idx_segments_business ON segments(business_id);
      CREATE INDEX IF NOT EXISTS idx_campaigns_business ON campaigns(business_id);
      CREATE INDEX IF NOT EXISTS idx_contents_business ON contents(business_id);
      CREATE INDEX IF NOT EXISTS idx_offers_business ON offers(business_id);
      CREATE INDEX IF NOT EXISTS idx_analytics_business ON analytics(business_id);
    `);
  }

  public close(): void {
    this.db.close();
  }

  // ---- Businesses ----
  private mapBusiness(row: Record<string, unknown>): BusinessProfile {
    return {
      id: String(row.id),
      name: String(row.name),
      category: String(row.category),
      description: String(row.description),
      location: String(row.location),
      targetCustomers: String(row.target_customers),
      monthlyBudget: Number(row.monthly_budget),
      currency: String(row.currency),
      primaryGoal: row.primary_goal as BusinessProfile["primaryGoal"],
      preferredChannels: JSON.parse(String(row.preferred_channels_json)),
      brandTone: row.brand_tone as BusinessProfile["brandTone"],
      preferredLanguage: String(row.preferred_language),
      challenges: String(row.challenges),
      isDemo: Number(row.is_demo) === 1,
      demoScenarioKey: row.demo_scenario_key ? String(row.demo_scenario_key) : null,
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
    };
  }

  public listBusinesses(): BusinessProfile[] {
    const rows = this.db.prepare("SELECT * FROM businesses ORDER BY is_demo DESC, updated_at DESC").all() as Record<string, unknown>[];
    return rows.map((r) => this.mapBusiness(r));
  }

  public getBusiness(id: string): BusinessProfile | null {
    const row = this.db.prepare("SELECT * FROM businesses WHERE id = ?").get(id) as Record<string, unknown> | undefined;
    return row ? this.mapBusiness(row) : null;
  }

  public upsertBusiness(b: BusinessProfile): BusinessProfile {
    this.db
      .prepare(
        `INSERT INTO businesses (
          id, name, category, description, location, target_customers, monthly_budget, currency,
          primary_goal, preferred_channels_json, brand_tone, preferred_language, challenges,
          is_demo, demo_scenario_key, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          name=excluded.name,
          category=excluded.category,
          description=excluded.description,
          location=excluded.location,
          target_customers=excluded.target_customers,
          monthly_budget=excluded.monthly_budget,
          currency=excluded.currency,
          primary_goal=excluded.primary_goal,
          preferred_channels_json=excluded.preferred_channels_json,
          brand_tone=excluded.brand_tone,
          preferred_language=excluded.preferred_language,
          challenges=excluded.challenges,
          updated_at=excluded.updated_at`
      )
      .run(
        b.id,
        b.name,
        b.category,
        b.description,
        b.location,
        b.targetCustomers,
        b.monthlyBudget,
        b.currency,
        b.primaryGoal,
        JSON.stringify(b.preferredChannels),
        b.brandTone,
        b.preferredLanguage,
        b.challenges,
        b.isDemo ? 1 : 0,
        b.demoScenarioKey,
        b.createdAt,
        b.updatedAt
      );
    return b;
  }

  public deleteBusiness(id: string): boolean {
    const info = this.db.prepare("DELETE FROM businesses WHERE id = ?").run(id);
    return info.changes > 0;
  }

  // ---- Products ----
  private mapProduct(row: Record<string, unknown>): Product {
    return {
      id: String(row.id),
      businessId: String(row.business_id),
      name: String(row.name),
      category: String(row.category),
      description: String(row.description),
      sellingPrice: Number(row.selling_price),
      costPrice: row.cost_price === null ? null : Number(row.cost_price),
      estimatedMarginPercent: row.estimated_margin_percent === null ? null : Number(row.estimated_margin_percent),
      isFeatured: Number(row.is_featured) === 1,
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
    };
  }

  public listProducts(businessId: string): Product[] {
    const rows = this.db
      .prepare("SELECT * FROM products WHERE business_id = ? ORDER BY is_featured DESC, created_at DESC")
      .all(businessId) as Record<string, unknown>[];
    return rows.map((r) => this.mapProduct(r));
  }

  public getProduct(id: string, businessId: string): Product | null {
    const row = this.db
      .prepare("SELECT * FROM products WHERE id = ? AND business_id = ?")
      .get(id, businessId) as Record<string, unknown> | undefined;
    return row ? this.mapProduct(row) : null;
  }

  public upsertProduct(p: Product): Product {
    this.db
      .prepare(
        `INSERT INTO products (
          id, business_id, name, category, description, selling_price, cost_price,
          estimated_margin_percent, is_featured, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          name=excluded.name,
          category=excluded.category,
          description=excluded.description,
          selling_price=excluded.selling_price,
          cost_price=excluded.cost_price,
          estimated_margin_percent=excluded.estimated_margin_percent,
          is_featured=excluded.is_featured,
          updated_at=excluded.updated_at`
      )
      .run(
        p.id,
        p.businessId,
        p.name,
        p.category,
        p.description,
        p.sellingPrice,
        p.costPrice,
        p.estimatedMarginPercent,
        p.isFeatured ? 1 : 0,
        p.createdAt,
        p.updatedAt
      );
    return p;
  }

  public deleteProduct(id: string, businessId: string): boolean {
    const info = this.db.prepare("DELETE FROM products WHERE id = ? AND business_id = ?").run(id, businessId);
    return info.changes > 0;
  }

  // ---- Segments ----
  public listSegments(businessId: string): CustomerSegment[] {
    const rows = this.db
      .prepare("SELECT * FROM segments WHERE business_id = ? ORDER BY created_at DESC")
      .all(businessId) as Record<string, unknown>[];
    return rows.map((r) => ({
      id: String(r.id),
      businessId: String(r.business_id),
      name: String(r.name),
      evidenceType: r.evidence_type as CustomerSegment["evidenceType"],
      evidenceSummary: String(r.evidence_summary),
      whoTheyAre: String(r.who_they_are),
      whyRelevant: String(r.why_relevant),
      purchasingBehavior: String(r.purchasing_behavior),
      priceSensitivity: r.price_sensitivity as CustomerSegment["priceSensitivity"],
      purchaseFrequency: String(r.purchase_frequency),
      lifecycleStage: String(r.lifecycle_stage),
      recommendedMessage: String(r.recommended_message),
      suitableChannels: JSON.parse(String(r.suitable_channels_json)),
      promotionalApproach: String(r.promotional_approach),
      potentialBusinessValue: String(r.potential_business_value),
      sourceMode: r.source_mode as CustomerSegment["sourceMode"],
      createdAt: String(r.created_at),
    }));
  }

  public replaceSegments(businessId: string, segments: CustomerSegment[]): CustomerSegment[] {
    this.db.prepare("DELETE FROM segments WHERE business_id = ?").run(businessId);
    const stmt = this.db.prepare(
      `INSERT INTO segments (
        id, business_id, name, evidence_type, evidence_summary, who_they_are, why_relevant,
        purchasing_behavior, price_sensitivity, purchase_frequency, lifecycle_stage,
        recommended_message, suitable_channels_json, promotional_approach,
        potential_business_value, source_mode, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const s of segments) {
      stmt.run(
        s.id,
        s.businessId,
        s.name,
        s.evidenceType,
        s.evidenceSummary,
        s.whoTheyAre,
        s.whyRelevant,
        s.purchasingBehavior,
        s.priceSensitivity,
        s.purchaseFrequency,
        s.lifecycleStage,
        s.recommendedMessage,
        JSON.stringify(s.suitableChannels),
        s.promotionalApproach,
        s.potentialBusinessValue,
        s.sourceMode,
        s.createdAt
      );
    }
    return segments;
  }

  // ---- Campaigns ----
  private mapCampaign(r: Record<string, unknown>): Campaign {
    return {
      id: String(r.id),
      businessId: String(r.business_id),
      productId: r.product_id ? String(r.product_id) : null,
      name: String(r.name),
      objective: r.objective as Campaign["objective"],
      targetAudience: String(r.target_audience),
      recommendedChannels: JSON.parse(String(r.recommended_channels_json)),
      durationDays: Number(r.duration_days),
      totalBudget: Number(r.total_budget),
      budgetAllocation: JSON.parse(String(r.budget_allocation_json)),
      contentRecommendations: JSON.parse(String(r.content_recommendations_json)),
      promotionalStrategy: String(r.promotional_strategy),
      tasks: JSON.parse(String(r.tasks_json)),
      successMetrics: JSON.parse(String(r.success_metrics_json)),
      reasoning: String(r.reasoning),
      status: r.status as Campaign["status"],
      sourceMode: r.source_mode as Campaign["sourceMode"],
      createdAt: String(r.created_at),
      updatedAt: String(r.updated_at),
    };
  }

  public listCampaigns(businessId: string): Campaign[] {
    const rows = this.db
      .prepare("SELECT * FROM campaigns WHERE business_id = ? ORDER BY updated_at DESC")
      .all(businessId) as Record<string, unknown>[];
    return rows.map((r) => this.mapCampaign(r));
  }

  public getCampaign(id: string, businessId: string): Campaign | null {
    const row = this.db
      .prepare("SELECT * FROM campaigns WHERE id = ? AND business_id = ?")
      .get(id, businessId) as Record<string, unknown> | undefined;
    return row ? this.mapCampaign(row) : null;
  }

  public upsertCampaign(c: Campaign): Campaign {
    this.db
      .prepare(
        `INSERT INTO campaigns (
          id, business_id, product_id, name, objective, target_audience, recommended_channels_json,
          duration_days, total_budget, budget_allocation_json, content_recommendations_json,
          promotional_strategy, tasks_json, success_metrics_json, reasoning, status, source_mode,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          name=excluded.name,
          status=excluded.status,
          tasks_json=excluded.tasks_json,
          updated_at=excluded.updated_at`
      )
      .run(
        c.id,
        c.businessId,
        c.productId,
        c.name,
        c.objective,
        c.targetAudience,
        JSON.stringify(c.recommendedChannels),
        c.durationDays,
        c.totalBudget,
        JSON.stringify(c.budgetAllocation),
        JSON.stringify(c.contentRecommendations),
        c.promotionalStrategy,
        JSON.stringify(c.tasks),
        JSON.stringify(c.successMetrics),
        c.reasoning,
        c.status,
        c.sourceMode,
        c.createdAt,
        c.updatedAt
      );
    return c;
  }

  public deleteCampaign(id: string, businessId: string): boolean {
    const info = this.db.prepare("DELETE FROM campaigns WHERE id = ? AND business_id = ?").run(id, businessId);
    return info.changes > 0;
  }

  // ---- Contents ----
  private mapContent(r: Record<string, unknown>): GeneratedContent {
    return {
      id: String(r.id),
      businessId: String(r.business_id),
      productId: r.product_id ? String(r.product_id) : null,
      campaignId: r.campaign_id ? String(r.campaign_id) : null,
      platform: r.platform as GeneratedContent["platform"],
      objective: r.objective as GeneratedContent["objective"],
      tone: r.tone as GeneratedContent["tone"],
      language: String(r.language),
      headline: String(r.headline),
      body: String(r.body),
      callToAction: String(r.call_to_action),
      hashtags: JSON.parse(String(r.hashtags_json)),
      contextSummary: String(r.context_summary),
      sourceMode: r.source_mode as GeneratedContent["sourceMode"],
      createdAt: String(r.created_at),
      updatedAt: String(r.updated_at),
    };
  }

  public listContents(businessId: string): GeneratedContent[] {
    const rows = this.db
      .prepare("SELECT * FROM contents WHERE business_id = ? ORDER BY updated_at DESC")
      .all(businessId) as Record<string, unknown>[];
    return rows.map((r) => this.mapContent(r));
  }

  public getContent(id: string, businessId: string): GeneratedContent | null {
    const row = this.db
      .prepare("SELECT * FROM contents WHERE id = ? AND business_id = ?")
      .get(id, businessId) as Record<string, unknown> | undefined;
    return row ? this.mapContent(row) : null;
  }

  public upsertContent(c: GeneratedContent): GeneratedContent {
    this.db
      .prepare(
        `INSERT INTO contents (
          id, business_id, product_id, campaign_id, platform, objective, tone, language,
          headline, body, call_to_action, hashtags_json, context_summary, source_mode,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          headline=excluded.headline,
          body=excluded.body,
          call_to_action=excluded.call_to_action,
          hashtags_json=excluded.hashtags_json,
          updated_at=excluded.updated_at`
      )
      .run(
        c.id,
        c.businessId,
        c.productId,
        c.campaignId,
        c.platform,
        c.objective,
        c.tone,
        c.language,
        c.headline,
        c.body,
        c.callToAction,
        JSON.stringify(c.hashtags),
        c.contextSummary,
        c.sourceMode,
        c.createdAt,
        c.updatedAt
      );
    return c;
  }

  public deleteContent(id: string, businessId: string): boolean {
    const info = this.db.prepare("DELETE FROM contents WHERE id = ? AND business_id = ?").run(id, businessId);
    return info.changes > 0;
  }

  // ---- Offers ----
  public listOffers(businessId: string): Offer[] {
    const rows = this.db
      .prepare("SELECT * FROM offers WHERE business_id = ? ORDER BY created_at DESC")
      .all(businessId) as Record<string, unknown>[];
    return rows.map((r) => ({
      id: String(r.id),
      businessId: String(r.business_id),
      productId: r.product_id ? String(r.product_id) : null,
      title: String(r.title),
      strategyType: r.strategy_type as Offer["strategyType"],
      discountValue: Number(r.discount_value),
      discountUnit: r.discount_unit as Offer["discountUnit"],
      objective: r.objective as Offer["objective"],
      targetAudience: String(r.target_audience),
      rationale: String(r.rationale),
      terms: String(r.terms),
      evaluation: JSON.parse(String(r.evaluation_json)),
      sourceMode: r.source_mode as Offer["sourceMode"],
      createdAt: String(r.created_at),
    }));
  }

  public insertOffer(o: Offer): Offer {
    this.db
      .prepare(
        `INSERT INTO offers (
          id, business_id, product_id, title, strategy_type, discount_value, discount_unit,
          objective, target_audience, rationale, terms, evaluation_json, source_mode, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        o.id,
        o.businessId,
        o.productId,
        o.title,
        o.strategyType,
        o.discountValue,
        o.discountUnit,
        o.objective,
        o.targetAudience,
        o.rationale,
        o.terms,
        JSON.stringify(o.evaluation),
        o.sourceMode,
        o.createdAt
      );
    return o;
  }

  public deleteOffer(id: string, businessId: string): boolean {
    const info = this.db.prepare("DELETE FROM offers WHERE id = ? AND business_id = ?").run(id, businessId);
    return info.changes > 0;
  }

  // ---- Analytics ----
  public listAnalytics(businessId: string): AnalyticsRecord[] {
    const rows = this.db
      .prepare("SELECT * FROM analytics WHERE business_id = ? ORDER BY date_range_end DESC, created_at DESC")
      .all(businessId) as Record<string, unknown>[];
    return rows.map((r) => ({
      id: String(r.id),
      businessId: String(r.business_id),
      campaignId: r.campaign_id ? String(r.campaign_id) : null,
      campaignName: String(r.campaign_name),
      dateRangeStart: String(r.date_range_start),
      dateRangeEnd: String(r.date_range_end),
      impressions: Number(r.impressions),
      reach: Number(r.reach),
      engagement: Number(r.engagement),
      clicks: Number(r.clicks),
      conversions: Number(r.conversions),
      spend: Number(r.spend),
      revenue: Number(r.revenue),
      repeatCustomers: r.repeat_customers === null ? null : Number(r.repeat_customers),
      productCostTotal: r.product_cost_total === null ? null : Number(r.product_cost_total),
      isDemoData: Number(r.is_demo_data) === 1,
      notes: String(r.notes),
      createdAt: String(r.created_at),
    }));
  }

  public insertAnalytics(a: AnalyticsRecord): AnalyticsRecord {
    this.db
      .prepare(
        `INSERT INTO analytics (
          id, business_id, campaign_id, campaign_name, date_range_start, date_range_end,
          impressions, reach, engagement, clicks, conversions, spend, revenue,
          repeat_customers, product_cost_total, is_demo_data, notes, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        a.id,
        a.businessId,
        a.campaignId,
        a.campaignName,
        a.dateRangeStart,
        a.dateRangeEnd,
        a.impressions,
        a.reach,
        a.engagement,
        a.clicks,
        a.conversions,
        a.spend,
        a.revenue,
        a.repeatCustomers,
        a.productCostTotal,
        a.isDemoData ? 1 : 0,
        a.notes,
        a.createdAt
      );
    return a;
  }

  public deleteAnalytics(id: string, businessId: string): boolean {
    const info = this.db.prepare("DELETE FROM analytics WHERE id = ? AND business_id = ?").run(id, businessId);
    return info.changes > 0;
  }
}
