import React, { useEffect, useMemo, useState } from "react";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import PieChart from "./PieChart";

const API_BASE_URL =
  process.env.REACT_APP_API_BASE_URL ||
  `${window.location.protocol}//${window.location.hostname}:8000`;

const normalizeAsset = (asset = {}) => ({
  ...asset,
  _id: asset._id ?? asset.asset_id ?? asset.id ?? "",
  asset_id: asset.asset_id ?? asset.assetId ?? asset.id ?? "",
  asset_name: asset.asset_name ?? asset.name ?? asset.assetName ?? "",
  asset_type: asset.asset_type ?? asset.type ?? asset.assetType ?? "",
  status: asset.status ?? asset.asset_status ?? asset.assetStatus ?? "",
  purchase_date: asset.purchase_date ?? asset.purchaseDate ?? "",
  warranty_expiry: asset.warranty_expiry ?? asset.warrantyExpiry ?? "",
  emp_id:
    asset.emp_id ?? asset.empId ?? asset.employee_id ?? asset.employeeId ?? "",
  department: asset.department ?? asset.dept ?? "Operations",
});

const groupBy = (items, key) =>
  items.reduce((groups, item) => {
    const value = item[key] || "Unassigned";
    groups[value] = (groups[value] || 0) + 1;
    return groups;
  }, {});

const CompactLayoutStyles = () => (
  <style
    dangerouslySetInnerHTML={{
      __html: `
    /* --- GLOBAL COMPACT LAYOUT --- */
    .main-column {
      min-height: 100vh;
      display: flex;
      flex-direction: column;
    }
    .topbar {
      flex-shrink: 0;
    }
    .page-content {
      flex-grow: 1;
      overflow-y: auto;
      overflow-x: hidden;
      display: flex;
      flex-direction: column;
      padding: 0.75rem 1rem 1.5rem;
      gap: 0.75rem;
    }

    /* --- HEADERS & METRICS --- */
    .page-header, .hero-panel {
      padding: 0.6rem 1.25rem;
      flex-shrink: 0;
    }
    .hero-panel h1, .page-header h1 {
      font-size: 1.3rem;
      margin-bottom: 0.1rem;
    }
    .hero-panel .hero-copy {
      font-size: 0.85rem;
      margin-bottom: 0;
      max-width: 70ch;
    }
    .metrics-grid {
      display: grid;
      grid-template-columns: repeat(5, 1fr);
      gap: 0.6rem;
      flex-shrink: 0;
    }
    .metric-card {
      padding: 0.6rem 0.9rem;
    }
    .metric-card span {
      font-size: 0.75rem;
    }
    .metric-card strong {
      font-size: 1.3rem;
      margin: 0.1rem 0;
      display: block;
    }
    .metric-card small {
      font-size: 0.7rem;
    }

    /* --- FULL HEIGHT PANELS & GRIDS --- */
    .glass-panel.full-height {
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    /* --- TABLES --- */
    .asset-table-wrapper {
      flex-grow: 1;
      overflow-y: auto;
      position: relative;
    }
    .asset-table thead {
      position: sticky;
      top: 0;
      z-index: 1;
      background: var(--glass-bg-opaque, rgba(255, 255, 255, 0.85));
    }
    [data-theme="dark"] .asset-table thead {
      background: var(--glass-bg-opaque, rgba(20, 20, 30, 0.85));
    }
    .pagination { flex-shrink: 0; }

    /* --- FORMS & DRAWERS --- */
    .drawer-panel {
      display: flex;
      flex-direction: column;
      height: 100vh;
    }
    .drawer-header, .drawer-panel .modal-actions { flex-shrink: 0; }
    .drawer-content {
      flex-grow: 1;
      overflow-y: auto;
      padding: 1rem 1.5rem;
    }
    .field-grid.three {
        grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
        gap: 0.75rem;
    }
    .field-grid label, .field-grid .field-shell {
        margin-bottom: 0;
    }

    /* --- MAINTENANCE STRIP (horizontal row) --- */
    .maintenance-strip {
      flex-shrink: 0;
    }
    .maintenance-strip .glass-panel {
      padding: 0.6rem 1rem 0.75rem;
    }
    .maintenance-strip .panel-title {
      font-size: 0.9rem;
      margin-bottom: 0.4rem;
    }
    .maintenance-strip .timeline {
      display: flex;
      flex-direction: row;
      gap: 1rem;
      flex-wrap: nowrap;
      overflow: hidden;
    }
    .maintenance-strip .timeline-item {
      flex: 1;
      min-width: 0;
      border-left: 3px solid var(--accent, #3b82f6);
      padding-left: 0.6rem;
    }
    .maintenance-strip .timeline-item strong {
      font-size: 0.82rem;
      display: block;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .maintenance-strip .timeline-item p {
      font-size: 0.75rem;
      margin: 0.1rem 0 0;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      color: var(--text-secondary);
    }

    /* === PIE CHARTS: always 3 in a single row === */
    .charts-row {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 0.75rem;
      flex-shrink: 0;
    }
    .charts-row > .pie-chart-card {
      display: flex;
      flex-direction: column;
      min-height: 220px;
    }
    .pie-chart-container {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 1rem;
      flex-grow: 1;
      padding: 0.5rem 0.75rem;
    }
    .pie-chart {
      width: 110px;
      height: 110px;
      border-radius: 50%;
      flex-shrink: 0;
    }
    .pie-chart-legend {
      list-style: none;
      padding: 0;
      margin: 0;
      display: flex;
      flex-direction: column;
      gap: 0.45rem;
      overflow-y: auto;
      flex-grow: 1;
      min-width: 0;
    }
    .pie-chart-legend li {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }
    .legend-color {
      width: 12px;
      height: 12px;
      border-radius: 3px;
      flex-shrink: 0;
    }
    .legend-label {
      display: flex;
      justify-content: space-between;
      width: 100%;
      gap: 0.75rem;
      font-size: 0.82rem;
    }
    .panel-title {
      font-size: 0.95rem;
    }

    /* --- LINE CHART --- */
    .line-chart-container {
      position: relative;
      padding: 1rem;
      flex-grow: 1;
      min-height: 120px;
    }
    .line-chart-container svg {
      width: 100%;
      height: 100%;
      overflow: visible;
    }
    .line-chart-labels {
        display: flex;
        justify-content: space-between;
        font-size: 0.75rem;
        color: var(--text-secondary);
        padding: 0 0.5rem;
        margin-top: 0.25rem;
    }
    `,
    }}
  />
);

