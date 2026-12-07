export type OperatingMode = "live_ai" | "deterministic_fallback" | "demo_fixture";

export type BusinessGoal =
  | "increase_sales"
  | "attract_new_customers"
  | "improve_retention"
  | "promote_new_products"
  | "increase_brand_awareness"
  | "improve_repeat_purchases";

export type MarketingChannel =
  | "Instagram"
  | "Facebook"
  | "WhatsApp Business"
  | "Google Business Profile"
  | "Local Flyers & In-Store"
  | "Email / SMS";

export type BrandTone =
  | "Warm & Friendly"
  | "Modern & Crisp"
  | "Playful & Energetic"
  | "Premium & Curated"
  | "Trustworthy & Local";

export interface BusinessProfile {
  id: string;
  name: string;
  category: string;
  description: string;
  location: string;
  targetCustomers: string;
  monthlyBudget: number;
  currency: string;
  primaryGoal: BusinessGoal;
  preferredChannels: MarketingChannel[];
  brandTone: BrandTone;
  preferredLanguage: string;
  challenges: string;
  isDemo: boolean;
  demoScenarioKey: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Product {
  id: string;
  businessId: string;
  name: string;
  category: string;
  description: string;
  sellingPrice: number;
  costPrice: number | null;
  estimatedMarginPercent: number | null;
  isFeatured: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerSegment {
  id: string;
  businessId: string;
  name: string;
  evidenceType: "data_supported" | "ai_hypothesis";
  evidenceSummary: string;
  whoTheyAre: string;
  whyRelevant: string;
  purchasingBehavior: string;
  priceSensitivity: "Low" | "Medium" | "High";
  purchaseFrequency: string;
  lifecycleStage: string;
  recommendedMessage: string;
  suitableChannels: MarketingChannel[];
  promotionalApproach: string;
  potentialBusinessValue: string;
  sourceMode: OperatingMode;
  createdAt: string;
}

export interface BudgetAllocationItem {
  channel: MarketingChannel;
  amount: number;
  percentage: number;
  rationale: string;
}

export interface CampaignTask {
  id: string;
  title: string;
  completed: boolean;
}

export interface Campaign {
  id: string;
  businessId: string;
  productId: string | null;
  name: string;
  objective: BusinessGoal;
  targetAudience: string;
  recommendedChannels: MarketingChannel[];
  durationDays: number;
  totalBudget: number;
  budgetAllocation: BudgetAllocationItem[];
  contentRecommendations: string[];
  promotionalStrategy: string;
  tasks: CampaignTask[];
  successMetrics: string[];
  reasoning: string;
  status: "planned" | "active" | "completed" | "paused";
  sourceMode: OperatingMode;
  createdAt: string;
  updatedAt: string;
}

export interface GeneratedContent {
  id: string;
  businessId: string;
  productId: string | null;
  campaignId: string | null;
  platform:
    | "Instagram"
    | "Facebook"
    | "WhatsApp Business"
    | "Ad Headline"
    | "Product Description"
    | "Promo Announcement";
  objective: BusinessGoal;
  tone: BrandTone;
  language: string;
  headline: string;
  body: string;
  callToAction: string;
  hashtags: string[];
  contextSummary: string;
  sourceMode: OperatingMode;
  createdAt: string;
  updatedAt: string;
}

export type OfferStrategyType =
  | "percentage_discount"
  | "fixed_discount"
  | "product_bundle"
  | "loyalty_reward"
  | "referral_offer"
  | "limited_time_promo"
  | "first_purchase_offer"
  | "repeat_customer_incentive";

export interface OfferEvaluation {
  originalSellingPrice: number;
  discountAmount: number;
  discountedSellingPrice: number;
  estimatedProductCost: number | null;
  originalProfitPerUnit: number | null;
  estimatedProfitAfterDiscount: number | null;
  profitMarginAfterDiscountPercent: number | null;
  breakEvenAdditionalUnits: number | null;
  breakEvenRevenueNeeded: number | null;
  safetyLevel: "safe" | "caution" | "high_risk" | "insufficient_cost_data";
  warnings: string[];
  assumptions: string[];
  missingInputs: string[];
}

export interface Offer {
  id: string;
  businessId: string;
  productId: string | null;
  title: string;
  strategyType: OfferStrategyType;
  discountValue: number;
  discountUnit: "percent" | "fixed";
  objective: BusinessGoal;
  targetAudience: string;
  rationale: string;
  terms: string;
  evaluation: OfferEvaluation;
  sourceMode: OperatingMode;
  createdAt: string;
}

export interface AnalyticsRecord {
  id: string;
  businessId: string;
  campaignId: string | null;
  campaignName: string;
  dateRangeStart: string;
  dateRangeEnd: string;
  impressions: number;
  reach: number;
  engagement: number;
  clicks: number;
  conversions: number;
  spend: number;
  revenue: number;
  repeatCustomers: number | null;
  productCostTotal: number | null;
  isDemoData: boolean;
  notes: string;
  createdAt: string;
}

export interface CalculatedMetrics {
  impressions: number;
  reach: number;
  engagement: number;
  clicks: number;
  conversions: number;
  spend: number;
  revenue: number;
  ctrPercent: number | null;
  conversionRatePercent: number | null;
  engagementRatePercent: number | null;
  cpa: number | null;
  roas: number | null;
  roiPercent: number | null;
  netReturnBeforeProductCost: number;
  repeatCustomerRatePercent: number | null;
  metricNotes: string[];
}

export interface ImprovementRecommendation {
  id: string;
  campaignId: string | null;
  campaignName: string;
  observedIssue: string;
  supportingEvidence: string;
  possibleExplanation: string;
  recommendedAction: string;
  priority: "high" | "medium" | "low";
  expectedBenefit: string;
  uncertaintyOrLimitation: string;
  targetPage: string;
}

export interface NextBestAction {
  id: string;
  title: string;
  priorityScore: number;
  priorityLevel: "high" | "medium" | "low";
  whatIsRecommended: string;
  whySuitable: string;
  influencingInputs: string[];
  nextStepLabel: string;
  targetRoute: string;
  howToMeasure: string;
  scoringBreakdown: {
    objectiveAlignment: number;
    urgency: number;
    financialImpactOrRisk: number;
    dataReadiness: number;
    budgetFit: number;
    effortEase: number;
  };
}

export interface CoachReply {
  answer: string;
  reasoningSummary: string;
  influencingContext: string[];
  suggestedActions: Array<{
    label: string;
    route: string;
    requiresConfirmation: boolean;
    actionType?: "create_campaign_draft" | "create_content_draft" | "navigate";
    prefill?: Record<string, unknown>;
  }>;
  howToMeasure: string;
  sourceMode: OperatingMode;
}

export interface AiStatus {
  geminiConfigured: boolean;
  model: string;
  activeMode: OperatingMode;
  lastError: string | null;
}

export interface WorkspaceData {
  business: BusinessProfile;
  products: Product[];
  segments: CustomerSegment[];
  campaigns: Campaign[];
  contents: GeneratedContent[];
  offers: Offer[];
  analytics: AnalyticsRecord[];
  metrics: CalculatedMetrics;
  improvements: ImprovementRecommendation[];
  nextBestActions: NextBestAction[];
  aiStatus: AiStatus;
}

export const GOAL_LABELS: Record<BusinessGoal, string> = {
  increase_sales: "Increase Sales",
  attract_new_customers: "Attract New Customers",
  improve_retention: "Improve Customer Retention",
  promote_new_products: "Promote New Products",
  increase_brand_awareness: "Increase Brand Awareness",
  improve_repeat_purchases: "Improve Repeat Purchases",
};

export const ALL_CHANNELS: MarketingChannel[] = [
  "Instagram",
  "Facebook",
  "WhatsApp Business",
  "Google Business Profile",
  "Local Flyers & In-Store",
  "Email / SMS",
];

export const ALL_TONES: BrandTone[] = [
  "Warm & Friendly",
  "Modern & Crisp",
  "Playful & Energetic",
  "Premium & Curated",
  "Trustworthy & Local",
];
