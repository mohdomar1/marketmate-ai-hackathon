import React, { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  BarChart3,
  Briefcase,
  Building2,
  Compass,
  Info,
  LayoutDashboard,
  Megaphone,
  Menu,
  MessageSquareHeart,
  Percent,
  Settings,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { useWorkspace } from "../context/WorkspaceContext";
import { ModeBadge } from "./ModeBadge";

const NAV_ITEMS = [
  { to: "/", label: "Overview & Demo", icon: Compass, end: true },
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/profile", label: "Business & Products", icon: Building2 },
  { to: "/audience", label: "Audience Intelligence", icon: Users },
  { to: "/campaigns", label: "Campaign Planner", icon: Megaphone },
  { to: "/content", label: "AI Content Studio", icon: Sparkles },
  { to: "/offers", label: "Offers & Profitability", icon: Percent },
  { to: "/analytics", label: "Analytics & Insights", icon: BarChart3 },
  { to: "/coach", label: "AI Marketing Coach", icon: MessageSquareHeart },
  { to: "/about", label: "Business Model", icon: Briefcase },
  { to: "/settings", label: "Settings & Help", icon: Settings },
];

export function Layout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { businesses, activeBusinessId, workspace, selectBusiness, loading, error } = useWorkspace();
  const navigate = useNavigate();

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <aside className={`sidebar ${menuOpen ? "open" : ""}`} aria-label="Primary Navigation">
        <div className="brand-mark">
          <span className="brand-icon" aria-hidden="true">
            <Sparkles size={18} />
          </span>
          <div>
            <div>MarketMate AI</div>
            <div style={{ fontSize: "0.72rem", fontWeight: 500, color: "var(--text-muted)" }}>
              Smart Small Business Partner
            </div>
          </div>
          {menuOpen && (
            <button
              type="button"
              className="btn btn-sm mobile-menu-btn"
              style={{ marginLeft: "auto" }}
              onClick={() => setMenuOpen(false)}
              aria-label="Close navigation menu"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <nav>
          <ul className="nav-list">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
                    onClick={() => setMenuOpen(false)}
                  >
                    <Icon size={17} aria-hidden="true" />
                    <span>{item.label}</span>
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </nav>

        <div style={{ marginTop: "auto", paddingTop: "1rem", borderTop: "1px solid var(--border-light)" }}>
          <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginBottom: "0.35rem" }}>
            Operating Mode
          </div>
          <ModeBadge mode={workspace?.aiStatus.activeMode ?? "deterministic_fallback"} />
          {workspace?.business.isDemo && (
            <div style={{ marginTop: "0.5rem", fontSize: "0.76rem", color: "var(--info)" }}>
              <Info size={12} style={{ verticalAlign: "middle", marginRight: 4 }} aria-hidden="true" />
              Viewing labeled demo fixture
            </div>
          )}
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="btn btn-sm mobile-menu-btn"
              onClick={() => setMenuOpen((o) => !o)}
              aria-label="Open navigation menu"
              aria-expanded={menuOpen}
            >
              <Menu size={18} />
            </button>

            <label htmlFor="active-business-select" style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>
              Active Business:
            </label>
            <select
              id="active-business-select"
              value={activeBusinessId ?? ""}
              onChange={(e) => selectBusiness(e.target.value)}
              style={{ width: "auto", minWidth: "210px", maxWidth: "300px" }}
              aria-label="Select active business workspace"
            >
              {businesses.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} {b.isDemo ? "(Demo)" : ""} — {b.currency}
                  {b.monthlyBudget}
                </option>
              ))}
            </select>
          </div>

          <div className="topbar-right">
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={() => navigate("/onboarding")}
            >
              + New Business
            </button>
          </div>
        </header>

        <main id="main-content" className="page-content" tabIndex={-1}>
          {error && (
            <div className="alert alert-danger" role="alert" style={{ marginBottom: "1rem" }}>
              <strong>Connection / Load Issue:</strong> {error}
            </div>
          )}
          {loading && !workspace ? (
            <div className="card" role="status" aria-live="polite">
              Loading MarketMate AI workspace…
            </div>
          ) : (
            <Outlet />
          )}
        </main>
      </div>
    </div>
  );
}
