import React from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, AlertTriangle, CheckCircle2, Megaphone, MessageSquareHeart, Percent, Sparkles } from "lucide-react";
import { useWorkspace } from "../context/WorkspaceContext";
import { GOAL_LABELS } from "../types";
import { ModeBadge } from "../components/ModeBadge";

export function DashboardPage() {
  const { workspace } = useWorkspace();
  const navigate = useNavigate();

  if (!workspace) {
    return (
      <div className="card">
        <h1>Welcome to MarketMate AI</h1>
        <p>No business profile selected yet.</p>
        <button type="button" className="btn btn-primary" onClick={() => navigate("/onboarding")}>
          Create Your Business Profile
        </button>
      </div>
    );
  }

  const { business, products, campaigns, metrics, nextBestActions, improvements, aiStatus } = workspace;
  const currency = business.currency;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
      <div className="page-header">
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexWrap: "wrap" }}>
            <h1 style={{ margin: 0 }}>{business.name}</h1>
            {business.isDemo && <span className="badge badge-blue">Demo Scenario</span>}
            <ModeBadge mode={aiStatus.activeMode} />
          </div>
          <p className="page-subtitle">
            {business.category} · {business.location} · Budget: {currency}
            {business.monthlyBudget.toLocaleString()}/mo · Goal: {GOAL_LABELS[business.primaryGoal]}
          </p>
        </div>
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          <button type="button" className="btn" onClick={() => navigate("/profile")}>
            Edit Business
          </button>
          <button type="button" className="btn btn-primary" onClick={() => navigate("/coach")}>
            <MessageSquareHeart size={16} aria-hidden="true" /> Ask AI Coach
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <section aria-label="Marketing Overview Metrics" className="grid-4">
        <div className="card">
          <div className="kpi-label">Catalog & Campaigns</div>
          <div className="kpi-value">
            {products.length} / {campaigns.length}
          </div>
          <div className="field-hint">Products listed · Active/saved campaigns</div>
        </div>
        <div className="card">
          <div className="kpi-label">Click-Through Rate (CTR)</div>
          <div className="kpi-value">{metrics.ctrPercent !== null ? `${metrics.ctrPercent}%` : "N/A"}</div>
          <div className="field-hint">
            {metrics.clicks.toLocaleString()} clicks / {metrics.impressions.toLocaleString()} impressions
          </div>
        </div>
        <div className="card">
          <div className="kpi-label">Conversion Rate</div>
          <div className="kpi-value">
            {metrics.conversionRatePercent !== null ? `${metrics.conversionRatePercent}%` : "N/A"}
          </div>
          <div className="field-hint">{metrics.conversions} total conversions</div>
        </div>
        <div className="card">
          <div className="kpi-label">ROAS (Return on Ad Spend)</div>
          <div className="kpi-value">{metrics.roas !== null ? `${metrics.roas}x` : "N/A"}</div>
          <div className="field-hint">
            {currency}
            {metrics.revenue.toLocaleString()} rev on {currency}
            {metrics.spend.toLocaleString()} spend
          </div>
        </div>
      </section>

      {/* Next Best Actions + Quick Actions */}
      <div className="grid-2">
        <section className="card" aria-labelledby="nba-heading">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
            <h2 id="nba-heading" style={{ margin: 0, fontSize: "1.15rem" }}>
              Prioritized Next Best Actions
            </h2>
            <span className="badge badge-slate">Heuristic Ranking</span>
          </div>
          <p className="field-hint" style={{ marginTop: 0, marginBottom: "0.75rem" }}>
            Prioritized deterministically by goal alignment, urgency, financial risk, budget fit, and data readiness.
          </p>

          {nextBestActions.length === 0 ? (
            <div className="alert alert-success">
              <CheckCircle2 size={18} aria-hidden="true" />
              <span>Your workspace foundations are in great shape! Review analytics weekly or ask the Coach for fresh campaign ideas.</span>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              {nextBestActions.map((act) => (
                <div
                  key={act.id}
                  style={{
                    border: "1px solid var(--border-light)",
                    borderRadius: 8,
                    padding: "0.85rem",
                    background: "var(--bg)",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                    <strong style={{ fontSize: "0.95rem" }}>{act.title}</strong>
                    <span
                      className={`badge ${
                        act.priorityLevel === "high"
                          ? "badge-red"
                          : act.priorityLevel === "medium"
                            ? "badge-amber"
                            : "badge-slate"
                      }`}
                    >
                      {act.priorityLevel.toUpperCase()} · {act.priorityScore}/100
                    </span>
                  </div>
                  <p style={{ margin: "0.35rem 0", fontSize: "0.88rem" }}>{act.whySuitable}</p>
                  <div className="field-hint" style={{ marginBottom: "0.5rem" }}>
                    Triggered by: {act.influencingInputs.join(" · ")}
                  </div>
                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    onClick={() => navigate(act.targetRoute)}
                  >
                    {act.nextStepLabel} <ArrowRight size={14} aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <section className="card" aria-labelledby="insights-heading">
            <h2 id="insights-heading" style={{ fontSize: "1.15rem", marginBottom: "0.5rem" }}>
              Top Performance Insight
            </h2>
            {improvements[0] ? (
              <div className={`alert ${improvements[0].priority === "high" ? "alert-warning" : "alert-info"}`}>
                <AlertTriangle size={18} style={{ flexShrink: 0 }} aria-hidden="true" />
                <div>
                  <strong>{improvements[0].observedIssue}</strong>
                  <p style={{ margin: "0.25rem 0", fontSize: "0.86rem" }}>{improvements[0].supportingEvidence}</p>
                  <p style={{ margin: "0.25rem 0 0.5rem", fontSize: "0.86rem" }}>
                    <strong>Action:</strong> {improvements[0].recommendedAction}
                  </p>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => navigate(improvements[0].targetPage)}
                  >
                    Open Recommended Tool
                  </button>
                </div>
              </div>
            ) : (
              <p className="field-hint">Add analytics records to receive diagnostic insights.</p>
            )}
          </section>

          <section className="card" aria-labelledby="quick-actions-heading">
            <h2 id="quick-actions-heading" style={{ fontSize: "1.15rem", marginBottom: "0.75rem" }}>
              Quick Marketing Workflows
            </h2>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
              <button type="button" className="btn btn-sm" onClick={() => navigate("/content")}>
                <Sparkles size={15} aria-hidden="true" /> Generate Promo Post
              </button>
              <button type="button" className="btn btn-sm" onClick={() => navigate("/campaigns")}>
                <Megaphone size={15} aria-hidden="true" /> Plan New Campaign
              </button>
              <button type="button" className="btn btn-sm" onClick={() => navigate("/offers")}>
                <Percent size={15} aria-hidden="true" /> Check Offer Profit
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
