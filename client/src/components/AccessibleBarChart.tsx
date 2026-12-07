import React, { useState } from "react";

export interface ChartDatum {
  label: string;
  value: number;
  displayValue: string;
}

export function AccessibleBarChart({
  title,
  description,
  data,
  unitPrefix = "",
}: {
  title: string;
  description: string;
  data: ChartDatum[];
  unitPrefix?: string;
}) {
  const [showTable, setShowTable] = useState(false);
  const maxVal = Math.max(1, ...data.map((d) => d.value));

  return (
    <div className="card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
        <div>
          <h3 style={{ margin: 0, fontSize: "1rem" }}>{title}</h3>
          <p className="field-hint" style={{ margin: "0.2rem 0 0" }}>
            {description}
          </p>
        </div>
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => setShowTable((s) => !s)}
          aria-expanded={showTable}
        >
          {showTable ? "View Bar Chart" : "View Accessible Data Table"}
        </button>
      </div>

      {data.length === 0 ? (
        <p className="field-hint" style={{ marginTop: "1rem" }}>
          No data points available to display.
        </p>
      ) : showTable ? (
        <div className="table-wrap" style={{ marginTop: "0.75rem" }}>
          <table>
            <caption className="sr-only">{title}</caption>
            <thead>
              <tr>
                <th scope="col">Metric / Item</th>
                <th scope="col">Value</th>
              </tr>
            </thead>
            <tbody>
              {data.map((d) => (
                <tr key={d.label}>
                  <td>{d.label}</td>
                  <td>{d.displayValue}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div style={{ marginTop: "1rem" }}>
          <svg
            role="img"
            aria-label={`${title}: ${data.map((d) => `${d.label} ${d.displayValue}`).join(", ")}`}
            viewBox={`0 0 640 ${Math.max(120, data.length * 42 + 20)}`}
            style={{ width: "100%", height: "auto", display: "block" }}
          >
            {data.map((d, idx) => {
              const y = 12 + idx * 42;
              const barMaxWidth = 230;
              const barWidth = Math.max(4, (d.value / maxVal) * barMaxWidth);
              return (
                <g key={d.label}>
                  <text x="4" y={y + 18} fontSize="12.5" fill="#0f172a" fontWeight="600">
                    {d.label.length > 22 ? `${d.label.slice(0, 20)}…` : d.label}
                  </text>
                  <rect
                    x="180"
                    y={y + 3}
                    width={barMaxWidth}
                    height="22"
                    rx="4"
                    fill="#e2e8f0"
                  />
                  <rect
                    x="180"
                    y={y + 3}
                    width={barWidth}
                    height="22"
                    rx="4"
                    fill="#0f6b4e"
                  />
                  <text x={180 + barMaxWidth + 12} y={y + 18} fontSize="12.5" fill="#0f172a" fontWeight="600">
                    {unitPrefix && !d.displayValue.startsWith(unitPrefix) ? `${unitPrefix}${d.displayValue}` : d.displayValue}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </div>
  );
}
