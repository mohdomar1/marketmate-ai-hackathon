import React from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Megaphone,
  MessageSquareHeart,
  Percent,
  Sparkles,
  Store,
  Users,
} from "lucide-react";
import { useWorkspace } from "../context/WorkspaceContext";

const CORE_CAPABILITIES = [
  {
    icon: Store,
    title: "1. Smart Business & Product Profile",
    desc: "Capture products, prices, profit margins, budget, and local goals in plain language.",
  },
  {
    icon: Sparkles,
    title: "2. Context-Aware Content Studio",
    desc: "Generate tailored Instagram, Facebook, WhatsApp Business, and ad copy—never generic templates.",
  },
  {
    icon: Megaphone,
    title: "3. Intelligent Campaign Planner",
    desc: "Actionable 7–30 day plans with deterministic budget splits across your best channels.",
  },
  {
    icon: Users,
    title: "4. Customer Segmentation",
    desc: "Separates data-backed buyer segments from clearly labeled audience hypotheses.",
  },
  {
    icon: Percent,
    title: "5. Profit-Safe Offers & Discounts",
    desc: "Calculates exact post-discount profit and break-even units—warns before you lose money.",
  },
  {
    icon: BarChart3,
    title: "6. Marketing Performance Analytics",
    desc: "Tracks CTR, Conversion Rate, CPA, ROAS, and ROI with zero-denominator safety.",
  },
  {
    icon: CheckCircle2,
    title: "7. Evidence-Based Improvements",
    desc: "Diagnoses funnel bottlenecks (e.g., high clicks, low sales) with honest uncertainty notes.",
  },
  {
    icon: MessageSquareHeart,
    title: "Signature: AI Marketing Coach",
    desc: "Context-aware Q&A connected to your live profile, catalog, budget, and analytics.",
  },
];

export function LandingPage() {
  const { businesses, selectBusiness } = useWorkspace();
  const navigate = useNavigate();

  const demoScenarios = [
    {
      id: "demo-cafe-roast",
      tag: "Scenario A — Local Café",
      title: "Brew & Bean Corner Café",
      meta: "Budget: ₹2,000/mo · Goal: Weekday Visits · Students & Office Workers",
      highlight: "Shows weekday study combo strategy & diagnoses a low-CTR banner ad.",
    },
    {
      id: "demo-home-bakery",
      tag: "Scenario B — Home Bakery",
      title: "Saffron Crumb Home Bakery",
      meta: "Budget: ₹500/mo · Goal: Online Orders · Local Families & Celebrations",
      highlight: "Focuses ultra-tight ₹500 budget on high-ROI WhatsApp pre-orders.",
    },
    {
      id: "demo-clothing-store",
      tag: "Scenario C — Retail Boutique",
      title: "KalaWeave Boutique",
      meta: "Budget: ₹5,000/mo · Goal: Repeat Purchases · Retail Shoppers",
      highlight: "Targets repeat buying & diagnoses high clicks (310) with low conversions (5).",
    },
  ];

  const handleLaunchDemo = (id: string) => {
    const exists = businesses.some((b) => b.id === id);
    if (exists) {
      selectBusiness(id);
    }
    navigate("/dashboard");
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      <section className="card" style={{ borderLeft: "5px solid var(--primary)" }}>
        <div className="badge badge-green" style={{ marginBottom: "0.75rem" }}>
          Business + AI · Marketing & Web Development
        </div>
        <h1 style={{ fontSize: "2rem", marginBottom: "0.5rem" }}>
          MarketMate AI — Your AI Marketing Partner for Smarter Business Growth
        </h1>
        <p style={{ fontSize: "1.05rem", color: "var(--text-muted)", maxWidth: "780px" }}>
          Small shops, cafés, home bakeries, and local retailers rarely have agency budgets or marketing analysts.
          MarketMate AI turns your business profile, unit costs, and real campaign numbers into personalized campaigns,
          profit-safe discounts, and clear next actions.
        </p>
        <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", marginTop: "1rem" }}>
          <button type="button" className="btn btn-primary" onClick={() => navigate("/onboarding")}>
            Create Your Business Profile <ArrowRight size={16} aria-hidden="true" />
          </button>
          <button type="button" className="btn" onClick={() => navigate("/dashboard")}>
            Open Active Dashboard
          </button>
        </div>
      </section>

      <section aria-labelledby="demo-scenarios-heading">
        <div style={{ marginBottom: "0.75rem" }}>
          <h2 id="demo-scenarios-heading" style={{ marginBottom: "0.25rem" }}>
            Interactive Demo Scenarios (No API Key Required)
          </h2>
          <p className="page-subtitle">
            Explore three distinct small businesses to verify how MarketMate AI adapts strategies, budgets, offers, and
            analytics recommendations to each context. All demo metrics are clearly labeled sample fixtures.
          </p>
        </div>
        <div className="grid-3">
          {demoScenarios.map((demo) => (
            <article key={demo.id} className="card" style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
              <span className="badge badge-blue" style={{ alignSelf: "flex-start" }}>
                {demo.tag}
              </span>
              <h3 style={{ margin: "0.25rem 0 0" }}>{demo.title}</h3>
              <p style={{ margin: 0, fontSize: "0.85rem", fontWeight: 600, color: "var(--primary)" }}>{demo.meta}</p>
              <p style={{ margin: 0, fontSize: "0.88rem", color: "var(--text-muted)" }}>{demo.highlight}</p>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                style={{ marginTop: "auto", alignSelf: "flex-start" }}
                onClick={() => handleLaunchDemo(demo.id)}
              >
                Explore {demo.tag.split("—")[1]?.trim()} Demo
              </button>
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby="how-it-works-heading" className="card">
        <h2 id="how-it-works-heading">Continuous Marketing Intelligence Loop</h2>
        <p className="page-subtitle" style={{ marginBottom: "1rem" }}>
          Unlike disconnected AI prompt tools, every step shares live business context and deterministic financial checks:
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", alignItems: "center", fontSize: "0.88rem", fontWeight: 600 }}>
          {[
            "1. Business & Costs",
            "2. Customer Segments",
            "3. Budget-Aware Campaign",
            "4. Tailored Content",
            "5. Profit-Safe Offer",
            "6. Performance Analytics",
            "7. Evidence-Based Improvements",
          ].map((step, i, arr) => (
            <React.Fragment key={step}>
              <span className="badge badge-slate">{step}</span>
              {i < arr.length - 1 && <span aria-hidden="true">→</span>}
            </React.Fragment>
          ))}
        </div>
      </section>

      <section aria-labelledby="features-heading">
        <h2 id="features-heading">Complete Platform Capabilities</h2>
        <div className="grid-2">
          {CORE_CAPABILITIES.map((cap) => {
            const Icon = cap.icon;
            return (
              <div key={cap.title} className="card" style={{ display: "flex", gap: "0.75rem", alignItems: "flex-start" }}>
                <div
                  style={{
                    padding: "0.5rem",
                    borderRadius: 8,
                    background: "var(--primary-soft)",
                    color: "var(--primary)",
                    flexShrink: 0,
                  }}
                  aria-hidden="true"
                >
                  <Icon size={20} />
                </div>
                <div>
                  <h3 style={{ fontSize: "1rem", margin: "0 0 0.25rem" }}>{cap.title}</h3>
                  <p style={{ margin: 0, fontSize: "0.88rem", color: "var(--text-muted)" }}>{cap.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