function Dashboard({ theme, toggleTheme }) {
  const [assets, setAssets] = useState([]);
  const [maintenance, setMaintenance] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAssets = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/assets`);
        const data = await response.json();
        setAssets(Array.isArray(data) ? data.map(normalizeAsset) : []);
      } catch {
        setAssets([]);
      } finally {
        setLoading(false);
      }
    };

    fetchAssets();
  }, []);

  useEffect(() => {
    const fetchMaintenance = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/maintenance`);
        const data = await response.json();
        setMaintenance(Array.isArray(data) ? data : []);
      } catch { }
    };
    fetchMaintenance();
  }, []);
  const metrics = useMemo(() => {
    const currentMonth = new Date().toISOString().slice(0, 7);
    const status = groupBy(assets, "status");
    const departments = new Set(
      assets.map((asset) => asset.department).filter(Boolean),
    );
    const employees = new Set(
      assets.map((asset) => asset.emp_id).filter(Boolean),
    );
    const warrantyExpiring = assets.filter((asset) => {
      if (!asset.warranty_expiry) return false;
      const days =
        (new Date(asset.warranty_expiry).getTime() - Date.now()) / 86400000;
      return days >= 0 && days <= 45;
    }).length;

    return [
      ["Total Assets", assets.length, "Complete portfolio"],
      [
        "Active Assets",
        (status.Available || 0) + (status["In Use"] || 0),
        "Ready or assigned",
      ],
      [
        "Assigned Assets",
        assets.filter((asset) => asset.emp_id).length,
        "Employee ownership",
      ],
      ["Departments", departments.size || 1, "Coverage"],
      ["Employees", employees.size, "Assigned users"],
    ];
  }, [assets]);

  const chartData = useMemo(
    () => ({
      type: groupBy(assets, "asset_type"),
      status: groupBy(assets, "status"),
      department: groupBy(assets, "department"),
    }),
    [assets],
  );

  return (
    <div className="enterprise-shell">
      <Sidebar activePage="dashboard" />
      <CompactLayoutStyles />
      <div className="main-column">
        <Topbar title="Dashboard" theme={theme} toggleTheme={toggleTheme} />
        <main className="page-content">
          <section className="hero-panel">
            <div>
              <h1 style={{ fontSize: '2.1rem' }}>Asset Management Dashboard</h1>
            </div>
          </section>

          <section className="metrics-grid">
            {metrics.map(([label, value, caption]) => (
              <article className="metric-card" key={label}>
                <span>{label}</span>
                <strong>{loading ? "..." : value}</strong>
                <small>{caption}</small>
              </article>
            ))}
          </section>

          {/* Maintenance strip — horizontal layout */}
          <div className="maintenance-strip">
            <section className="glass-panel" id="maintenance">
              <h2 className="panel-title">Recent Maintenance Activity</h2>
              <div className="timeline">
                {maintenance.slice(0, 4).map((request) => (
                  <div
                    className="timeline-item"
                    key={request._id || request.request_id}
                  >
                    <strong>{request.title || "Untitled Request"}</strong>
                    <p>
                      {request.asset_name || request.asset_id} · {request.status}
                    </p>
                  </div>
                ))}
                {maintenance.length === 0 && (
                  <div className="empty-state">No maintenance activity to display.</div>
                )}
              </div>
            </section>
          </div>

          {/* All 3 pie charts in a single strict row */}
          <section className="charts-row">
            <PieChart title="Asset Type Distribution" data={chartData.type} />
            <PieChart title="Status Distribution" data={chartData.status} />
            <PieChart title="Department Distribution" data={chartData.department} />
          </section>
        </main>
      </div>
    </div>
  );
}

export default Dashboard;
