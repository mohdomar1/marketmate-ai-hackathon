import React, { useState } from "react";
import { CheckSquare, Megaphone, Square, Trash2 } from "lucide-react";
import { api } from "../api";
import { useWorkspace } from "../context/WorkspaceContext";
import { GOAL_LABELS, type BusinessGoal, type Campaign } from "../types";
import { ModeBadge } from "../components/ModeBadge";

export function CampaignsPage() {
  const { workspace, refreshWorkspace } = useWorkspace();
  const [productId, setProductId] = useState<string>("");
  const [objective, setObjective] = useState<BusinessGoal | "">("");
  const [budgetOverride, setBudgetOverride] = useState<string>("");
  const [durationDays, setDurationDays] = useState<string>("14");
  const [customFocus, setCustomFocus] = useState<string>("");
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!workspace) return null;
  const { business, products, campaigns } = workspace;
  const currency = business.currency;

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    setError(null);
    try {
      await api.generateCampaign({
        businessId: business.id,
        productId: productId || null,
        objective: objective || business.primaryGoal,
        budgetOverride: budgetOverride.trim() === "" ? business.monthlyBudget : Number(budgetOverride),
        durationDays: Number(durationDays) || 14,
        customFocus,
      });
      setCustomFocus("");
      await refreshWorkspace();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create campaign plan");
    } finally {
      setGenerating(false);
    }
  };

  const handleToggleTask = async (campaign: Campaign, taskId: string) => {
    const updatedTasks = campaign.tasks.map((t) => (t.id === taskId ? { ...t, completed: !t.completed } : t));
    await api.updateCampaign(business.id, campaign.id, { tasks: updatedTasks });
    await refreshWorkspace();
  };

  const handleStatusChange = async (campaign: Campaign, status: Campaign["status"]) => {
    await api.updateCampaign(business.id, campaign.id, { status });
    await refreshWorkspace();
  };

  const handleDelete = async (campaign: Campaign) => {
    if (!window.confirm(`Delete campaign "${campaign.name}"?`)) return;
    await api.deleteCampaign(business.id, campaign.id);
    await refreshWorkspace();
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
      <div className="page-header">
        <div>
          <h1>Intelligent Campaign Planner</h1>
          <p className="page-subtitle">
            Generates tailored campaign plans and deterministic budget splits adapted to {business.name} ({currency}
            {business.monthlyBudget} default budget).
          </p>
        </div>
      </div>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      <form onSubmit={handleGenerate} className="card">
        <h2 style={{ fontSize: "1.1rem", marginBottom: "0.75rem" }}>Create Personalized Campaign Plan</h2>
        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="cp-product">Product / Service Focus</label>
            <select id="cp-product" value={productId} onChange={(e) => setProductId(e.target.value)}>
              <option value="">Auto-select featured ({products[0]?.name ?? business.category})</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({currency}
                  {p.sellingPrice})
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label htmlFor="cp-objective">Campaign Objective</label>
            <select
              id="cp-objective"
              value={objective || business.primaryGoal}
              onChange={(e) => setObjective(e.target.value as BusinessGoal)}
            >
              {Object.entries(GOAL_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label htmlFor="cp-budget">Campaign Budget ({currency})</label>
            <input
              id="cp-budget"
              type="number"
              min={0}
              placeholder={`Default: ${business.monthlyBudget}`}
              value={budgetOverride}
              onChange={(e) => setBudgetOverride(e.target.value)}
            />
          </div>
          <div className="form-field">
            <label htmlFor="cp-days">Duration (Days)</label>
            <input
              id="cp-days"
              type="number"
              min={3}
              max={180}
              value={durationDays}
              onChange={(e) => setDurationDays(e.target.value)}
            />
          </div>
          <div className="form-field full">
            <label htmlFor="cp-focus">Specific Offer or Timing Focus (optional)</label>
            <input
              id="cp-focus"
              type="text"
              placeholder="e.g., Weekend pre-orders or weekday afternoon footfall"
              value={customFocus}
              onChange={(e) => setCustomFocus(e.target.value)}
            />
          </div>
          <div className="form-field full" style={{ alignItems: "flex-end" }}>
            <button type="submit" className="btn btn-primary" disabled={generating}>
              <Megaphone size={16} aria-hidden="true" />
              {generating ? "Generating Campaign…" : "Generate Campaign Plan"}
            </button>
          </div>
        </div>
      </form>

      <section aria-labelledby="saved-campaigns-heading" style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        <h2 id="saved-campaigns-heading" style={{ margin: 0 }}>
          Campaign Workspace ({campaigns.length})
        </h2>
        {campaigns.length === 0 ? (
          <div className="card">No campaigns planned yet. Generate your first context-aware campaign above.</div>
        ) : (
          campaigns.map((camp) => (
            <article key={camp.id} className="card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.75rem", flexWrap: "wrap" }}>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                    <h3 style={{ margin: 0 }}>{camp.name}</h3>
                    <ModeBadge mode={camp.sourceMode} compact />
                  </div>
                  <p className="field-hint" style={{ margin: "0.25rem 0 0" }}>
                    Goal: {GOAL_LABELS[camp.objective]} · Budget: {currency}
                    {camp.totalBudget.toLocaleString()} · Duration: {camp.durationDays} days · Audience:{" "}
                    {camp.targetAudience}
                  </p>
                </div>
                <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
                  <select
                    aria-label={`Status for ${camp.name}`}
                    value={camp.status}
                    onChange={(e) => handleStatusChange(camp, e.target.value as Campaign["status"])}
                    style={{ width: "auto" }}
                  >
                    <option value="planned">Planned</option>
                    <option value="active">Active</option>
                    <option value="paused">Paused</option>
                    <option value="completed">Completed</option>
                  </select>
                  <button
                    type="button"
                    className="btn btn-sm"
                    aria-label={`Delete ${camp.name}`}
                    onClick={() => handleDelete(camp)}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="grid-2" style={{ marginTop: "1rem" }}>
                <div>
                  <h4 style={{ fontSize: "0.92rem", marginBottom: "0.35rem" }}>Promotional Strategy & Reasoning</h4>
                  <p style={{ margin: "0 0 0.5rem", fontSize: "0.9rem" }}>{camp.promotionalStrategy}</p>
                  <p className="field-hint" style={{ margin: 0 }}>
                    <strong>Why this plan:</strong> {camp.reasoning}
                  </p>

                  <h4 style={{ fontSize: "0.92rem", margin: "0.85rem 0 0.35rem" }}>Content Recommendations</h4>
                  <ul style={{ margin: 0, paddingLeft: "1.1rem", fontSize: "0.88rem" }}>
                    {camp.contentRecommendations.map((tip, i) => (
                      <li key={i}>{tip}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h4 style={{ fontSize: "0.92rem", marginBottom: "0.35rem" }}>Suggested Budget Allocation</h4>
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem", marginBottom: "0.85rem" }}>
                    {camp.budgetAllocation.map((b) => (
                      <div
                        key={b.channel}
                        style={{
                          padding: "0.5rem 0.65rem",
                          borderRadius: 6,
                          background: "var(--surface-alt)",
                          fontSize: "0.86rem",
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 600 }}>
                          <span>{b.channel}</span>
                          <span>
                            {currency}
                            {b.amount} ({b.percentage}%)
                          </span>
                        </div>
                        <div className="field-hint">{b.rationale}</div>
                      </div>
                    ))}
                  </div>

                  <h4 style={{ fontSize: "0.92rem", marginBottom: "0.35rem" }}>Actionable Tasks & Success Metrics</h4>
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem", marginBottom: "0.6rem" }}>
                    {camp.tasks.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => handleToggleTask(camp, t.id)}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "0.45rem",
                          textAlign: "left",
                          background: "transparent",
                          border: "none",
                          padding: "0.2rem 0",
                          cursor: "pointer",
                          color: t.completed ? "var(--text-muted)" : "var(--text)",
                          textDecoration: t.completed ? "line-through" : "none",
                          fontSize: "0.87rem",
                        }}
                        aria-pressed={t.completed}
                      >
                        {t.completed ? (
                          <CheckSquare size={16} color="var(--primary)" aria-hidden="true" />
                        ) : (
                          <Square size={16} aria-hidden="true" />
                        )}
                        <span>{t.title}</span>
                      </button>
                    ))}
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>
                    {camp.successMetrics.map((m) => (
                      <span key={m} className="badge badge-slate">
                        KPI: {m}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </article>
          ))
        )}
      </section>
    </div>
  );
}
