import React, { useEffect, useMemo, useState } from "react";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import { useMasterData } from "../hooks/useMasterData";

const API_BASE_URL =
  process.env.REACT_APP_API_BASE_URL ||
  `${window.location.protocol}//${window.location.hostname}:8000`;

const normalizeAsset = (asset = {}) => ({
  ...asset,
  _id: asset._id ?? asset.asset_id ?? asset.id ?? "",
  asset_id: asset.asset_id ?? asset.assetId ?? "",
  asset_name:
    asset.asset_name ?? asset.name ?? asset.assetName ?? "Unnamed asset",
  asset_type: asset.asset_type ?? asset.type ?? asset.assetType ?? "Unknown",
  status:
    asset.status ?? asset.asset_status ?? asset.assetStatus ?? "Available",
  is_active: asset.is_active !== undefined ? asset.is_active : true,
  purchase_date: asset.purchase_date ?? asset.purchaseDate ?? "",
  warranty_expiry: asset.warranty_expiry ?? asset.warrantyExpiry ?? "",
  emp_id:
    asset.emp_id ?? asset.empId ?? asset.employee_id ?? asset.employeeId ?? "",
  department: asset.department ?? "",
  location: asset.location ?? "",
  vendor: asset.vendor ?? "",
  purchase_cost: asset.purchase_cost ?? "",
  serial_number: asset.serial_number ?? "",
  model_number: asset.model_number ?? "",
  asset_condition: asset.asset_condition ?? "Good",
  priority: asset.priority ?? "Medium",
  category: asset.category ?? "IT Equipment",
  description: asset.description ?? "",
  notes: asset.notes ?? "",
  qr_code: asset.qr_code ?? "",
  barcode: asset.barcode ?? "",
  image_name: asset.image_name ?? "",
  invoice_name: asset.invoice_name ?? "",
  warranty_card_name: asset.warranty_card_name ?? "",
  maintenance_schedule: asset.maintenance_schedule ?? "Quarterly",
  maintenance_history: asset.maintenance_history ?? "",
  service_vendor: asset.service_vendor ?? "",
  maintenance_cost: asset.maintenance_cost ?? "",
  last_maintenance_date: asset.last_maintenance_date ?? "",
  next_maintenance_date: asset.next_maintenance_date ?? "",
  expected_replacement_date: asset.expected_replacement_date ?? "",
  depreciation_value: asset.depreciation_value ?? "",
  current_market_value: asset.current_market_value ?? "",
  assigned_employee: asset.assigned_employee ?? asset.current_owner ?? "",
  current_owner: asset.current_owner ?? asset.assigned_employee ?? "",
  last_modified_by: asset.last_modified_by ?? "Admin",
  last_modified_date: asset.last_modified_date ?? "",
});

const statusClass = (status) =>
  `status-pill status-${String(status || "available")
    .toLowerCase()
    .replace(/\s+/g, "-")}`;

const getAssetKey = (asset = {}) =>
  asset.asset_id || asset._id || asset.id || "";

