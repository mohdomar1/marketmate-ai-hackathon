import React, { useState } from "react";
import { Download, RotateCcw, ShieldCheck, Trash2 } from "lucide-react";
import { api } from "../api";
import { useWorkspace } from "../context/WorkspaceContext";
import { ModeBadge } from "../components/ModeBadge";

export function SettingsPage() {
  const { workspace, refreshAll } = useWorkspace();
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  if (!workspace) return null;
  const { business, aiStatus } = workspace;

  const handleResetDemos = async () => {
    setErr(null);
    setMsg(null);
    try {
      const res = await api.resetDemos();
      await refreshAll(res.businesses[0]?.id);
      setMsg("All three official demonstration scenarios (Café, Home Bakery, Clothing Store) have been reset cleanly.");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed to reset demos");
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(workspace, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${business.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-marketmate-export.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDeleteCurrent = async () => {
    if (business.isDemo) {
      setErr("Demo scenarios cannot be permanently deleted here; use 'Reset Demo Scenarios' to restore defaults.");
      return;
    }
    if (!window.confirm(`Permanently delete "${business.name}" and all its campaigns, products, and analytics?`)) {
      return;
    }
    await api.deleteBusiness(business.id);
    await refreshAll();
    setMsg(`Deleted business workspace "${business.name}".`);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
      <div className="page-header">
        <div>
          <h1>Settings, Data Management & Help</h1>
          <p className="page-subtitle">
            Inspect AI operating mode, manage demo/custom workspace data, and review plain-language marketing formulas.
          </p>
        </div>
      </div>

      {msg && (
        <div className="alert alert-success" role="status">
          {msg}
        </div>
      )}
      {err && (
        <div className="alert alert-danger" role="alert">
          {err}
        </div>
      )}

      <section className="grid-2">
        <article className="card">
          <h2 style={{ fontSize: "1.1rem", marginBottom: "0.5rem" }}>AI Operating Mode Status</h2>
          <div style={{ marginBottom: "0.65rem" }}>
            <ModeBadge mode={aiStatus.activeMode} />
          </div>
          <p style={{ fontSize: "0.9rem", margin: "0 0 0.5rem" }}>
            {aiStatus.geminiConfigured
              ? `Live Gemini API is configured on the backend server (${aiStatus.model}). Financial, discount, and analytics formulas remain 100% deterministic.`
              : "No server-side GEMINI_API_KEY is configured. MarketMate AI is operating in transparent Deterministic Intelligence Mode so evaluators and business owners can use every workflow without a paid key."}
          </p>
          {aiStatus.lastError && (
            <div className="field-hint">Last AI provider note: {aiStatus.lastError}</div>
          )}
        </article>

        <article className="card">
          <h2 style={{ fontSize: "1.1rem", marginBottom: "0.75rem" }}>Workspace & Demo Data Controls</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
            <button type="button" className="btn" onClick={handleExportJson}>
              <Download size={16} aria-hidden="true" /> Export Current Workspace (JSON)
            </button>
            <button type="button" className="btn" onClick={handleResetDemos}>
              <RotateCcw size={16} aria-hidden="true" /> Reset Official Demo Scenarios
            </button>
            {!business.isDemo && (
              <button type="button" className="btn btn-danger" onClick={handleDeleteCurrent}>
                <Trash2 size={16} aria-hidden="true" /> Delete Custom Business ({business.name})
              </button>
            )}
          </div>
        </article>
      </section>

      <section className="card">
        <h2 style={{ fontSize: "1.1rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <ShieldCheck size={18} color="var(--primary)" aria-hidden="true" /> Security & Privacy Commitments
        </h2>
        <ul style={{ margin: "0.5rem 0 0", paddingLeft: "1.2rem", fontSize: "0.9rem" }}>
          <li>API keys remain strictly server-side and are never bundled into browser assets or returned by endpoints.</li>
          <li>MarketMate AI never stores customer PII (no individual phone numbers, emails, or addresses required).</li>
          <li>All database queries use parameterized SQLite statements and strict Zod input validation.</li>
          <li>The AI Marketing Coach never auto-publishes ads, sends spam messages, or spends marketing funds.</li>
        </ul>
      </section>

      <section className="card">
        <h2 style={{ fontSize: "1.1rem" }}>Plain-Language Marketing Metric Glossary</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Metric</th>
                <th>Formula</th>
                <th>What It Means for Your Shop</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <strong>CTR (Click-Through Rate)</strong>
                </td>
                <td>(Clicks ÷ Impressions) × 100</td>
                <td>Share of people who saw your post/ad and clicked to learn more.</td>
              </tr>
              <tr>
                <td>
                  <strong>Conversion Rate</strong>
                </td>
                <td>(Conversions ÷ Clicks) × 100</td>
                <td>Share of clickers who actually bought, booked, or messaged to order.</td>
              </tr>
              <tr>
                <td>
                  <strong>CPA (Cost Per Acquisition)</strong>
                </td>
                <td>Campaign Spend ÷ Conversions</td>
                <td>Average marketing cost spent to win one customer order.</td>
              </tr>
              <tr>
                <td>
                  <strong>ROAS (Return on Ad Spend)</strong>
                </td>
                <td>Revenue ÷ Campaign Spend</td>
                <td>Revenue earned per ₹1 / $1 spent on promotion (above 1.0x covers ad spend, not product cost).</td>
              </tr>
              <tr>
                <td>
                  <strong>True ROI (%)</strong>
                </td>
                <td>((Revenue − Spend − Product Cost) ÷ (Spend + Product Cost)) × 100</td>
                <td>Actual percentage profit after subtracting both ad spend and product costs (shown only when cost is entered).</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
