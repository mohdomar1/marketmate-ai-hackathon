import React, { useState } from "react";
import { Check, Copy, Edit3, RefreshCw, Sparkles, Trash2 } from "lucide-react";
import { api } from "../api";
import { useWorkspace } from "../context/WorkspaceContext";
import {
  ALL_TONES,
  GOAL_LABELS,
  type BrandTone,
  type BusinessGoal,
  type GeneratedContent,
} from "../types";
import { ModeBadge } from "../components/ModeBadge";

const PLATFORMS: GeneratedContent["platform"][] = [
  "Instagram",
  "Facebook",
  "WhatsApp Business",
  "Ad Headline",
  "Product Description",
  "Promo Announcement",
];

export function ContentStudioPage() {
  const { workspace, refreshWorkspace } = useWorkspace();

  const [platform, setPlatform] = useState<GeneratedContent["platform"]>("Instagram");
  const [productId, setProductId] = useState<string>("");
  const [campaignId, setCampaignId] = useState<string>("");
  const [objective, setObjective] = useState<BusinessGoal | "">("");
  const [tone, setTone] = useState<BrandTone | "">("");
  const [language, setLanguage] = useState<string>("");
  const [extraContext, setExtraContext] = useState<string>("");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editHeadline, setEditHeadline] = useState("");
  const [editBody, setEditBody] = useState("");
  const [editCta, setEditCta] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!workspace) return null;
  const { business, products, campaigns, contents } = workspace;

  const handleGenerate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setGenerating(true);
    setError(null);
    try {
      await api.generateContent({
        businessId: business.id,
        productId: productId || null,
        campaignId: campaignId || null,
        platform,
        objective: objective || business.primaryGoal,
        tone: tone || business.brandTone,
        language: language.trim() || business.preferredLanguage,
        extraContext,
      });
      await refreshWorkspace();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate content");
    } finally {
      setGenerating(false);
    }
  };

  const startEdit = (c: GeneratedContent) => {
    setEditingId(c.id);
    setEditHeadline(c.headline);
    setEditBody(c.body);
    setEditCta(c.callToAction);
  };

  const saveEdit = async (c: GeneratedContent) => {
    await api.updateContent(business.id, c.id, {
      headline: editHeadline,
      body: editBody,
      callToAction: editCta,
      hashtags: c.hashtags,
    });
    setEditingId(null);
    await refreshWorkspace();
  };

  const handleCopy = async (c: GeneratedContent) => {
    const fullText = `${c.headline}\n\n${c.body}\n\n${c.callToAction}\n\n${c.hashtags.join(" ")}`;
    await navigator.clipboard.writeText(fullText);
    setCopiedId(c.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleDelete = async (c: GeneratedContent) => {
    if (!window.confirm("Delete this saved content item?")) return;
    await api.deleteContent(business.id, c.id);
    await refreshWorkspace();
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
      <div className="page-header">
        <div>
          <h1>AI Content Studio</h1>
          <p className="page-subtitle">
            Generates personalized social captions, WhatsApp promos, ad headlines, and product descriptions for{" "}
            {business.name}.
          </p>
        </div>
      </div>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      <form onSubmit={handleGenerate} className="card">
        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="cs-platform">Platform / Content Type</label>
            <select
              id="cs-platform"
              value={platform}
              onChange={(e) => setPlatform(e.target.value as GeneratedContent["platform"])}
            >
              {PLATFORMS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label htmlFor="cs-product">Product Spotlight</label>
            <select id="cs-product" value={productId} onChange={(e) => setProductId(e.target.value)}>
              <option value="">Default ({products[0]?.name ?? business.category})</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({business.currency}
                  {p.sellingPrice})
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label htmlFor="cs-objective">Marketing Objective</label>
            <select
              id="cs-objective"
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
            <label htmlFor="cs-tone">Brand Tone</label>
            <select
              id="cs-tone"
              value={tone || business.brandTone}
              onChange={(e) => setTone(e.target.value as BrandTone)}
            >
              {ALL_TONES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label htmlFor="cs-campaign">Link to Campaign (optional)</label>
            <select id="cs-campaign" value={campaignId} onChange={(e) => setCampaignId(e.target.value)}>
              <option value="">None</option>
              {campaigns.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label htmlFor="cs-lang">Language</label>
            <input
              id="cs-lang"
              type="text"
              placeholder={business.preferredLanguage}
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
            />
          </div>
          <div className="form-field full">
            <label htmlFor="cs-extra">Optional Offer / Detail to Include</label>
            <input
              id="cs-extra"
              type="text"
              placeholder="e.g., Valid Tuesday–Thursday 2–6 PM, free Wi-Fi included"
              value={extraContext}
              onChange={(e) => setExtraContext(e.target.value)}
            />
          </div>
          <div className="form-field full" style={{ flexDirection: "row", justifyContent: "flex-end", gap: "0.5rem" }}>
            <button type="submit" className="btn btn-primary" disabled={generating}>
              <Sparkles size={16} aria-hidden="true" />
              {generating ? "Generating…" : "Generate & Save Content"}
            </button>
          </div>
        </div>
      </form>

      <section aria-labelledby="saved-content-heading" style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        <h2 id="saved-content-heading" style={{ margin: 0 }}>
          Content Library ({contents.length})
        </h2>
        {contents.length === 0 ? (
          <div className="card">No content generated yet. Use the form above to generate tailored posts.</div>
        ) : (
          contents.map((c) => (
            <article key={c.id} className="card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", flexWrap: "wrap", marginBottom: "0.65rem" }}>
                <div style={{ display: "flex", gap: "0.45rem", alignItems: "center", flexWrap: "wrap" }}>
                  <span className="badge badge-green">{c.platform}</span>
                  <span className="badge badge-slate">{c.tone}</span>
                  <span className="badge badge-slate">{c.language}</span>
                  <ModeBadge mode={c.sourceMode} compact />
                </div>
                <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                  <button type="button" className="btn btn-sm" onClick={() => handleCopy(c)}>
                    {copiedId === c.id ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                    {copiedId === c.id ? "Copied" : "Copy"}
                  </button>
                  <button type="button" className="btn btn-sm" onClick={() => startEdit(c)}>
                    <Edit3 size={14} aria-hidden="true" /> Edit
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => handleGenerate()}
                    disabled={generating}
                    title="Generate a fresh variation"
                  >
                    <RefreshCw size={14} aria-hidden="true" /> Regenerate
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    aria-label={`Delete content ${c.headline}`}
                    onClick={() => handleDelete(c)}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </button>
                </div>
              </div>

              {editingId === c.id ? (
                <div style={{ display: "flex", flexDirection: "column", gap: "0.65rem" }}>
                  <div className="form-field">
                    <label htmlFor={`edit-hl-${c.id}`}>Headline</label>
                    <input
                      id={`edit-hl-${c.id}`}
                      type="text"
                      value={editHeadline}
                      onChange={(e) => setEditHeadline(e.target.value)}
                    />
                  </div>
                  <div className="form-field">
                    <label htmlFor={`edit-body-${c.id}`}>Body Copy</label>
                    <textarea
                      id={`edit-body-${c.id}`}
                      value={editBody}
                      onChange={(e) => setEditBody(e.target.value)}
                    />
                  </div>
                  <div className="form-field">
                    <label htmlFor={`edit-cta-${c.id}`}>Call to Action</label>
                    <input
                      id={`edit-cta-${c.id}`}
                      type="text"
                      value={editCta}
                      onChange={(e) => setEditCta(e.target.value)}
                    />
                  </div>
                  <div style={{ display: "flex", gap: "0.5rem" }}>
                    <button type="button" className="btn btn-sm btn-primary" onClick={() => saveEdit(c)}>
                      Save Edits
                    </button>
                    <button type="button" className="btn btn-sm" onClick={() => setEditingId(null)}>
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <h3 style={{ fontSize: "1.05rem", margin: "0 0 0.4rem" }}>{c.headline}</h3>
                  <p style={{ whiteSpace: "pre-line", margin: "0 0 0.5rem", fontSize: "0.92rem" }}>{c.body}</p>
                  <p style={{ margin: "0 0 0.45rem", fontWeight: 600, color: "var(--primary)", fontSize: "0.9rem" }}>
                    CTA: {c.callToAction}
                  </p>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem", marginBottom: "0.4rem" }}>
                    {c.hashtags.map((h) => (
                      <span key={h} className="badge badge-blue">
                        {h}
                      </span>
                    ))}
                  </div>
                  <div className="field-hint">{c.contextSummary}</div>
                </>
              )}
            </article>
          ))
        )}
      </section>
    </div>
  );
}
