import React, { useState } from "react";
import { RefreshCw, Users } from "lucide-react";
import { api } from "../api";
import { useWorkspace } from "../context/WorkspaceContext";
import { ModeBadge } from "../components/ModeBadge";

export function AudiencePage() {
  const { workspace, refreshWorkspace } = useWorkspace();
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!workspace) return null;
  const { business, segments } = workspace;

  const handleGenerate = async () => {
    setGenerating(true);
    setError(null);
    try {
      await api.generateSegments(business.id);
      await refreshWorkspace();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate customer segments");
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
      <div className="page-header">
        <div>
          <h1>Audience Intelligence & Segmentation</h1>
          <p className="page-subtitle">
            Distinguishes verified data-supported segments from AI/rule audience hypotheses for {business.name}.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={handleGenerate} disabled={generating}>
          <RefreshCw size={16} aria-hidden="true" />
          {generating ? "Analyzing Audience…" : "Regenerate Segments"}
        </button>
      </div>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      <div className="alert alert-info">
        <Users size={18} style={{ flexShrink: 0 }} aria-hidden="true" />
        <div>
          <strong>Transparency Guarantee:</strong> Segments labeled{" "}
          <span className="badge badge-green">Data-Supported</span> are grounded in recorded campaign conversions/repeat
          buyer logs. Segments labeled <span className="badge badge-amber">AI / Rule Hypothesis</span> are strategic
          hypotheses inferred from your business category and target description—not invented customer records.
        </div>
      </div>

      {segments.length === 0 ? (
        <div className="card">
          <p>No customer segments generated yet for {business.name}.</p>
          <button type="button" className="btn btn-primary" onClick={handleGenerate}>
            Identify Customer Segments
          </button>
        </div>
      ) : (
        <div className="grid-2">
          {segments.map((seg) => (
            <article key={seg.id} className="card" style={{ display: "flex", flexDirection: "column", gap: "0.65rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.5rem", flexWrap: "wrap" }}>
                <h2 style={{ fontSize: "1.1rem", margin: 0 }}>{seg.name}</h2>
                <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
                  <span
                    className={`badge ${seg.evidenceType === "data_supported" ? "badge-green" : "badge-amber"}`}
                  >
                    {seg.evidenceType === "data_supported" ? "Data-Supported" : "AI / Rule Hypothesis"}
                  </span>
                  <ModeBadge mode={seg.sourceMode} compact />
                </div>
              </div>

              <div className="field-hint">{seg.evidenceSummary}</div>

              <div style={{ fontSize: "0.9rem" }}>
                <strong>Who they are:</strong> {seg.whoTheyAre}
              </div>
              <div style={{ fontSize: "0.9rem" }}>
                <strong>Why relevant:</strong> {seg.whyRelevant}
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", fontSize: "0.82rem" }}>
                <span className="badge badge-slate">Price Sensitivity: {seg.priceSensitivity}</span>
                <span className="badge badge-slate">Frequency: {seg.purchaseFrequency}</span>
                <span className="badge badge-slate">Stage: {seg.lifecycleStage}</span>
              </div>

              <div
                style={{
                  background: "var(--primary-soft)",
                  border: "1px solid var(--primary-border)",
                  borderRadius: 8,
                  padding: "0.65rem",
                  fontSize: "0.88rem",
                }}
              >
                <strong>Recommended Message:</strong> “{seg.recommendedMessage}”
              </div>

              <div style={{ fontSize: "0.88rem" }}>
                <strong>Suitable Channels:</strong> {seg.suitableChannels.join(", ")}
              </div>
              <div style={{ fontSize: "0.88rem" }}>
                <strong>Promotional Approach:</strong> {seg.promotionalApproach}
              </div>
              <div style={{ fontSize: "0.88rem", color: "var(--primary)", fontWeight: 600 }}>
                Potential Value: {seg.potentialBusinessValue}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
