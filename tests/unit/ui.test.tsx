// @vitest-environment jsdom
import React from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { MemoryRouter } from "react-router-dom";
import { AccessibleBarChart } from "../../client/src/components/AccessibleBarChart";
import { AboutPage } from "../../client/src/pages/AboutPage";
import { ModeBadge } from "../../client/src/components/ModeBadge";

describe("Accessible UI Components", () => {
  it("toggles AccessibleBarChart between SVG chart and accessible data table", () => {
    render(
      <AccessibleBarChart
        title="Funnel Chart"
        description="Test funnel"
        data={[
          { label: "Impressions", value: 1000, displayValue: "1,000" },
          { label: "Clicks", value: 50, displayValue: "50" },
        ]}
      />
    );

    expect(screen.getByRole("img", { name: /Funnel Chart/i })).toBeInTheDocument();
    const toggleBtn = screen.getByRole("button", { name: /View Accessible Data Table/i });
    fireEvent.click(toggleBtn);
    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(screen.getByText("1,000")).toBeInTheDocument();
  });

  it("renders Business Model & Competitor Comparison page with proposed pricing disclosure", () => {
    render(
      <MemoryRouter>
        <AboutPage />
      </MemoryRouter>
    );

    expect(screen.getByRole("heading", { name: /Business Model & Strategic Positioning/i })).toBeInTheDocument();
    expect(screen.getByText(/proposed pricing strategy/i)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Fair Competitor Comparison/i })).toBeInTheDocument();
  });

  it("displays transparent operating mode badges", () => {
    const { rerender } = render(<ModeBadge mode="deterministic_fallback" />);
    expect(screen.getByText(/Deterministic Intelligence Mode/i)).toBeInTheDocument();

    rerender(<ModeBadge mode="live_ai" />);
    expect(screen.getByText(/Live Gemini AI/i)).toBeInTheDocument();

    rerender(<ModeBadge mode="demo_fixture" />);
    expect(screen.getByText(/Demo Sample Data/i)).toBeInTheDocument();
  });
});
