import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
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

export function OnboardingPage() {
  const navigate = useNavigate();
  const { refreshAll } = useWorkspace();

  const [step, setStep] = useState<1 | 2>(1);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Local Café & Snacks");
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");
  const [targetCustomers, setTargetCustomers] = useState("Local residents and working professionals");
  const [monthlyBudget, setMonthlyBudget] = useState("1500");
  const [currency, setCurrency] = useState("₹");
  const [primaryGoal, setPrimaryGoal] = useState<BusinessGoal>("attract_new_customers");
  const [preferredChannels, setPreferredChannels] = useState<MarketingChannel[]>([
    "WhatsApp Business",
    "Instagram",
  ]);
  const [brandTone, setBrandTone] = useState<BrandTone>("Warm & Friendly");
  const [preferredLanguage, setPreferredLanguage] = useState("English");
  const [challenges, setChallenges] = useState("");

  // Optional first product
  const [productName, setProductName] = useState("");
  const [productPrice, setProductPrice] = useState("");
  const [productCost, setProductCost] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleChannel = (ch: MarketingChannel) => {
    setPreferredChannels((prev) =>
      prev.includes(ch) ? (prev.length > 1 ? prev.filter((c) => c !== ch) : prev) : [...prev, ch]
    );
  };

  const handleNext = () => {
    if (name.trim().length < 2 || description.trim().length < 5) {
      setError("Please enter your business name (min 2 chars) and a short description (min 5 chars).");
      return;
    }
    setError(null);
    setStep(2);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const { business } = await api.createBusiness({
        name: name.trim(),
        category: category.trim(),
        description: description.trim(),
        location: location.trim() || "Local",
        targetCustomers: targetCustomers.trim(),
        monthlyBudget: Number(monthlyBudget) || 0,
        currency,
        primaryGoal,
        preferredChannels,
        brandTone,
        preferredLanguage: preferredLanguage.trim() || "English",
        challenges: challenges.trim(),
      });

      if (productName.trim().length >= 2 && Number(productPrice) > 0) {
        await api.addProduct(business.id, {
          name: productName.trim(),
          category: category.trim(),
          description: `${productName.trim()} offered by ${business.name}`,
          sellingPrice: Number(productPrice),
          costPrice: productCost.trim() === "" ? null : Number(productCost),
          isFeatured: true,
        });
      }

      // Immediately generate tailored starter segments for the new business
      await api.generateSegments(business.id);
      await refreshAll(business.id);
      navigate("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create business profile");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: 760, margin: "0 auto" }}>
      <div className="page-header">
        <div>
          <h1>Guided Business Onboarding</h1>
          <p className="page-subtitle">
            Step {step} of 2 — Sensible defaults are prefilled so you can start in under a minute.
          </p>
        </div>
      </div>

      {error && (
        <div className="alert alert-danger" role="alert" style={{ marginBottom: "1rem" }}>
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="card">
        {step === 1 ? (
          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="ob-name">Business Name *</label>
              <input
                id="ob-name"
                type="text"
                required
                placeholder="e.g., GreenLeaf Tea House"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label htmlFor="ob-category">Business Category *</label>
              <input
                id="ob-category"
                type="text"
                required
                placeholder="e.g., Café, Home Bakery, Clothing Store"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label htmlFor="ob-location">City / Neighborhood</label>
              <input
                id="ob-location"
                type="text"
                placeholder="e.g., Koramangala, Bengaluru"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label htmlFor="ob-language">Preferred Content Language</label>
              <input
                id="ob-language"
                type="text"
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value)}
              />
            </div>

            <div className="form-field full">
              <label htmlFor="ob-desc">What does your business sell or offer? *</label>
              <textarea
                id="ob-desc"
                required
                placeholder="Describe your signature products, quality, and what makes your shop special."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="form-field full" style={{ flexDirection: "row", justifyContent: "flex-end", gap: "0.75rem" }}>
              <button type="button" className="btn" onClick={() => navigate("/")}>
                Cancel
              </button>
              <button type="button" className="btn btn-primary" onClick={handleNext}>
                Continue to Goals & Budget →
              </button>
            </div>
          </div>
        ) : (
          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="ob-goal">Primary Marketing Goal</label>
              <select
                id="ob-goal"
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
              <label htmlFor="ob-budget">Monthly Marketing Budget ({currency})</label>
              <div style={{ display: "flex", gap: "0.5rem" }}>
                <select
                  aria-label="Currency"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  style={{ width: 72 }}
                >
                  <option value="₹">₹</option>
                  <option value="$">$</option>
                  <option value="€">€</option>
                </select>
                <input
                  id="ob-budget"
                  type="number"
                  min={0}
                  step="50"
                  value={monthlyBudget}
                  onChange={(e) => setMonthlyBudget(e.target.value)}
                />
              </div>
              <span className="field-hint">Enter 0 for a zero-spend organic strategy.</span>
            </div>

            <div className="form-field full">
              <label htmlFor="ob-target">Target Customers *</label>
              <input
                id="ob-target"
                type="text"
                required
                value={targetCustomers}
                onChange={(e) => setTargetCustomers(e.target.value)}
              />
            </div>

            <div className="form-field full">
              <label>Preferred Marketing Channels (choose at least 1)</label>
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

            <div className="form-field">
              <label htmlFor="ob-tone">Brand Voice / Tone</label>
              <select
                id="ob-tone"
                value={brandTone}
                onChange={(e) => setBrandTone(e.target.value as BrandTone)}
              >
                {ALL_TONES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="ob-challenge">Biggest Current Challenge (optional)</label>
              <input
                id="ob-challenge"
                type="text"
                placeholder="e.g., Low weekday traffic"
                value={challenges}
                onChange={(e) => setChallenges(e.target.value)}
              />
            </div>

            <div className="form-field full" style={{ borderTop: "1px solid var(--border-light)", paddingTop: "1rem" }}>
              <h2 style={{ fontSize: "1rem", marginBottom: "0.25rem" }}>Add Your First Featured Product (Optional)</h2>
              <p className="field-hint" style={{ marginTop: 0 }}>
                You can add more products anytime in Business & Products.
              </p>
            </div>

            <div className="form-field">
              <label htmlFor="ob-prod-name">Product / Service Name</label>
              <input
                id="ob-prod-name"
                type="text"
                placeholder="e.g., Masala Chai & Samosa Box"
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label htmlFor="ob-prod-price">Selling Price ({currency}) & Unit Cost ({currency})</label>
              <div style={{ display: "flex", gap: "0.5rem" }}>
                <input
                  id="ob-prod-price"
                  type="number"
                  min={0}
                  placeholder="Selling price"
                  value={productPrice}
                  onChange={(e) => setProductPrice(e.target.value)}
                />
                <input
                  aria-label="Optional Unit Cost"
                  type="number"
                  min={0}
                  placeholder="Unit cost (optional)"
                  value={productCost}
                  onChange={(e) => setProductCost(e.target.value)}
                />
              </div>
            </div>

            <div className="form-field full" style={{ flexDirection: "row", justifyContent: "space-between", gap: "0.75rem" }}>
              <button type="button" className="btn" onClick={() => setStep(1)}>
                ← Back
              </button>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? "Creating Workspace…" : "Create Business & Launch Dashboard"}
              </button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
