import React, { useState } from "react";
import { AlertTriangle, CheckCircle2, Percent, ShieldAlert, Trash2 } from "lucide-react";
import { api } from "../api";
import { useWorkspace } from "../context/WorkspaceContext";
import type { Offer, OfferStrategyType } from "../types";

const STRATEGY_OPTIONS: Array<{ value: OfferStrategyType; label: string }> = [
  { value: "percentage_discount", label: "Percentage Discount (%)" },
  { value: "fixed_discount", label: "Fixed Amount Discount" },
  { value: "product_bundle", label: "Product Bundle" },
  { value: "loyalty_reward", label: "Loyalty Reward" },
  { value: "referral_offer", label: "Referral Offer" },
  { value: "limited_time_promo", label: "Limited-Time Promotion" },
  { value: "first_purchase_offer", label: "First-Purchase Offer" },
  { value: "repeat_customer_incentive", label: "Repeat-Customer Incentive" },
];

export function OffersPage() {
  const { workspace, refreshWorkspace } = useWorkspace();
  const [productId, setProductId] = useState("");
  const [strategyType, setStrategyType] = useState<OfferStrategyType>("percentage_discount");
  const [discountUnit, setDiscountUnit] = useState<"percent" | "fixed">("percent");
  const [discountValue, setDiscountValue] = useState("15");
  const [sellingPriceOverride, setSellingPriceOverride] = useState("");
  const [costPriceOverride, setCostPriceOverride] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!workspace) return null;
  const { business, products, offers } = workspace;
  const currency = business.currency;

  const handleEvaluate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await api.evaluateOffer({
        businessId: business.id,
        productId: productId || null,
        strategyType,
        discountUnit,
        discountValue: Number(discountValue),
        ...(sellingPriceOverride.trim() !== "" ? { sellingPriceOverride: Number(sellingPriceOverride) } : {}),
        ...(costPriceOverride.trim() !== "" ? { costPriceOverride: Number(costPriceOverride) } : {}),
      });
      await refreshWorkspace();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to evaluate offer");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (offer: Offer) => {
    if (!window.confirm(`Delete offer "${offer.title}"?`)) return;
    await api.deleteOffer(business.id, offer.id);
    await refreshWorkspace();
  };

  const safetyBadge = (level: Offer["evaluation"]["safetyLevel"]) => {
    if (level === "safe") return <span className="badge badge-green">Profit-Safe</span>;
    if (level === "caution") return <span className="badge badge-amber">Thin Margin Caution</span>;
    if (level === "high_risk") return <span className="badge badge-red">High Risk / Loss-Making</span>;
    return <span className="badge badge-blue">Missing Cost Data</span>;
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
      <div className="page-header">
        <div>
          <h1>Intelligent Offers & Profitability</h1>
          <p className="page-subtitle">
            Deterministic unit-economics validation ensures discounts never silently erode profits or fabricate missing
            product costs.
          </p>
        </div>
      </div>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      <form onSubmit={handleEvaluate} className="card">
        <h2 style={{ fontSize: "1.1rem", marginBottom: "0.75rem" }}>Evaluate & Create Promotional Offer</h2>
        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="of-product">Select Product</label>
            <select id="of-product" value={productId} onChange={(e) => setProductId(e.target.value)}>
              <option value="">
                {products[0]
                  ? `Featured: ${products[0].name} (${currency}${products[0].sellingPrice})`
                  : "No product selected (use price override)"}
              </option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — Price {currency}
                  {p.sellingPrice}
                  {p.costPrice !== null ? ` / Cost ${currency}${p.costPrice}` : " (No cost entered)"}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label htmlFor="of-strategy">Offer Strategy</label>
            <select
              id="of-strategy"
              value={strategyType}
              onChange={(e) => setStrategyType(e.target.value as OfferStrategyType)}
            >
              {STRATEGY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label htmlFor="of-val">Discount Value</label>
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <input
                id="of-val"
                type="number"
                min={0}
                step="0.5"
                required
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
              />
              <select
                aria-label="Discount Unit"
                value={discountUnit}
                onChange={(e) => setDiscountUnit(e.target.value as "percent" | "fixed")}
                style={{ width: 130 }}
              >
                <option value="percent">% Percent</option>
                <option value="fixed">{currency} Fixed</option>
              </select>
            </div>
          </div>
          <div className="form-field">
            <label htmlFor="of-price-ov">Custom Price / Cost Override (optional)</label>
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <input
                id="of-price-ov"
                type="number"
                min={1}
                placeholder="Selling price"
                value={sellingPriceOverride}
                onChange={(e) => setSellingPriceOverride(e.target.value)}
              />
              <input
                aria-label="Custom Unit Cost Override"
                type="number"
                min={0}
                placeholder="Unit cost"
                value={costPriceOverride}
                onChange={(e) => setCostPriceOverride(e.target.value)}
              />
            </div>
          </div>
          <div className="form-field full" style={{ alignItems: "flex-end" }}>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              <Percent size={16} aria-hidden="true" />
              {submitting ? "Calculating…" : "Evaluate Profitability & Save Offer"}
            </button>
          </div>
        </div>
      </form>

      <section aria-labelledby="saved-offers-heading" style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        <h2 id="saved-offers-heading" style={{ margin: 0 }}>
          Evaluated Offers ({offers.length})
        </h2>
        {offers.length === 0 ? (
          <div className="card">No offers evaluated yet. Test a discount or bundle above.</div>
        ) : (
          offers.map((offer) => {
            const ev = offer.evaluation;
            return (
              <article key={offer.id} className="card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.5rem", flexWrap: "wrap" }}>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                      <h3 style={{ margin: 0 }}>{offer.title}</h3>
                      {safetyBadge(ev.safetyLevel)}
                    </div>
                    <p className="field-hint" style={{ margin: "0.25rem 0 0" }}>
                      {offer.rationale}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn btn-sm"
                    aria-label={`Delete offer ${offer.title}`}
                    onClick={() => handleDelete(offer)}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </button>
                </div>

                {ev.warnings.map((w, idx) => (
                  <div
                    key={idx}
                    className={`alert ${ev.safetyLevel === "high_risk" ? "alert-danger" : "alert-warning"}`}
                    style={{ marginTop: "0.75rem" }}
                    role="alert"
                  >
                    {ev.safetyLevel === "high_risk" ? (
                      <ShieldAlert size={18} style={{ flexShrink: 0 }} aria-hidden="true" />
                    ) : (
                      <AlertTriangle size={18} style={{ flexShrink: 0 }} aria-hidden="true" />
                    )}
                    <span>{w}</span>
                  </div>
                ))}

                {ev.safetyLevel === "safe" && (
                  <div className="alert alert-success" style={{ marginTop: "0.75rem" }}>
                    <CheckCircle2 size={18} style={{ flexShrink: 0 }} aria-hidden="true" />
                    <span>Healthy margin preserved after discount.</span>
                  </div>
                )}

                <div className="grid-4" style={{ marginTop: "0.85rem" }}>
                  <div>
                    <div className="kpi-label">Original → Discounted</div>
                    <div style={{ fontWeight: 700, fontSize: "1.05rem" }}>
                      {currency}
                      {ev.originalSellingPrice} → {currency}
                      {ev.discountedSellingPrice}
                    </div>
                    <div className="field-hint">
                      Discount: {currency}
                      {ev.discountAmount}
                    </div>
                  </div>
                  <div>
                    <div className="kpi-label">Estimated Cost</div>
                    <div style={{ fontWeight: 700, fontSize: "1.05rem" }}>
                      {ev.estimatedProductCost !== null ? `${currency}${ev.estimatedProductCost}` : "Not provided"}
                    </div>
                  </div>
                  <div>
                    <div className="kpi-label">Profit After Discount</div>
                    <div style={{ fontWeight: 700, fontSize: "1.05rem" }}>
                      {ev.estimatedProfitAfterDiscount !== null
                        ? `${currency}${ev.estimatedProfitAfterDiscount} (${ev.profitMarginAfterDiscountPercent}%)`
                        : "Requires cost input"}
                    </div>
                  </div>
                  <div>
                    <div className="kpi-label">Break-Even Volume</div>
                    <div style={{ fontWeight: 700, fontSize: "1.05rem" }}>
                      {ev.breakEvenAdditionalUnits !== null ? `${ev.breakEvenAdditionalUnits} units` : "N/A"}
                    </div>
                    {ev.breakEvenRevenueNeeded !== null && (
                      <div className="field-hint">
                        Target revenue: {currency}
                        {ev.breakEvenRevenueNeeded}
                      </div>
                    )}
                  </div>
                </div>

                {(ev.assumptions.length > 0 || ev.missingInputs.length > 0) && (
                  <div className="field-hint" style={{ marginTop: "0.75rem" }}>
                    {ev.assumptions.join(" ")}
                    {ev.missingInputs.length > 0 && ` Missing: ${ev.missingInputs.join(", ")}.`}
                  </div>
                )}
              </article>
            );
          })
        )}
      </section>
    </div>
  );
}
