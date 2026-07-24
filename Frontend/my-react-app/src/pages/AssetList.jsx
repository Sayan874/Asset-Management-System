import React, { useEffect, useMemo, useState } from "react";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";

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
  emp_id:
    asset.emp_id ?? asset.empId ?? asset.employee_id ?? asset.employeeId ?? "",
  department: asset.department ?? "Operations",
  category: asset.category ?? "IT Equipment",
});

const statusClass = (status) =>
  `status-pill status-${String(status || "available")
    .toLowerCase()
    .replace(/\s+/g, "-")}`;

function AssetList({ theme, toggleTheme }) {
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All");
  const [category, setCategory] = useState("All");
  const [department, setDepartment] = useState("All");
  const [sort, setSort] = useState({ key: "asset_id", direction: "asc" });
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState([]);

  const fetchAssets = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_BASE_URL}/assets`);
      const data = await response.json();
      setAssets(Array.isArray(data) ? data.map(normalizeAsset) : []);
    } catch {
      setError("Unable to load asset data.");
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
      status: collect("status"),
      category: collect("category"),
      department: collect("department"),
    };
  }, [assets]);

  const filteredAssets = useMemo(() => {
    const lowered = query.toLowerCase();
    return assets
      .filter((asset) => {
        const matchesQuery = Object.values(asset)
          .join(" ")
          .toLowerCase()
          .includes(lowered);
        return (
          matchesQuery &&
          (status === "All" || asset.status === status) &&
          (category === "All" || asset.category === category) &&
          (department === "All" || asset.department === department)
        );
      })
      .sort((a, b) => {
        const first = String(a[sort.key] || "");
        const second = String(b[sort.key] || "");
        return sort.direction === "asc"
          ? first.localeCompare(second)
          : second.localeCompare(first);
      });
  }, [assets, query, status, category, department, sort]);

  const pageSize = 8;
  const totalPages = Math.max(1, Math.ceil(filteredAssets.length / pageSize));
  const visibleAssets = filteredAssets.slice(
    (page - 1) * pageSize,
    page * pageSize,
  );

  const toggleSort = (key) => {
    setSort((current) => ({
      key,
      direction:
        current.key === key && current.direction === "asc" ? "desc" : "asc",
    }));
  };

  const exportCsv = (extension = "csv") => {
    const headers = [
      "Asset ID",
      "Name",
      "Type",
      "Department",
      "Status",
      "Employee",
      "Purchase Date",
      "Warranty",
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
    ]);
    const content = [headers, ...rows]
      .map((row) =>
        row
          .map((value) => `"${String(value || "").replace(/"/g, '""')}"`)
          .join(","),
      )
      .join("\n");
    const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `assets-export.${extension}`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const selectedCount = selected.length;

  return (
    <div className="enterprise-shell">
      <Sidebar activePage="list" />
      <div className="main-column">
        <Topbar title="Assets" theme={theme} toggleTheme={toggleTheme} />
        <main className="page-content">
          <div className="page-header">
            <div>
              <h1>Asset List</h1>
              <p>Search, filter, sort, and manage all enterprise assets.</p>
            </div>
            <div className="toolbar-group">
              <button
                className="icon-button"
                type="button"
                onClick={() => exportCsv("csv")}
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

          <section
            className="glass-panel full-height"
            style={{ paddingBottom: 0 }}
          >
            <div className="table-toolbar">
              <div className="toolbar-group compact-filter-group">
                <input
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setPage(1);
                  }}
                  placeholder="Global search..."
                  aria-label="Global search"
                />
                <select
                  value={status}
                  onChange={(event) => setStatus(event.target.value)}
                >
                  <option value="All" className="placeholder">
                    Status
                  </option>
                  {filterOptions.status.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
                <select
                  value={department}
                  onChange={(event) => setDepartment(event.target.value)}
                >
                  <option value="All" className="placeholder">
                    Department
                  </option>
                  {filterOptions.department.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
                <select
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                >
                  <option value="All" className="placeholder">
                    Category
                  </option>
                  {filterOptions.category.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>
              <div className="toolbar-group"></div>
            </div>

            {selectedCount > 0 && (
              <div className="toast warning">
                ◫{" "}
                <span>
                  {selectedCount} selected. Bulk update, assign, and delete are
                  staged for the selected rows.
                </span>
              </div>
            )}

            {loading ? (
              <div className="skeleton-card">
                <div className="skeleton-line" />
              </div>
            ) : error ? (
              <div className="toast error">
                ! <span>{error}</span>
              </div>
            ) : (
              <div className="asset-table-wrapper">
                <table className="asset-table">
                  <thead>
                    <tr>
                      <th>
                        <input
                          type="checkbox"
                          aria-label="Select all assets"
                          checked={
                            visibleAssets.length > 0 &&
                            visibleAssets.every((asset) =>
                              selected.includes(asset.asset_id),
                            )
                          }
                          onChange={(event) =>
                            setSelected(
                              event.target.checked
                                ? visibleAssets.map((asset) => asset.asset_id)
                                : [],
                            )
                          }
                        />
                      </th>
                      {[
                        "asset_id",
                        "asset_name",
                        "asset_type",
                        "department",
                        "category",
                        "purchase_date",
                        "warranty_expiry",
                        "status",
                        "emp_id",
                      ].map((key) => (
                        <th key={key} onClick={() => toggleSort(key)}>
                          {key.replace(/_/g, " ")}{" "}
                          {sort.key === key
                            ? sort.direction === "asc"
                              ? "↑"
                              : "↓"
                            : ""}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {visibleAssets.length === 0 ? (
                      <tr>
                        <td colSpan={10}>
                          <div className="empty-state">
                            <div>
                              <div className="empty-illustration">⌕</div>
                              <strong>No assets found</strong>
                              <p className="empty-copy">
                                Adjust filters or add a new asset.
                              </p>
                            </div>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      visibleAssets.map((asset) => (
                        <tr key={asset._id || asset.asset_id}>
                          <td>
                            <input
                              type="checkbox"
                              aria-label={`Select ${asset.asset_name}`}
                              checked={selected.includes(asset.asset_id)}
                              onChange={(event) =>
                                setSelected((current) =>
                                  event.target.checked
                                    ? [...current, asset.asset_id]
                                    : current.filter(
                                      (id) => id !== asset.asset_id,
                                    ),
                                )
                              }
                            />
                          </td>
                          <td>{asset.asset_id}</td>
                          <td>{asset.asset_name}</td>
                          <td>{asset.asset_type}</td>
                          <td>{asset.department}</td>
                          <td>{asset.category}</td>
                          <td>{asset.purchase_date || "-"}</td>
                          <td>{asset.warranty_expiry || "-"}</td>
                          <td>
                            <span className={statusClass(asset.status)}>
                              {asset.status}
                            </span>
                          </td>
                          <td>{asset.emp_id || "-"}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}

            <div className="pagination">
              <span className="table-meta">
                Page {page} of {totalPages}
              </span>
              <button
                className="secondary-btn"
                type="button"
                disabled={page === 1}
                onClick={() => setPage((value) => value - 1)}
              >
                Previous
              </button>
              <button
                className="secondary-btn"
                type="button"
                disabled={page === totalPages}
                onClick={() => setPage((value) => value + 1)}
              >
                Next
              </button>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}

export default AssetList;
