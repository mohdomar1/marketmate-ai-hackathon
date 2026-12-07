import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertTriangle, BarChart3, Plus, Trash2, Upload } from "lucide-react";
import { api } from "../api";
import { useWorkspace } from "../context/WorkspaceContext";
import { AccessibleBarChart } from "../components/AccessibleBarChart";
import type { AnalyticsRecord, CalculatedMetrics, ImprovementRecommendation } from "../types";

export function AnalyticsPage() {
  const { workspace, refreshWorkspace } = useWorkspace();
  const navigate = useNavigate();

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [records, setRecords] = useState<AnalyticsRecord[]>([]);
  const [metrics, setMetrics] = useState<CalculatedMetrics | null>(null);
  const [improvements, setImprovements] = useState<ImprovementRecommendation[]>([]);

  // Form state
  const [campaignId, setCampaignId] = useState("");
  const [campaignName, setCampaignName] = useState("");
  const [dateRangeStart, setDateRangeStart] = useState("2026-12-01");
  const [dateRangeEnd, setDateRangeEnd] = useState("2026-12-07");
  const [impressions, setImpressions] = useState("1500");
  const [reach, setReach] = useState("1200");
  const [engagement, setEngagement] = useState("85");
  const [clicks, setClicks] = useState("60");
  const [conversions, setConversions] = useState("8");
  const [spend, setSpend] = useState("500");
  const [revenue, setRevenue] = useState("1920");
  const [repeatCustomers, setRepeatCustomers] = useState("");
  const [productCostTotal, setProductCostTotal] = useState("");
  const [notes, setNotes] = useState("");

  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const business = workspace?.business;

  useEffect(() => {
    if (!workspace) return;
    setRecords(workspace.analytics);
    setMetrics(workspace.metrics);
    setImprovements(workspace.improvements);
  }, [workspace]);

  if (!workspace || !business || !metrics) return null;
  const currency = business.currency;

  const applyFilter = async () => {
    setError(null);
    try {
      const res = await api.getAnalytics(business.id, startDate || undefined, endDate || undefined);
      setRecords(res.records);
      setMetrics(res.metrics);
      setImprovements(res.improvements);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Filter failed");
    }
  };

  const handleAddRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatusMsg(null);
    try {
      const selectedCamp = workspace.campaigns.find((c) => c.id === campaignId);
      await api.addAnalytics({
        businessId: business.id,
        campaignId: campaignId || null,
        campaignName: campaignName.trim() || selectedCamp?.name || "Manual Campaign Entry",
        dateRangeStart,
        dateRangeEnd,
        impressions: Number(impressions),
        reach: Number(reach),
        engagement: Number(engagement),
        clicks: Number(clicks),
        conversions: Number(conversions),
        spend: Number(spend),
        revenue: Number(revenue),
        repeatCustomers: repeatCustomers.trim() === "" ? null : Number(repeatCustomers),
        productCostTotal: productCostTotal.trim() === "" ? null : Number(productCostTotal),
        notes,
      });
      setCampaignName("");
      setNotes("");
      setStatusMsg("Campaign performance record saved and analyzed.");
      await refreshWorkspace();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid analytics input");
    }
  };

  const handleCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setStatusMsg(null);
    try {
      if (file.size > 128 * 1024) {
        throw new Error("CSV file must be smaller than 128 KB.");
      }
      const text = await file.text();
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length < 2) {
        throw new Error("CSV must contain a header row and at least one data row.");
      }
      let imported = 0;
      for (let i = 1; i < Math.min(lines.length, 21); i++) {
        const cols = lines[i].split(",").map((c) => c.trim());
        if (cols.length < 10) continue;
        await api.addAnalytics({
          businessId: business.id,
          campaignId: null,
          campaignName: cols[0] || `Imported Row ${i}`,
          dateRangeStart: cols[1],
          dateRangeEnd: cols[2],
          impressions: Number(cols[3]),
          reach: Number(cols[4]),
          engagement: Number(cols[5]),
          clicks: Number(cols[6]),
          conversions: Number(cols[7]),
          spend: Number(cols[8]),
          revenue: Number(cols[9]),
          repeatCustomers: cols[10] ? Number(cols[10]) : null,
          productCostTotal: cols[11] ? Number(cols[11]) : null,
          notes: "Imported via CSV",
        });
        imported++;
      }
      setStatusMsg(`Imported ${imported} campaign performance record(s) from CSV.`);
      await refreshWorkspace();
    } catch (err) {
      setError(err instanceof Error ? err.message : "CSV import failed");
    } finally {
      e.target.value = "";
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Delete analytics record "${name}"?`)) return;
    await api.deleteAnalytics(business.id, id);
    await refreshWorkspace();
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
      <div className="page-header">
        <div>
          <h1>Marketing Analytics & Performance Improvements</h1>
          <p className="page-subtitle">
            Deterministic marketing KPIs with zero-denominator safety and evidence-based improvement diagnostics.
          </p>
        </div>
        <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap" }}>
          <label htmlFor="ana-start" className="sr-only">
            Filter start date
          </label>
          <input
            id="ana-start"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            style={{ width: "auto" }}
          />
          <label htmlFor="ana-end" className="sr-only">
            Filter end date
          </label>
          <input
            id="ana-end"
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            style={{ width: "auto" }}
          />
          <button type="button" className="btn btn-sm" onClick={applyFilter}>
            Apply Date Filter
          </button>
          {(startDate || endDate) && (
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                setStartDate("");
                setEndDate("");
                setRecords(workspace.analytics);
                setMetrics(workspace.metrics);
                setImprovements(workspace.improvements);
              }}
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}
      {statusMsg && (
        <div className="alert alert-success" role="status">
          {statusMsg}
        </div>
      )}

      {records.some((r) => r.isDemoData) && (
        <div className="alert alert-info">
          <BarChart3 size={18} style={{ flexShrink: 0 }} aria-hidden="true" />
          <span>
            Records badged <strong>Demo Sample</strong> are demonstration fixtures so you can inspect analytics and
            improvement recommendations immediately. Add your own numbers below to evaluate real campaigns.
          </span>
        </div>
      )}

      {/* KPI Grid */}
      <section aria-label="Calculated Marketing Metrics" className="grid-4">
        <div className="card">
          <div className="kpi-label">Impressions & Reach</div>
          <div className="kpi-value">{metrics.impressions.toLocaleString()}</div>
          <div className="field-hint">Reach: {metrics.reach.toLocaleString()} · Eng: {metrics.engagement}</div>
        </div>
        <div className="card">
          <div className="kpi-label">CTR (Click-Through Rate)</div>
          <div className="kpi-value">{metrics.ctrPercent !== null ? `${metrics.ctrPercent}%` : "N/A"}</div>
          <div className="field-hint">Clicks ÷ Impressions × 100 ({metrics.clicks} clicks)</div>
        </div>
        <div className="card">
          <div className="kpi-label">Conversion Rate & CPA</div>
          <div className="kpi-value">
            {metrics.conversionRatePercent !== null ? `${metrics.conversionRatePercent}%` : "N/A"}
          </div>
          <div className="field-hint">
            {metrics.conversions} orders · CPA: {metrics.cpa !== null ? `${currency}${metrics.cpa}` : "N/A"}
          </div>
        </div>
        <div className="card">
          <div className="kpi-label">ROAS & True ROI</div>
          <div className="kpi-value">{metrics.roas !== null ? `${metrics.roas}x` : "N/A"}</div>
          <div className="field-hint">
            Rev {currency}
            {metrics.revenue} / Spend {currency}
            {metrics.spend} · ROI: {metrics.roiPercent !== null ? `${metrics.roiPercent}%` : "Needs cost data"}
          </div>
        </div>
      </section>

      {metrics.metricNotes.length > 0 && (
        <div className="card" style={{ background: "var(--surface-alt)" }}>
          <strong style={{ fontSize: "0.88rem" }}>Calculation Notes & Edge-Case Handling:</strong>
          <ul style={{ margin: "0.35rem 0 0", paddingLeft: "1.2rem", fontSize: "0.85rem", color: "var(--text-muted)" }}>
            {metrics.metricNotes.map((n, i) => (
              <li key={i}>{n}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Accessible Chart + Funnel Comparison */}
      <div className="grid-2">
        <AccessibleBarChart
          title="Marketing Funnel Summary"
          description="Compares total impressions, clicks, and conversions across filtered records."
          data={[
            { label: "Impressions", value: metrics.impressions, displayValue: metrics.impressions.toLocaleString() },
            { label: "Reach", value: metrics.reach, displayValue: metrics.reach.toLocaleString() },
            { label: "Engagement", value: metrics.engagement, displayValue: metrics.engagement.toLocaleString() },
            { label: "Clicks", value: metrics.clicks, displayValue: metrics.clicks.toLocaleString() },
            { label: "Conversions", value: metrics.conversions, displayValue: metrics.conversions.toLocaleString() },
          ]}
        />
        <AccessibleBarChart
          title="Spend vs Revenue by Campaign"
          description="Compares recorded revenue generated against campaign expenditure."
          unitPrefix={currency}
          data={records.slice(0, 6).map((r) => ({
            label: r.campaignName,
            value: r.revenue,
            displayValue: `${currency}${r.revenue.toLocaleString()} (spend ${currency}${r.spend.toLocaleString()})`,
          }))}
        />
      </div>

      {/* Requirement 7: Performance-Based Improvements */}
      <section className="card" aria-labelledby="improvements-heading">
        <h2 id="improvements-heading" style={{ fontSize: "1.15rem", marginBottom: "0.75rem" }}>
          Performance-Based Improvement Recommendations
        </h2>
        <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
          {improvements.map((imp) => (
            <article
              key={imp.id}
              style={{
                border: "1px solid var(--border-light)",
                borderRadius: 8,
                padding: "0.9rem",
                background: "var(--bg)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                  <AlertTriangle
                    size={16}
                    color={imp.priority === "high" ? "var(--danger)" : "var(--warning)"}
                    aria-hidden="true"
                  />
                  <strong>{imp.observedIssue}</strong>
                </div>
                <span
                  className={`badge ${
                    imp.priority === "high"
                      ? "badge-red"
                      : imp.priority === "medium"
                        ? "badge-amber"
                        : "badge-green"
                  }`}
                >
                  {imp.priority.toUpperCase()} PRIORITY · {imp.campaignName}
                </span>
              </div>
              <div style={{ marginTop: "0.5rem", fontSize: "0.88rem", display: "grid", gap: "0.3rem" }}>
                <div>
                  <strong>Supporting Evidence:</strong> {imp.supportingEvidence}
                </div>
                <div>
                  <strong>Possible Explanation:</strong> {imp.possibleExplanation}
                </div>
                <div>
                  <strong>Recommended Action:</strong> {imp.recommendedAction}
                </div>
                <div>
                  <strong>Expected Benefit:</strong> {imp.expectedBenefit}
                </div>
                <div className="field-hint">
                  <strong>Uncertainty / Limitation:</strong> {imp.uncertaintyOrLimitation}
                </div>
              </div>
              <button
                type="button"
                className="btn btn-sm btn-primary"
                style={{ marginTop: "0.6rem" }}
                onClick={() => navigate(imp.targetPage)}
              >
                Apply Improvement
              </button>
            </article>
          ))}
        </div>
      </section>

      {/* Recorded Campaigns Table */}
      <section className="card" aria-labelledby="records-table-heading">
        <h2 id="records-table-heading" style={{ fontSize: "1.15rem", marginBottom: "0.75rem" }}>
          Campaign Performance Log ({records.length})
        </h2>
        {records.length === 0 ? (
          <p className="field-hint">No performance records match the current filter.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Campaign</th>
                  <th>Dates</th>
                  <th>Impr.</th>
                  <th>Clicks</th>
                  <th>Conv.</th>
                  <th>Spend</th>
                  <th>Revenue</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {records.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <strong>{r.campaignName}</strong>{" "}
                      {r.isDemoData && <span className="badge badge-blue">Demo Sample</span>}
                    </td>
                    <td>
                      {r.dateRangeStart} → {r.dateRangeEnd}
                    </td>
                    <td>{r.impressions.toLocaleString()}</td>
                    <td>{r.clicks.toLocaleString()}</td>
                    <td>{r.conversions}</td>
                    <td>
                      {currency}
                      {r.spend}
                    </td>
                    <td>
                      {currency}
                      {r.revenue}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-sm"
                        aria-label={`Delete analytics record ${r.campaignName}`}
                        onClick={() => handleDelete(r.id, r.campaignName)}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Add / Import Form */}
      <section className="card" aria-labelledby="log-perf-heading">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.75rem", flexWrap: "wrap", marginBottom: "0.75rem" }}>
          <h2 id="log-perf-heading" style={{ margin: 0, fontSize: "1.15rem" }}>
            Enter or Import Campaign Performance Data
          </h2>
          <label className="btn btn-sm" style={{ cursor: "pointer" }}>
            <Upload size={14} aria-hidden="true" /> Import CSV
            <input type="file" accept=".csv,text/csv" className="sr-only" onChange={handleCsvUpload} />
          </label>
        </div>
        <p className="field-hint" style={{ marginTop: 0 }}>
          CSV columns: campaignName,dateStart(YYYY-MM-DD),dateEnd(YYYY-MM-DD),impressions,reach,engagement,clicks,conversions,spend,revenue
        </p>

        <form onSubmit={handleAddRecord} className="form-grid">
          <div className="form-field">
            <label htmlFor="an-camp">Link Existing Campaign (optional)</label>
            <select id="an-camp" value={campaignId} onChange={(e) => setCampaignId(e.target.value)}>
              <option value="">Custom / Standalone Entry</option>
              {workspace.campaigns.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label htmlFor="an-name">Campaign Name *</label>
            <input
              id="an-name"
              type="text"
              placeholder="e.g., Week 1 WhatsApp Offer"
              value={campaignName}
              onChange={(e) => setCampaignName(e.target.value)}
              required={!campaignId}
            />
          </div>
          <div className="form-field">
            <label htmlFor="an-start">Start Date *</label>
            <input
              id="an-start"
              type="date"
              required
              value={dateRangeStart}
              onChange={(e) => setDateRangeStart(e.target.value)}
            />
          </div>
          <div className="form-field">
            <label htmlFor="an-end">End Date *</label>
            <input
              id="an-end"
              type="date"
              required
              value={dateRangeEnd}
              onChange={(e) => setDateRangeEnd(e.target.value)}
            />
          </div>
          <div className="form-field">
            <label htmlFor="an-imp">Impressions *</label>
            <input id="an-imp" type="number" min={0} required value={impressions} onChange={(e) => setImpressions(e.target.value)} />
          </div>
          <div className="form-field">
            <label htmlFor="an-reach">Reach *</label>
            <input id="an-reach" type="number" min={0} required value={reach} onChange={(e) => setReach(e.target.value)} />
          </div>
          <div className="form-field">
            <label htmlFor="an-eng">Engagement (likes/shares/replies) *</label>
            <input id="an-eng" type="number" min={0} required value={engagement} onChange={(e) => setEngagement(e.target.value)} />
          </div>
          <div className="form-field">
            <label htmlFor="an-clicks">Clicks *</label>
            <input id="an-clicks" type="number" min={0} required value={clicks} onChange={(e) => setClicks(e.target.value)} />
          </div>
          <div className="form-field">
            <label htmlFor="an-conv">Conversions / Orders *</label>
            <input id="an-conv" type="number" min={0} required value={conversions} onChange={(e) => setConversions(e.target.value)} />
          </div>
          <div className="form-field">
            <label htmlFor="an-spend">Campaign Spend ({currency}) *</label>
            <input id="an-spend" type="number" min={0} step="0.01" required value={spend} onChange={(e) => setSpend(e.target.value)} />
          </div>
          <div className="form-field">
            <label htmlFor="an-rev">Revenue ({currency}) *</label>
            <input id="an-rev" type="number" min={0} step="0.01" required value={revenue} onChange={(e) => setRevenue(e.target.value)} />
          </div>
          <div className="form-field">
            <label htmlFor="an-rep">Repeat Customers / Product Cost Total (optional)</label>
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <input
                id="an-rep"
                type="number"
                min={0}
                placeholder="Repeat buyers"
                value={repeatCustomers}
                onChange={(e) => setRepeatCustomers(e.target.value)}
              />
              <input
                aria-label="Total Product Cost"
                type="number"
                min={0}
                step="0.01"
                placeholder="Product cost total"
                value={productCostTotal}
                onChange={(e) => setProductCostTotal(e.target.value)}
              />
            </div>
          </div>
          <div className="form-field full" style={{ alignItems: "flex-end" }}>
            <button type="submit" className="btn btn-primary">
              <Plus size={16} aria-hidden="true" /> Record Performance Data
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
