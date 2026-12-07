import React from "react";

export function AboutPage() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
      <div className="page-header">
        <div>
          <h1>Business Model & Strategic Positioning</h1>
          <p className="page-subtitle">
            Commercial viability, target customer segments, fair competitor comparison, and scalability roadmap for
            MarketMate AI.
          </p>
        </div>
      </div>

      <section className="grid-2">
        <article className="card">
          <h2 style={{ fontSize: "1.1rem" }}>1. Target Customers</h2>
          <p style={{ fontSize: "0.9rem", fontWeight: 600, color: "var(--primary)", marginBottom: "0.35rem" }}>
            Primary Segment (Local Micro & Small Businesses)
          </p>
          <ul style={{ margin: "0 0 0.75rem", paddingLeft: "1.2rem", fontSize: "0.88rem" }}>
            <li>Local cafés, neighborhood restaurants, and cloud kitchens</li>
            <li>Home-based bakeries, handmade craft sellers, and boutique retail shops</li>
            <li>Independent service providers (salons, tutors, repair shops, fitness studios)</li>
          </ul>
          <p style={{ fontSize: "0.9rem", fontWeight: 600, color: "var(--primary)", marginBottom: "0.35rem" }}>
            Secondary Segment (Growth Enablers)
          </p>
          <ul style={{ margin: 0, paddingLeft: "1.2rem", fontSize: "0.88rem" }}>
            <li>Multi-outlet local retail chains managing store-level promotions</li>
            <li>Freelance social-media coordinators supporting neighborhood merchants</li>
          </ul>
        </article>

        <article className="card">
          <h2 style={{ fontSize: "1.1rem" }}>2. Proposed Revenue Model</h2>
          <p className="field-hint" style={{ marginTop: 0 }}>
            Note: The tiers below represent a proposed pricing strategy and have not yet been commercially validated in live market trials.
          </p>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Proposed Plan</th>
                  <th>Target Tier</th>
                  <th>Included Value</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>
                    <strong>Starter (Free)</strong>
                  </td>
                  <td>₹0 / month (Proposed)</td>
                  <td>1 business profile, deterministic campaign/offer math, limited AI generations</td>
                </tr>
                <tr>
                  <td>
                    <strong>Growth Pro</strong>
                  </td>
                  <td>₹399 / month (Proposed)</td>
                  <td>Higher live AI quota, regional language packs, full analytics CSV history</td>
                </tr>
                <tr>
                  <td>
                    <strong>Multi-Store</strong>
                  </td>
                  <td>₹999 / month (Proposed)</td>
                  <td>Multiple business workspaces, team seats, consolidated cross-store insights</td>
                </tr>
              </tbody>
            </table>
          </div>
        </article>
      </section>

      <section className="card">
        <h2 style={{ fontSize: "1.1rem" }}>3. Small Business Benefits</h2>
        <div className="grid-3">
          <div>
            <strong>Saves Time & Agency Fees</strong>
            <p className="field-hint">
              Eliminates blank-page stress by generating platform-ready Instagram, Facebook, and WhatsApp promos tailored
              to your exact products.
            </p>
          </div>
          <div>
            <strong>Prevents Loss-Making Discounts</strong>
            <p className="field-hint">
              Deterministic margin and break-even checks flag unprofitable discounts before you publish an offer.
            </p>
          </div>
          <div>
            <strong>Turns Numbers Into Next Steps</strong>
            <p className="field-hint">
              Explains CTR, Conversion Rate, and ROAS in plain English and recommends concrete fixes when clicks do not
              convert into orders.
            </p>
          </div>
        </div>
      </section>

      <section className="card">
        <h2 style={{ fontSize: "1.1rem" }}>4. Fair Competitor Comparison</h2>
        <p className="field-hint" style={{ marginTop: 0 }}>
          Compares product categories based on publicly known tool orientations; individual SaaS pricing varies by region and
          plan.
        </p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Capability</th>
                <th>Generic AI Chatbots</th>
                <th>Design-Only Tools</th>
                <th>Enterprise Marketing Suites</th>
                <th>MarketMate AI</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Business & Margin Context</td>
                <td>Manual re-prompting needed</td>
                <td>Minimal</td>
                <td>CRM-heavy setup</td>
                <td>Shared across every tool</td>
              </tr>
              <tr>
                <td>Discount Profitability Guardrails</td>
                <td>Prone to arithmetic guesses</td>
                <td>Not included</td>
                <td>Rarely built for micro-shops</td>
                <td>Deterministic break-even & loss warnings</td>
              </tr>
              <tr>
                <td>Campaign + Analytics Loop</td>
                <td>Disconnected</td>
                <td>Content-focused</td>
                <td>High learning curve</td>
                <td>Integrated bottleneck diagnosis</td>
              </tr>
              <tr>
                <td>Small-Shop Ease of Use</td>
                <td>Prompt-engineering required</td>
                <td>Good for visuals</td>
                <td>Complex for beginners</td>
                <td>Guided onboarding & plain language</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="card">
        <h2 style={{ fontSize: "1.1rem" }}>5. Scalability & Expansion Roadmap</h2>
        <div className="grid-2">
          <div>
            <h3 style={{ fontSize: "0.95rem", color: "var(--primary)" }}>Implemented Today</h3>
            <ul style={{ margin: 0, paddingLeft: "1.2rem", fontSize: "0.88rem" }}>
              <li>Multi-business SQLite persistence with isolated workspace records</li>
              <li>Hybrid Gemini AI + deterministic rule fallback architecture</li>
              <li>CSV analytics import & date-range filtering</li>
              <li>Language parameter propagation across Content Studio & Profile</li>
            </ul>
          </div>
          <div>
            <h3 style={{ fontSize: "0.95rem", color: "var(--text-muted)" }}>Planned Future Expansion</h3>
            <ul style={{ margin: 0, paddingLeft: "1.2rem", fontSize: "0.88rem" }}>
              <li>Native regional UI translations (Hindi, Marathi, Tamil, Kannada, Bengali)</li>
              <li>Optional OAuth integrations with Meta Business Suite & Google Business APIs</li>
              <li>PostgreSQL migration path & multi-user authentication for team accounts</li>
              <li>Category-specific seasonal calendars (festivals, local events)</li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
