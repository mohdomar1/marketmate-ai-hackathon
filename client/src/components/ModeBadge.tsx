import React from "react";
import type { OperatingMode } from "../types";

export function ModeBadge({ mode, compact = false }: { mode: OperatingMode; compact?: boolean }) {
  if (mode === "live_ai") {
    return (
      <span className="badge badge-green" title="Generated using live Gemini API + deterministic business validation">
        {compact ? "Live AI" : "Live Gemini AI + Rules"}
      </span>
    );
  }
  if (mode === "demo_fixture") {
    return (
      <span className="badge badge-blue" title="Clearly labeled demonstration scenario fixture">
        {compact ? "Demo Fixture" : "Demo Sample Data"}
      </span>
    );
  }
  return (
    <span
      className="badge badge-amber"
      title="Deterministic Marketing Intelligence Engine (no external API key required)"
    >
      {compact ? "Rule Engine" : "Deterministic Intelligence Mode"}
    </span>
  );
}
