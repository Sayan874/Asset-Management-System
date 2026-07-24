import React from "react";

function PieChart({ title, data }) {
  const entries = Object.entries(data).slice(0, 6);
  const total = entries.reduce((sum, [, value]) => sum + value, 0);
  const colors = [
    "#3b82f6",
    "#10b981",
    "#f97316",
    "#ef4444",
    "#8b5cf6",
    "#ec4899",
  ];

  let accumulated = 0;
  const gradientStops = entries.map(([, value], index) => {
    const start = accumulated;
    const end = accumulated + (value / total) * 100;
    accumulated = end;
    return `${colors[index % colors.length]} ${start}% ${end}%`;
  });

  const conicGradient = `conic-gradient(${gradientStops.join(", ")})`;

  return (
    <section className="glass-panel pie-chart-card">
      <h2 className="panel-title">{title}</h2>
      <div className="pie-chart-container">
        {total > 0 ? (
          <>
            <div
              className="pie-chart"
              style={{ background: conicGradient }}
              role="img"
              aria-label={`${title}: ${entries
                .map(([label, value]) => `${label} ${value}`)
                .join(", ")}`}
            >
              <span>{total}</span>
              <small>assets</small>
            </div>
            <ul className="pie-chart-legend">
              {entries.map(([label, value], index) => (
                <li key={label}>
                  <span
                    className="legend-color"
                    style={{ backgroundColor: colors[index % colors.length] }}
                  ></span>
                  <div className="legend-label">
                    <strong>{label}</strong>
                    <span>
                      {value} ({Math.round((value / total) * 100)}%)
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <div className="empty-state">No chart data yet.</div>
        )}
      </div>
    </section>
  );
}

export default PieChart;
