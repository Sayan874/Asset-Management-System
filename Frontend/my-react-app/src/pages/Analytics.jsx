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
  asset_name:
    asset.asset_name ?? asset.name ?? asset.assetName ?? "Unnamed asset",
  asset_type: asset.asset_type ?? asset.type ?? asset.assetType ?? "Unknown",
  status:
    asset.status ?? asset.asset_status ?? asset.assetStatus ?? "Available",
  department: asset.department ?? asset.dept ?? "",
  emp_id:
    asset.emp_id ?? asset.empId ?? asset.employee_id ?? asset.employeeId ?? "",
  vendor: asset.vendor ?? "",
  purchase_date: asset.purchase_date ?? asset.purchaseDate ?? "",
  warranty_expiry: asset.warranty_expiry ?? asset.warrantyExpiry ?? "",
  purchase_cost: Number(asset.purchase_cost ?? asset.cost ?? 0),
  current_market_value: Number(
    asset.current_market_value ?? asset.currentMarketValue ?? 0,
  ),
});

const normalizeMaintenance = (request = {}) => ({
  _id: request._id ?? request.id ?? request.request_id ?? "",
  asset_id: request.asset_id ?? request.assetId ?? "",
  status: request.status ?? "Open",
  priority: request.priority ?? "Medium",
  estimated_cost: Number(request.estimated_cost ?? request.estimatedCost ?? 0),
});

const groupByCount = (items, key) =>
  items.reduce((groups, item) => {
    const value = item[key] || "Unassigned";
    groups[value] = (groups[value] || 0) + 1;
    return groups;
  }, {});

function Analytics({ theme, toggleTheme }) {
  const [assets, setAssets] = useState([]);
  const [maintenance, setMaintenance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchAnalytics = async () => {
    setLoading(true);
    setError("");

    try {
      const [assetResponse, maintenanceResponse] = await Promise.all([
        fetch(`${API_BASE_URL}/assets`),
        fetch(`${API_BASE_URL}/maintenance`),
      ]);
      const [assetData, maintenanceData] = await Promise.all([
        assetResponse.json(),
        maintenanceResponse.json(),
      ]);

      if (!assetResponse.ok)
        throw new Error(assetData?.message || "Unable to load assets.");

      setAssets(Array.isArray(assetData) ? assetData.map(normalizeAsset) : []);
      setMaintenance(
        maintenanceResponse.ok && Array.isArray(maintenanceData)
          ? maintenanceData.map(normalizeMaintenance)
          : [],
      );
    } catch (err) {
      setError(err.message || "Unable to load analytics.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const analytics = useMemo(() => {
    const totalValue = assets.reduce(
      (sum, asset) => sum + asset.purchase_cost,
      0,
    );
    const active = assets.filter((asset) =>
      ["Available", "In Use"].includes(asset.status),
    ).length;
    const warrantyRisk = assets.filter((asset) => {
      if (!asset.warranty_expiry) return false;
      const days =
        (new Date(asset.warranty_expiry).getTime() - Date.now()) / 86400000;
      return days >= 0 && days <= 45;
    }).length;
    const maintenanceCost = maintenance.reduce(
      (sum, request) => sum + request.estimated_cost,
      0,
    );
    const utilization = assets.length
      ? Math.round(
          (assets.filter((asset) => asset.status === "In Use").length /
            assets.length) *
            100,
        )
      : 0;

    return {
      cards: [
        ["Total Assets", assets.length, "Portfolio records"],
        [
          "Portfolio Value",
          `$${totalValue.toLocaleString()}`,
          "Purchase value",
        ],
        ["Asset Utilization", `${utilization}%`, "In-use assets"],
        ["Warranty Risk", warrantyRisk, "Expiring in 45 days"],
        [
          "Maintenance Cost",
          `$${maintenanceCost.toLocaleString()}`,
          "Estimated workload",
        ],
        [
          "System Health",
          `${assets.length ? Math.round((active / assets.length) * 100) : 0}%`,
          "Available or in use",
        ],
      ],
      type: groupByCount(assets, "asset_type"),
      department: groupByCount(assets, "department"),
      status: groupByCount(assets, "status"),
      vendor: groupByCount(assets, "vendor"),
      employees: groupByCount(assets, "emp_id"),
      lifecycle: {
        New: assets.filter((asset) =>
          String(asset.purchase_date || "").startsWith(
            new Date().toISOString().slice(0, 4),
          ),
        ).length,
        Active: active,
        Maintenance: assets.filter((asset) => asset.status === "Maintenance")
          .length,
        Retired: assets.filter((asset) => asset.status === "Retired").length,
      },
    };
  }, [assets, maintenance]);

  return (
    <div className="enterprise-shell">
      <Sidebar activePage="analytics" />
      <div className="main-column">
        <Topbar title="Analytics" theme={theme} toggleTheme={toggleTheme} />
        <main className="page-content">
          <div className="page-header">
            <div>
              <h1>Asset Analytics</h1>
              <p>
                Executive insight into asset growth, utilization, lifecycle
                health, employee allocation, warranty risk, and maintenance
                performance.
              </p>
            </div>
          </div>

          <section className="metrics-grid">
            {analytics.cards.map(([label, value, caption]) => (
              <article className="metric-card" key={label}>
                <span>{label}</span>
                <strong>{loading ? "..." : value}</strong>
                <small>{caption}</small>
              </article>
            ))}
          </section>

          {error && (
            <div className="toast error">
              ! <span>{error}</span>
            </div>
          )}

          <section className="analytics-pie-grid">
            <PieChart title="Vendor Distribution" data={analytics.vendor} />
            <PieChart
              title="Department Distribution"
              data={analytics.department}
            />
            <PieChart title="Asset Type Distribution" data={analytics.type} />
            <PieChart
              title="Asset Status Distribution"
              data={analytics.status}
            />
            <PieChart
              title="Top Employee Allocations"
              data={analytics.employees}
            />
            <PieChart
              title="Asset Lifecycle Analysis"
              data={analytics.lifecycle}
            />
          </section>
        </main>
      </div>
    </div>
  );
}

export default Analytics;