function Update({ theme, toggleTheme }) {
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [drawerAsset, setDrawerAsset] = useState(null);
  const [formData, setFormData] = useState(null);
  const [query, setQuery] = useState("");
  const [activeTab, setActiveTab] = useState("details");
  const [dirty, setDirty] = useState(false);

  const { employees: empOptions } = useMasterData();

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

  useEffect(() => {
    if (dirty && formData) {
      window.localStorage.setItem(
        `asset-autosave-${getAssetKey(formData)}`,
        JSON.stringify(formData),
      );
    }
  }, [dirty, formData]);

  const filteredAssets = useMemo(() => {
    const lowered = query.toLowerCase();
    return assets.filter((asset) =>
      Object.values(asset).join(" ").toLowerCase().includes(lowered),
    );
  }, [assets, query]);

  const openDrawer = (asset) => {
    const assetKey = getAssetKey(asset);
    const savedDraft = window.localStorage.getItem(
      `asset-autosave-${assetKey}`,
    );
    setDrawerAsset(asset);
    setFormData(savedDraft ? JSON.parse(savedDraft) : normalizeAsset(asset));
    setActiveTab("details");
    setDirty(false);
  };

  const closeDrawer = () => {
    if (dirty && !window.confirm("You have unsaved changes. Close anyway?"))
      return;
    setDrawerAsset(null);
    setFormData(null);
    setDirty(false);
  };

  const handleChange = (event) => {
    const { name, value, files } = event.target;
    setFormData((prev) => ({
      ...prev,
      [name]: files?.length ? files[0].name : value,
      last_modified_by: "Admin",
      last_modified_date: new Date().toISOString().slice(0, 10),
    }));
    setDirty(true);
  };

  const handleSave = async (event) => {
    event.preventDefault();
    if (!formData.asset_name?.trim()) {
      setError("Asset name is required.");
      return;
    }

    if (
      formData.purchase_date &&
      formData.warranty_expiry &&
      formData.warranty_expiry < formData.purchase_date
    ) {
      setError("Warranty expiry date cannot be before the purchase date.");
      return;
    }

    const payload = { ...formData };
    delete payload._id;
    delete payload.id;

    setSaving(true);
    setError("");
    setToast("");
    try {
      const response = await fetch(
        `${API_BASE_URL}/assets/${getAssetKey(drawerAsset)}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const result = await response.json();
      if (
        !response.ok ||
        result?.message?.toLowerCase().includes("not found")
      ) {
        throw new Error(result?.message || "Unable to update asset.");
      }

      window.localStorage.removeItem(
        `asset-autosave-${getAssetKey(drawerAsset)}`,
      );
      setToast("Asset updated successfully.");
      setDirty(false);
      await fetchAssets();
      setDrawerAsset(null);
      setFormData(null);
    } catch (err) {
      setError(err.message || "Unable to update asset.");
    } finally {
      setSaving(false);
    }
  };

  const undoDeleteNotice = () => { }; // kept for safety, no longer used

  const renderField = (label, name, type = "text", options) => (
    <label>
      {label}
      {options ? (
        <select
          name={name}
          value={formData?.[name] || ""}
          onChange={handleChange}
        >
          {options.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
      ) : type === "file" ? (
        <>
          <input type="file" name={name} onChange={handleChange} />
          <span className="field-help">
            {formData?.[name] || "No file selected"}
          </span>
        </>
      ) : (
        <input
          type={type}
          name={name}
          value={formData?.[name] || ""}
          onChange={handleChange}
        />
      )}
    </label>
  );

  return (
    <div className="enterprise-shell">
      <Sidebar activePage="update" />
      <div className="main-column">
        <Topbar title="Update Assets" theme={theme} toggleTheme={toggleTheme} />
        <main className="page-content">
          <div className="page-header">
            <div>
              <h1>All Assets</h1>
              <p>
                Edit lifecycle data, maintenance plans, ownership, valuation,
                documents, and audit metadata without changing backend routes.
              </p>
            </div>
          </div>
          <section className="glass-panel full-height">
            {toast && (
              <div className="toast success">
                ✓ <span>{toast}</span>
                {toast.includes("Undo") && (
                  <button
                    className="ghost-btn"
                    type="button"
                    onClick={undoDeleteNotice}
                  >
                    Undo
                  </button>
                )}
              </div>
            )}
            {error && (
              <div className="toast error">
                ! <span>{error}</span>
              </div>
            )}

            <div className="table-toolbar">
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Advanced search..."
                aria-label="Search assets to update"
                style={{ maxWidth: 340 }}
              />
            </div>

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
                      <th>Asset Name</th>
                      <th>Type</th>
                      <th>Status</th>
                      <th>Lifecycle</th>
                      <th>Department</th>
                      <th>Employee</th>
                      <th>Warranty</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAssets.length === 0 ? (
                      <tr>
                        <td colSpan={8}>
                          <div className="empty-state">
                            <div>
                              <div className="empty-illustration">✎</div>
                              <strong>No assets ready for update</strong>
                              <p className="empty-copy">
                                Add an asset or clear your search.
                              </p>
                            </div>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      filteredAssets.map((asset) => (
                        <tr key={asset._id || asset.asset_id}>
                          <td>{asset.asset_id || "-"}</td>
                          <td>{asset.asset_name}</td>
                          <td>{asset.asset_type}</td>
                          <td>
                            <span className={statusClass(asset.status)}>
                              {asset.status}
                            </span>
                          </td>
                          <td>
                            <span
                              className={`status-pill ${asset.is_active !== false
                                ? "status-active"
                                : "status-inactive"
                                }`}
                            >
                              {asset.is_active !== false ? "🟢 Active" : "🔴 Inactive"}
                            </span>
                          </td>
                          <td>{asset.department || "-"}</td>
                          <td>{asset.emp_id || "-"}</td>
                          <td>{asset.warranty_expiry || "-"}</td>
                          <td>
                            <div className="toolbar-group">
                              <button
                                className="primary-btn"
                                type="button"
                                onClick={() => openDrawer(asset)}
                              >
                                Update
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </main>
      </div>

      {drawerAsset && formData && (
        <>
          <div className="drawer-backdrop" onClick={closeDrawer} />
          <form className="drawer-panel" onSubmit={handleSave}>
            <div className="drawer-header">
              <div style={{ flexGrow: 1 }}>
                <p className="eyebrow">
                  Editing {drawerAsset.asset_id || drawerAsset._id}
                </p>
                <h2 className="panel-title">{formData.asset_name}</h2>
                <p className="brand-subtitle">
                  Auto-save draft is active while you edit.
                </p>
              </div>
              <button
                className="icon-button"
                type="button"
                onClick={closeDrawer}
                aria-label="Close drawer"
              >
                ×
              </button>
            </div>

            <div className="drawer-tabs">
              {["details", "documents", "audit"].map(
                (tab) => (
                  <button
                    key={tab}
                    className={
                      activeTab === tab ? "primary-btn" : "secondary-btn"
                    }
                    type="button"
                    onClick={() => setActiveTab(tab)}
                  >
                    {tab}
                  </button>
                ),
              )}
            </div>

            <div className="drawer-content">
              {activeTab === "details" && (
                <div className="field-grid three">
                  {renderField("Asset Name", "asset_name")}
                  {renderField("Asset Type", "asset_type", "text", [
                    "Laptop",
                    "Desktop",
                    "Printer",
                    "Monitor",
                    "Mobile",
                    "Server",
                    "Network Device",
                  ])}
                  {renderField("Asset Status", "status", "text", [
                    "Available",
                    "In Use",
                    "Retired",
                  ])}
                  <label>
                    Active / Inactive
                    <select
                      name="is_active"
                      value={String(formData?.is_active !== false ? "true" : "false")}
                      onChange={(e) => {
                        setFormData((prev) => ({
                          ...prev,
                          is_active: e.target.value === "true",
                        }));
                        setDirty(true);
                      }}
                    >
                      <option value="true">🟢 Active</option>
                      <option value="false">🔴 Inactive</option>
                    </select>
                  </label>
                  <label>
                    Assigned Employee
                    <select
                      name="assigned_employee"
                      value={formData?.emp_id || ""}
                      onChange={(e) => {
                        const emp = empOptions.find(
                          (x) => x.employee_id === e.target.value,
                        );
                        setFormData((prev) => ({
                          ...prev,
                          emp_id: e.target.value,
                          assigned_employee: emp ? emp.name : "",
                        }));
                        setDirty(true);
                      }}
                    >
                      <option value="">-- Unassigned / Shared Asset --</option>
                      {empOptions.length === 0 ? (
                        <option disabled>No employees available</option>
                      ) : (
                        empOptions.map((emp) => (
                          <option key={emp.employee_id} value={emp.employee_id}>
                            {emp.employee_id} • {emp.name}
                          </option>
                        ))
                      )}
                    </select>
                  </label>
                  {renderField("Department", "department")}
                  {renderField("Location", "location")}
                  {renderField("Vendor", "vendor")}
                  {renderField("Purchase Cost", "purchase_cost", "number")}
                  {renderField("Purchase Date", "purchase_date", "date")}
                  {renderField("Warranty", "warranty_expiry", "date")}
                  {renderField("Serial Number", "serial_number")}
                  {renderField("Model Number", "model_number")}
                  {renderField("Asset Condition", "asset_condition", "text", [
                    "Excellent",
                    "Good",
                    "Fair",
                    "Needs Repair",
                  ])}
                  {renderField("Priority", "priority", "text", [
                    "Low",
                    "Medium",
                    "High",
                    "Critical",
                  ])}
                  {renderField("Category", "category")}
                  <label>
                    Description
                    <textarea
                      name="description"
                      value={formData.description || ""}
                      onChange={handleChange}
                    />
                  </label>
                  <label>
                    Notes
                    <textarea
                      name="notes"
                      value={formData.notes || ""}
                      onChange={handleChange}
                    />
                  </label>
                </div>
              )}

              {activeTab === "documents" && (
                <div className="field-grid three">
                  {renderField("Asset Image", "image_name", "file")}
                  {renderField("Attachments", "attachments")}
                  {renderField("Invoice", "invoice_name", "file")}
                  {renderField(
                    "Warranty Documents",
                    "warranty_card_name",
                    "file",
                  )}
                </div>
              )}


              {activeTab === "audit" && (
                <div className="update-grid">
                  <section>
                    <div className="field-grid">
                      {renderField("Last Modified By", "last_modified_by")}
                      {renderField(
                        "Last Modified Date",
                        "last_modified_date",
                        "date",
                      )}
                    </div>
                  </section>
                  <section className="timeline">
                    <div className="timeline-item">
                      <strong>History Timeline</strong>
                      <p>
                        Record created for {formData.asset_id || formData._id}.
                      </p>
                    </div>
                    <div className="timeline-item">
                      <strong>Audit Logs</strong>
                      <p>
                        Latest editor: {formData.last_modified_by || "Admin"}.
                      </p>
                    </div>
                  </section>
                </div>
              )}
            </div>

            {error && (
              <div className="toast error">
                ! <span>{error}</span>
              </div>
            )}
            <div className="modal-actions">
              <button
                className="secondary-btn"
                type="button"
                onClick={closeDrawer}
              >
                Cancel
              </button>
              <button className="primary-btn" type="submit" disabled={saving}>
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </>
      )}


    </div>
  );
}

export default Update;
