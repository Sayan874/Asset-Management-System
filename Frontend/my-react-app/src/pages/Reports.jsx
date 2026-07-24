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
  purchase_date: asset.purchase_date ?? asset.purchaseDate ?? "",
  warranty_expiry: asset.warranty_expiry ?? asset.warrantyExpiry ?? "",
  department: asset.department ?? asset.dept ?? "",
  emp_id:
    asset.emp_id ?? asset.empId ?? asset.employee_id ?? asset.employeeId ?? "",
  purchase_cost: asset.purchase_cost ?? asset.cost ?? "",
});

const groupByCount = (items, key) =>
  items.reduce((groups, item) => {
    const value = item[key] || "Unassigned";
    groups[value] = (groups[value] || 0) + 1;
    return groups;
  }, {});

const statusClass = (status) =>
  `status-pill status-${String(status || "available")
    .toLowerCase()
    .replace(/\s+/g, "-")}`;

const toCsv = (rows) =>
  rows
    .map((row) =>
      row
        .map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`)
        .join(","),
    )
    .join("\n");

function Reports({ theme, toggleTheme }) {
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [department, setDepartment] = useState("All");
  const [assetType, setAssetType] = useState("All");
  const [status, setStatus] = useState("All");

  const fetchAssets = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_BASE_URL}/assets`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data?.message || data?.detail || "Unable to load asset reports.",
        );
      }

      setAssets(Array.isArray(data) ? data.map(normalizeAsset) : []);
    } catch (err) {
      setError(err.message || "Unable to load asset reports.");
      setAssets([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssets();
  }, []);

  const filterOptions = useMemo(() => {
    const collect = (key) => [
      ...new Set(assets.map((asset) => asset[key]).filter(Boolean)),
    ];
    return {
      departments: collect("department"),
      assetTypes: collect("asset_type"),
      statuses: collect("status"),
    };
  }, [assets]);

  const filteredAssets = useMemo(() => {
    const lowered = query.toLowerCase();
    return assets.filter((asset) => {
      const matchesSearch = [
        asset.asset_id,
        asset.asset_name,
        asset.asset_type,
        asset.department,
        asset.status,
        asset.emp_id,
      ]
        .join(" ")
        .toLowerCase()
        .includes(lowered);

      return (
        matchesSearch &&
        (department === "All" || asset.department === department) &&
        (assetType === "All" || asset.asset_type === assetType) &&
        (status === "All" || asset.status === status)
      );
    });
  }, [assets, query, department, assetType, status]);

  const chartData = useMemo(() => {
    const monthlyPurchaseTrend = assets.reduce((months, asset) => {
      if (!asset.purchase_date) return months;
      const month = String(asset.purchase_date).slice(0, 7);
      months[month] = (months[month] || 0) + 1;
      return months;
    }, {});

    return {
      type: groupByCount(assets, "asset_type"),
      department: groupByCount(assets, "department"),
      status: groupByCount(assets, "status"),
      monthly: Object.fromEntries(
        Object.entries(monthlyPurchaseTrend)
          .sort(([a], [b]) => a.localeCompare(b))
          .slice(-8),
      ),
    };
  }, [assets]);

  const reportAssets = useMemo(() => {
    const recent = [...filteredAssets]
      .sort((a, b) =>
        String(b.purchase_date || "").localeCompare(
          String(a.purchase_date || ""),
        ),
      )
      .slice(0, 8);

    const warranty = filteredAssets
      .filter((asset) => asset.warranty_expiry)
      .sort((a, b) =>
        String(a.warranty_expiry).localeCompare(String(b.warranty_expiry)),
      )
      .slice(0, 8);

    const combined = new Map();
    const getKey = (asset) => asset._id || asset.asset_id;
    recent.forEach((asset) => combined.set(getKey(asset), asset));
    warranty.forEach((asset) => combined.set(getKey(asset), asset));
    return Array.from(combined.values());
  }, [filteredAssets]);

  // Export uses filtered data so reports match the current search/filter state.
  const exportReport = (extension) => {
    const headers = [
      "Asset ID",
      "Asset Name",
      "Asset Type",
      "Department",
      "Status",
      "Employee ID",
      "Purchase Date",
      "Warranty Expiry",
      "Purchase Cost",
    ];
    const rows = filteredAssets.map((asset) => [
      asset.asset_id,
      asset.asset_name,
      asset.asset_type,
      asset.department,
      asset.status,
      asset.emp_id,
      asset.purchase_date,
      asset.warranty_expiry,
      asset.purchase_cost,
    ]);
    const blob = new Blob([toCsv([headers, ...rows])], {
      type: "text/csv;charset=utf-8;",
    });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `asset-report.${extension}`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  return (
    <div className="enterprise-shell">
      <Sidebar activePage="reports" />
      <div className="main-column">
        <Topbar title="Reports" theme={theme} toggleTheme={toggleTheme} />
        <main className="page-content">
          <div className="page-header">
            <div>
              <h1>Asset Reports</h1>
              <p>
                Analyze inventory health, warranty exposure, purchase movement,
                department ownership, and lifecycle status from live asset data.
              </p>
            </div>
          </div>

          <section className="glass-panel" style={{ paddingBottom: "0.75rem" }}>
            <div className="table-toolbar">
              <div className="toolbar-group compact-filter-group">
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search reports..."
                  aria-label="Search reports"
                />
                <select
                  value={department}
                  onChange={(event) => setDepartment(event.target.value)}
                >
                  <option value="All" className="placeholder">
                    Department
                  </option>
                  {filterOptions.departments.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
                <select
                  value={assetType}
                  onChange={(event) => setAssetType(event.target.value)}
                >
                  <option value="All" className="placeholder">
                    Asset Type
                  </option>
                  {filterOptions.assetTypes.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
                <select
                  value={status}
                  onChange={(event) => setStatus(event.target.value)}
                >
                  <option value="All" className="placeholder">
                    Status
                  </option>
                  {filterOptions.statuses.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>
              <div className="toolbar-group" style={{ marginLeft: "auto" }}>
                <button
                  className="icon-button"
                  type="button"
                  onClick={() => exportReport("csv")}
                  aria-label="Export CSV"
                  title="Export CSV"
                >
                  ↓
                </button>
                <button
                  className="icon-button"
                  type="button"
                  onClick={() => window.print()}
                  aria-label="Print"
                  title="Print"
                >
                  ⎙
                </button>
              </div>
            </div>
            {error && (
              <div className="toast error">
                ! <span>{error}</span>
              </div>
            )}
          </section>

          <section
            className="glass-panel reports-table-panel"
          >
            <h2 className="panel-title">Asset Details Report</h2>
            {loading ? (
              <div className="skeleton-card">
                <div className="skeleton-line" />
              </div>
            ) : (
              <div className="asset-table-wrapper">
                <table className="asset-table">
                  <thead>
                    <tr>
                      <th>Asset ID</th>
                      <th>Name</th>
                      <th>Type</th>
                      <th>Department</th>
                      <th>Status</th>
                      <th>Employee ID</th>
                      <th>Purchase Date</th>
                      <th>Warranty Expiry</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reportAssets.length === 0 ? (
                      <tr>
                        <td colSpan={8}>
                          <div className="empty-state">
                            No asset data for report.
                          </div>
                        </td>
                      </tr>
                    ) : (
                      reportAssets.map((asset) => (
                        <tr key={asset._id || asset.asset_id}>
                          <td>{asset.asset_id || "-"}</td>
                          <td>{asset.asset_name}</td>
                          <td>{asset.asset_type}</td>
                          <td>{asset.department || "-"}</td>
                          <td>
                            <span className={statusClass(asset.status)}>
                              {asset.status}
                            </span>
                          </td>
                          <td>{asset.emp_id || "-"}</td>
                          <td>{asset.purchase_date || "-"}</td>
                          <td>{asset.warranty_expiry || "-"}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="reports-chart-grid">
            <PieChart title="Asset Type Distribution" data={chartData.type} />
            <PieChart
              title="Department Distribution"
              data={chartData.department}
            />
            <PieChart title="Status Distribution" data={chartData.status} />
            <PieChart title="Monthly Purchases" data={chartData.monthly} />
          </section>
        </main>
      </div>
    </div>
  );
}

export default Reports;
