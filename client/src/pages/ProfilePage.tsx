import React, { useEffect, useState } from "react";
import { Trash2, Plus, Star } from "lucide-react";
import { api } from "../api";
import { useWorkspace } from "../context/WorkspaceContext";
import {
  ALL_CHANNELS,
  ALL_TONES,
  GOAL_LABELS,
  type BrandTone,
  type BusinessGoal,
  type MarketingChannel,
} from "../types";

export function ProfilePage() {
  const { workspace, refreshAll, refreshWorkspace } = useWorkspace();
  const business = workspace?.business;

  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");
  const [targetCustomers, setTargetCustomers] = useState("");
  const [monthlyBudget, setMonthlyBudget] = useState("0");
  const [currency, setCurrency] = useState("₹");
  const [primaryGoal, setPrimaryGoal] = useState<BusinessGoal>("increase_sales");
  const [preferredChannels, setPreferredChannels] = useState<MarketingChannel[]>(["Instagram"]);
  const [brandTone, setBrandTone] = useState<BrandTone>("Warm & Friendly");
  const [preferredLanguage, setPreferredLanguage] = useState("English");
  const [challenges, setChallenges] = useState("");

  // Product form
  const [pName, setPName] = useState("");
  const [pCat, setPCat] = useState("");
  const [pDesc, setPDesc] = useState("");
  const [pPrice, setPPrice] = useState("");
  const [pCost, setPCost] = useState("");
  const [pMargin, setPMargin] = useState("");
  const [pFeatured, setPFeatured] = useState(true);

  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!business) return;
    setName(business.name);
    setCategory(business.category);
    setLocation(business.location);
    setDescription(business.description);
    setTargetCustomers(business.targetCustomers);
    setMonthlyBudget(String(business.monthlyBudget));
    setCurrency(business.currency);
    setPrimaryGoal(business.primaryGoal);
    setPreferredChannels(business.preferredChannels);
    setBrandTone(business.brandTone);
    setPreferredLanguage(business.preferredLanguage);
    setChallenges(business.challenges);
  }, [business]);

  if (!workspace || !business) return null;

  const toggleChannel = (ch: MarketingChannel) => {
    setPreferredChannels((prev) =>
      prev.includes(ch) ? (prev.length > 1 ? prev.filter((c) => c !== ch) : prev) : [...prev, ch]
    );
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await api.updateBusiness(business.id, {
        name,
        category,
        location,
        description,
        targetCustomers,
        monthlyBudget: Number(monthlyBudget),
        currency,
        primaryGoal,
        preferredChannels,
        brandTone,
        preferredLanguage,
        challenges,
      });
      await refreshAll(business.id);
      setStatusMsg(
        "Business profile saved! All campaigns, content, segments, offers, and coach recommendations now use this updated context."
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save profile");
    } finally {
      setSaving(false);
    }
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await api.addProduct(business.id, {
        name: pName,
        category: pCat || business.category,
        description: pDesc,
        sellingPrice: Number(pPrice),
        costPrice: pCost.trim() === "" ? null : Number(pCost),
        estimatedMarginPercent: pMargin.trim() === "" ? null : Number(pMargin),
        isFeatured: pFeatured,
      });
      setPName("");
      setPCat("");
      setPDesc("");
      setPPrice("");
      setPCost("");
      setPMargin("");
      await refreshWorkspace();
      setStatusMsg("Product added to catalog.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to add product");
    }
  };

  const handleDeleteProduct = async (productId: string, productName: string) => {
    if (!window.confirm(`Remove "${productName}" from your catalog?`)) return;
    await api.deleteProduct(business.id, productId);
    await refreshWorkspace();
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
      <div className="page-header">
        <div>
          <h1>Business Profile & Product Catalog</h1>
          <p className="page-subtitle">
            Changing your category, budget, goal, or product costs updates subsequent AI and deterministic recommendations.
          </p>
        </div>
      </div>

      {statusMsg && (
        <div className="alert alert-success" role="status">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="alert alert-danger" role="alert">
          {errorMsg}
        </div>
      )}

      <form onSubmit={handleSaveProfile} className="card">
        <h2 style={{ fontSize: "1.15rem", marginBottom: "1rem" }}>Business Details</h2>
        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="bp-name">Business Name *</label>
            <input id="bp-name" type="text" required value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="form-field">
            <label htmlFor="bp-category">Business Category *</label>
            <input id="bp-category" type="text" required value={category} onChange={(e) => setCategory(e.target.value)} />
          </div>
          <div className="form-field">
            <label htmlFor="bp-location">Location</label>
            <input id="bp-location" type="text" value={location} onChange={(e) => setLocation(e.target.value)} />
          </div>
          <div className="form-field">
            <label htmlFor="bp-budget">Monthly Budget ({currency})</label>
            <input
              id="bp-budget"
              type="number"
              min={0}
              required
              value={monthlyBudget}
              onChange={(e) => setMonthlyBudget(e.target.value)}
            />
          </div>
          <div className="form-field">
            <label htmlFor="bp-goal">Primary Goal</label>
            <select
              id="bp-goal"
              value={primaryGoal}
              onChange={(e) => setPrimaryGoal(e.target.value as BusinessGoal)}
            >
              {Object.entries(GOAL_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label htmlFor="bp-tone">Brand Tone & Language</label>
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <select
                id="bp-tone"
                value={brandTone}
                onChange={(e) => setBrandTone(e.target.value as BrandTone)}
              >
                {ALL_TONES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <input
                aria-label="Preferred Language"
                type="text"
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value)}
                style={{ width: 130 }}
              />
            </div>
          </div>
          <div className="form-field full">
            <label htmlFor="bp-target">Target Customers *</label>
            <input
              id="bp-target"
              type="text"
              required
              value={targetCustomers}
              onChange={(e) => setTargetCustomers(e.target.value)}
            />
          </div>
          <div className="form-field full">
            <label htmlFor="bp-desc">Business Description *</label>
            <textarea
              id="bp-desc"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div className="form-field full">
            <label htmlFor="bp-challenges">Current Marketing Challenges</label>
            <input
              id="bp-challenges"
              type="text"
              value={challenges}
              onChange={(e) => setChallenges(e.target.value)}
            />
          </div>
          <div className="form-field full">
            <label>Preferred Channels</label>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
              {ALL_CHANNELS.map((ch) => {
                const selected = preferredChannels.includes(ch);
                return (
                  <button
                    key={ch}
                    type="button"
                    className={`btn btn-sm ${selected ? "btn-primary" : ""}`}
                    aria-pressed={selected}
                    onClick={() => toggleChannel(ch)}
                  >
                    {ch}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="form-field full" style={{ alignItems: "flex-end" }}>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Saving…" : "Save Business Profile"}
            </button>
          </div>
        </div>
      </form>

      <section className="card" aria-labelledby="catalog-heading">
        <h2 id="catalog-heading" style={{ fontSize: "1.15rem", marginBottom: "0.75rem" }}>
          Products & Services ({workspace.products.length})
        </h2>

        {workspace.products.length === 0 ? (
          <p className="field-hint">No products added yet. Add your first product below.</p>
        ) : (
          <div className="table-wrap" style={{ marginBottom: "1.25rem" }}>
            <table>
              <thead>
                <tr>
                  <th>Product / Service</th>
                  <th>Category</th>
                  <th>Selling Price</th>
                  <th>Unit Cost</th>
                  <th>Margin</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {workspace.products.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <strong>{p.name}</strong>
                      {p.isFeatured && (
                        <span className="badge badge-green" style={{ marginLeft: 6 }}>
                          <Star size={11} aria-hidden="true" /> Featured
                        </span>
                      )}
                      {p.description && <div className="field-hint">{p.description}</div>}
                    </td>
                    <td>{p.category}</td>
                    <td>
                      {currency}
                      {p.sellingPrice}
                    </td>
                    <td>{p.costPrice !== null ? `${currency}${p.costPrice}` : "Not provided"}</td>
                    <td>
                      {p.estimatedMarginPercent !== null ? `${p.estimatedMarginPercent}%` : "Unknown"}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-sm"
                        aria-label={`Delete ${p.name}`}
                        onClick={() => handleDeleteProduct(p.id, p.name)}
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

        <form onSubmit={handleAddProduct} style={{ borderTop: "1px solid var(--border-light)", paddingTop: "1rem" }}>
          <h3 style={{ fontSize: "1rem", marginBottom: "0.75rem" }}>Add Product or Service</h3>
          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="pr-name">Product Name *</label>
              <input
                id="pr-name"
                type="text"
                required
                placeholder="e.g., Cold Brew Bottle"
                value={pName}
                onChange={(e) => setPName(e.target.value)}
              />
            </div>
            <div className="form-field">
              <label htmlFor="pr-cat">Category</label>
              <input
                id="pr-cat"
                type="text"
                placeholder={business.category}
                value={pCat}
                onChange={(e) => setPCat(e.target.value)}
              />
            </div>
            <div className="form-field">
              <label htmlFor="pr-price">Selling Price ({currency}) *</label>
              <input
                id="pr-price"
                type="number"
                min={1}
                step="0.01"
                required
                value={pPrice}
                onChange={(e) => setPPrice(e.target.value)}
              />
            </div>
            <div className="form-field">
              <label htmlFor="pr-cost">Unit Cost ({currency}) — optional</label>
              <input
                id="pr-cost"
                type="number"
                min={0}
                step="0.01"
                placeholder="Leave blank if unknown"
                value={pCost}
                onChange={(e) => setPCost(e.target.value)}
              />
            </div>
            <div className="form-field">
              <label htmlFor="pr-margin">Or Approximate Margin (%) — optional</label>
              <input
                id="pr-margin"
                type="number"
                min={0}
                max={99}
                step="0.1"
                placeholder="e.g., 55"
                value={pMargin}
                onChange={(e) => setPMargin(e.target.value)}
              />
            </div>
            <div className="form-field">
              <label htmlFor="pr-desc">Short Description</label>
              <input
                id="pr-desc"
                type="text"
                value={pDesc}
                onChange={(e) => setPDesc(e.target.value)}
              />
            </div>
            <div className="form-field full" style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <label style={{ display: "flex", alignItems: "center", gap: "0.45rem", fontWeight: 500 }}>
                <input
                  type="checkbox"
                  checked={pFeatured}
                  onChange={(e) => setPFeatured(e.target.checked)}
                />
                Mark as featured product for campaigns
              </label>
              <button type="submit" className="btn btn-primary">
                <Plus size={16} aria-hidden="true" /> Add Product
              </button>
            </div>
          </div>
        </form>
      </section>
    </div>
  );
}
