import type {
  AnalyticsRecord,
  BusinessProfile,
  CalculatedMetrics,
  Campaign,
  CoachReply,
  CustomerSegment,
  GeneratedContent,
  ImprovementRecommendation,
  Offer,
  OperatingMode,
  Product,
  WorkspaceData,
} from "./types";

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    ...init,
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(body.error || `Request failed (${res.status})`);
  }
  return body as T;
}

export const api = {
  listBusinesses: () => request<{ businesses: BusinessProfile[] }>("/api/businesses"),
  getWorkspace: (businessId: string) => request<WorkspaceData>(`/api/businesses/${businessId}`),
  createBusiness: (data: Record<string, unknown>) =>
    request<{ business: BusinessProfile }>("/api/businesses", { method: "POST", body: JSON.stringify(data) }),
  updateBusiness: (id: string, data: Record<string, unknown>) =>
    request<{ business: BusinessProfile }>(`/api/businesses/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteBusiness: (id: string) =>
    request<{ deleted: boolean }>(`/api/businesses/${id}`, { method: "DELETE" }),
  resetDemos: () => request<{ reset: boolean; businesses: BusinessProfile[] }>("/api/demo/reset", { method: "POST" }),

  addProduct: (businessId: string, data: Record<string, unknown>) =>
    request<{ product: Product }>(`/api/businesses/${businessId}/products`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  deleteProduct: (businessId: string, productId: string) =>
    request<{ deleted: boolean }>(`/api/businesses/${businessId}/products/${productId}`, { method: "DELETE" }),

  generateSegments: (businessId: string) =>
    request<{ segments: CustomerSegment[]; sourceMode: OperatingMode }>("/api/segments/generate", {
      method: "POST",
      body: JSON.stringify({ businessId }),
    }),

  generateCampaign: (data: Record<string, unknown>) =>
    request<{ campaign: Campaign; sourceMode: OperatingMode }>("/api/campaigns/generate", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateCampaign: (businessId: string, campaignId: string, data: Record<string, unknown>) =>
    request<{ campaign: Campaign }>(`/api/businesses/${businessId}/campaigns/${campaignId}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),
  deleteCampaign: (businessId: string, campaignId: string) =>
    request<{ deleted: boolean }>(`/api/businesses/${businessId}/campaigns/${campaignId}`, { method: "DELETE" }),

  generateContent: (data: Record<string, unknown>) =>
    request<{ content: GeneratedContent; sourceMode: OperatingMode }>("/api/content/generate", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateContent: (businessId: string, contentId: string, data: Record<string, unknown>) =>
    request<{ content: GeneratedContent }>(`/api/businesses/${businessId}/contents/${contentId}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  deleteContent: (businessId: string, contentId: string) =>
    request<{ deleted: boolean }>(`/api/businesses/${businessId}/contents/${contentId}`, { method: "DELETE" }),

  evaluateOffer: (data: Record<string, unknown>) =>
    request<{ offer: Offer }>("/api/offers/evaluate", { method: "POST", body: JSON.stringify(data) }),
  deleteOffer: (businessId: string, offerId: string) =>
    request<{ deleted: boolean }>(`/api/businesses/${businessId}/offers/${offerId}`, { method: "DELETE" }),

  getAnalytics: (businessId: string, startDate?: string, endDate?: string) => {
    const params = new URLSearchParams();
    if (startDate) params.set("startDate", startDate);
    if (endDate) params.set("endDate", endDate);
    const qs = params.toString();
    return request<{ records: AnalyticsRecord[]; metrics: CalculatedMetrics; improvements: ImprovementRecommendation[] }>(
      `/api/businesses/${businessId}/analytics${qs ? `?${qs}` : ""}`
    );
  },
  addAnalytics: (data: Record<string, unknown>) =>
    request<{ record: AnalyticsRecord; metrics: CalculatedMetrics; improvements: ImprovementRecommendation[] }>(
      "/api/analytics",
      { method: "POST", body: JSON.stringify(data) }
    ),
  deleteAnalytics: (businessId: string, recordId: string) =>
    request<{ deleted: boolean }>(`/api/businesses/${businessId}/analytics/${recordId}`, { method: "DELETE" }),

  askCoach: (businessId: string, question: string) =>
    request<{ reply: CoachReply }>("/api/coach/ask", {
      method: "POST",
      body: JSON.stringify({ businessId, question }),
    }),
};
