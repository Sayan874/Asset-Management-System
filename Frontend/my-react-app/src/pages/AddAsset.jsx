import React, { useEffect, useMemo, useState } from "react";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import { useMasterData } from "../hooks/useMasterData";

const API_BASE_URL =
  process.env.REACT_APP_API_BASE_URL ||
  `${window.location.protocol}//${window.location.hostname}:8000`;

const getInitialForm = () => ({
  asset_name: "",
  asset_type: "",
  purchase_date: "",
  warranty_expiry: "",
  status: "",
  is_active: true,
  emp_id: "",
  purchase_cost: "",
  vendor: "",
  department: "",
  assigned_employee: "",
  serial_number: "",
  model_number: "",
  asset_condition: "",
  priority: "",
  location: "",
  category: "",
  tags: "",
  description: "",
  notes: "",
  image_name: "",
  invoice_name: "",
  warranty_card_name: "",
});

const FloatingField = ({ label, as = "input", value, children, ...props }) => {
  const FieldTag = as;

  return (
    <label className="field-shell">
      {label}
      <span
        className={`floating-field ${String(value || "").trim() ? "has-value" : ""}`}
      >
        {as === "input" ? (
          <input value={value} placeholder=" " {...props} />
        ) : (
          <FieldTag value={value} placeholder=" " {...props}>
            {children}
          </FieldTag>
        )}
        <span className="floating-placeholder">{label}</span>
      </span>
    </label>
  );
};

function AddAsset({ theme, toggleTheme }) {
  const [formData, setFormData] = useState(() => {
    const draft = window.localStorage.getItem("asset-draft");
    return draft ? JSON.parse(draft) : getInitialForm();
  });
  const [pendingAssetId, setPendingAssetId] = useState("Loading...");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);

  const { departments: deptOptions, employees: empOptions } = useMasterData();

  // Fetch the upcoming Asset ID from the backend (read-only preview)
  const fetchNextAssetId = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/assets/next-id`);
      const data = await res.json();
      setPendingAssetId(data.asset_id || "AST-???");
    } catch {
      setPendingAssetId("AST-???");
    }
  };

  useEffect(() => {
    fetchNextAssetId();
  }, []);

  useEffect(() => {
    window.localStorage.setItem("asset-draft", JSON.stringify(formData));
  }, [formData]);

  const completion = useMemo(() => {
    const important = [
      "asset_name",
      "asset_type",
      "status",
      "department",
      "purchase_date",
    ];
    const complete = important.filter((field) =>
      String(formData[field] || "").trim(),
    ).length;
    return Math.round((complete / important.length) * 100);
  }, [formData]);

  const handleChange = (event) => {
    const { name, value, files } = event.target;
    setFormData((prev) => ({
      ...prev,
      [name]: files?.length ? files[0].name : value,
    }));
  };

  const resetForm = () => {
    const nextForm = getInitialForm();
    setFormData(nextForm);
    setError("");
    setSuccess("");
    window.localStorage.removeItem("asset-draft");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!formData.asset_name.trim()) {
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

    setSaving(true);
    try {
      const response = await fetch(`${API_BASE_URL}/assets`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result?.message || "Unable to add asset.");
      }

      setSuccess("Asset added successfully.");
      resetForm();
      await fetchNextAssetId(); // refresh the preview for the next asset
    } catch (err) {
      setError(err.message || "Unable to add asset.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="enterprise-shell add-asset-page">
      <Sidebar activePage="add" />
      <style
        dangerouslySetInnerHTML={{
          __html: `
        .add-asset-page .main-column { min-height: 100vh; display: flex; flex-direction: column; }
        .add-asset-page .page-content {
          flex-grow: 1; overflow-y: auto; overflow-x: hidden;
          display: flex; flex-direction: column;
          padding: 0.6rem 0.9rem 1.2rem; gap: 0.6rem;
        }
        .add-asset-page .hero-panel {
          display: flex; align-items: center; justify-content: space-between;
          padding: 0.4rem 1rem; flex-shrink: 0;
        }
        .add-asset-page .hero-panel h1 { font-size: 1.3rem; margin: 0; }
        .add-asset-page .hero-panel .eyebrow,
        .add-asset-page .hero-panel .hero-copy { display: none; }
        .add-asset-page .hero-visual { display: flex; gap: 0.6rem; }
        .add-asset-page .mini-stat { padding: 0.2rem 0.5rem; font-size: 0.78rem; }
        .add-asset-page .dashboard-grid.full-height {
          flex-grow: 1; display: grid;
          grid-template-columns: 2fr 1fr;
          gap: 0.75rem; min-height: 0;
        }
        .add-asset-page .glass-panel.full-height {
          display: flex; flex-direction: column; overflow: hidden;
        }
        .add-asset-page .panel-title { font-size: 0.95rem; padding: 0.5rem 1rem 0.3rem; margin: 0; }
        .add-asset-page .action-row {
          display: flex; gap: 0.5rem; align-items: center;
          padding: 0.4rem 1rem 0.5rem; flex-shrink: 0;
          border-bottom: 1px solid var(--border-color, rgba(128,128,128,0.2));
        }
        .add-asset-page .drawer-content {
          flex-grow: 1; overflow-y: auto; padding: 0.6rem 1rem;
        }
        .add-asset-page .field-grid.three {
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 0.5rem;
        }
        .add-asset-page .field-grid { gap: 0.5rem; }
        .add-asset-page label { font-size: 0.82rem; }
        .add-asset-page input, .add-asset-page select, .add-asset-page textarea {
          font-size: 0.82rem; padding: 0.35rem 0.5rem;
        }
        .add-asset-page textarea { min-height: 60px; }
        .add-asset-page .field-shell { margin-bottom: 0; }
        .add-asset-page .primary-btn, .add-asset-page .secondary-btn, .add-asset-page .ghost-btn {
          padding: 0.4rem 1rem; font-size: 0.82rem;
        }
        .add-asset-page .toast { margin: 0.25rem 1rem 0; font-size: 0.8rem; padding: 0.4rem 0.75rem; }
        .add-asset-page .upload-zone { padding: 0.6rem 1rem; }
        .add-asset-page aside.glass-panel { overflow-y: auto; padding-bottom: 0.75rem; }
      `,
        }}
      />
      <div className="main-column">
        <Topbar title="Add Asset" theme={theme} toggleTheme={toggleTheme} />
        <main className="page-content">
          <section className="hero-panel">
            <div>
              <p className="eyebrow">Asset intake</p>
              <h1>Add Asset</h1>
              <p className="hero-copy">
                Create a complete lifecycle record with identifiers, ownership,
                finance, warranty, attachments, and audit-ready metadata.
              </p>
            </div>
            <div className="hero-visual">
              <div className="mini-stat">
                <span>Draft Completion</span>
                <strong>{completion}%</strong>
              </div>
              <div className="mini-stat">
                <span>Next Asset ID</span>
                <strong>{pendingAssetId}</strong>
              </div>
            </div>
          </section>

          <form className="dashboard-grid full-height" onSubmit={handleSubmit}>
            <section className="glass-panel full-height">
              <h2 className="panel-title">Core Asset Information</h2>

              {/* Action buttons pinned at top */}
              <div className="action-row">
                <button className="primary-btn" type="submit" disabled={saving}>
                  {saving ? "Saving..." : "Add Asset"}
                </button>
                <button
                  className="secondary-btn"
                  type="button"
                  onClick={resetForm}
                >
                  Reset
                </button>
                <a className="ghost-btn" href="/?page=list">
                  Preview List
                </a>
              </div>

              {success && (
                <div
                  className="toast success"
                  style={{ margin: "0 1rem 0.25rem" }}
                >
                  ✓ <span>{success}</span>
                </div>
              )}
              {error && (
                <div
                  className="toast error"
                  style={{ margin: "0 1rem 0.25rem" }}
                >
                  ! <span>{error}</span>
                </div>
              )}

              <div className="drawer-content">
                <div className="field-grid three">
                  {/* Asset ID — read-only, generated by backend */}
                  <FloatingField
                    label="Asset ID (Auto-Generated)"
                    name="asset_id"
                    value={pendingAssetId}
                    readOnly
                    style={{
                      background: "rgba(59,130,246,0.06)",
                      color: "#3b82f6",
                      fontWeight: 700,
                      fontFamily: "'SF Mono', 'Fira Code', monospace",
                      cursor: "not-allowed",
                      letterSpacing: "0.04em",
                    }}
                  />
                  <FloatingField
                    label="Asset Name"
                    name="asset_name"
                    value={formData.asset_name}
                    onChange={handleChange}
                    required
                  />
                  <label>
                    Asset Type
                    <select
                      name="asset_type"
                      value={formData.asset_type}
                      onChange={handleChange}
                    >
                      <option value="" hidden />
                      <option value="Laptop">Laptop</option>
                      <option value="Desktop">Desktop</option>
                      <option value="Printer">Printer</option>
                      <option value="Workstation">Workstation</option>
                      <option value="Monitor">Monitor</option>
                      <option value="Scientific Instruments">
                        Scientific Instruments
                      </option>
                      <option value="Measuring Instruments">
                        Measuring Instruments
                      </option>
                      <option value="Testing Equipments">
                        Testing Equipments
                      </option>
                      <option value="Others">Others</option>
                    </select>
                  </label>

                  <label>
                    Status
                    <select
                      name="status"
                      value={formData.status}
                      onChange={handleChange}
                    >
                      <option value="" hidden />
                      <option value="Available">Available</option>
                      <option value="In Use">In Use</option>
                      <option value="Retired">Retired</option>
                    </select>
                  </label>
                  <label>
                    Active / Inactive
                    <select
                      name="is_active"
                      value={String(formData.is_active)}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          is_active: e.target.value === "true",
                        }))
                      }
                    >
                      <option value="true">🟢 Active</option>
                      <option value="false">🔴 Inactive</option>
                    </select>
                  </label>
                  <label>
                    Priority
                    <select
                      name="priority"
                      value={formData.priority}
                      onChange={handleChange}
                    >
                      <option value="" hidden />
                      <option value="Low">Low</option>
                      <option value="Medium">Medium</option>
                      <option value="High">High</option>
                      <option value="Critical">Critical</option>
                    </select>
                  </label>
                  <label>
                    Department
                    <select
                      name="department"
                      value={formData.department}
                      onChange={(e) => {
                        const dep = deptOptions.find(
                          (d) => d.department_id === e.target.value,
                        );
                        setFormData((prev) => ({
                          ...prev,
                          department: e.target.value,
                          department_name: dep ? dep.department_name : "",
                        }));
                      }}
                    >
                      <option value="">-- Select Department --</option>
                      {deptOptions.length === 0 ? (
                        <option disabled>
                          No departments available — create one first
                        </option>
                      ) : (
                        deptOptions.map((d) => (
                          <option key={d.department_id} value={d.department_id}>
                            {d.department_id} • {d.department_name}
                          </option>
                        ))
                      )}
                    </select>
                  </label>
                  <label>
                    Assigned Employee
                    <select
                      name="assigned_employee"
                      value={formData.emp_id}
                      onChange={(e) => {
                        const emp = empOptions.find(
                          (x) => x.employee_id === e.target.value,
                        );
                        setFormData((prev) => ({
                          ...prev,
                          emp_id: e.target.value,
                          assigned_employee: emp ? emp.name : "",
                        }));
                      }}
                    >
                      <option value="">-- Unassigned / Shared Asset --</option>
                      {empOptions.length === 0 ? (
                        <option disabled>
                          No employees available — create one first
                        </option>
                      ) : (
                        empOptions.map((emp) => (
                          <option key={emp.employee_id} value={emp.employee_id}>
                            {emp.employee_id} • {emp.name}
                          </option>
                        ))
                      )}
                    </select>
                  </label>
                  <FloatingField
                    label="Location"
                    name="location"
                    value={formData.location}
                    onChange={handleChange}
                  />

                  <FloatingField
                    label="Model Number"
                    name="model_number"
                    value={formData.model_number}
                    onChange={handleChange}
                  />
                  <label>
                    Asset Condition
                    <select
                      name="asset_condition"
                      value={formData.asset_condition}
                      onChange={handleChange}
                    >
                      <option value="" hidden />
                      <option value="Excellent">Excellent</option>
                      <option value="Very Good">Very Good</option>
                      <option value="Ok">Ok</option>
                      <option value="Needs Repair">Needs Repair</option>
                    </select>
                  </label>
                  <FloatingField
                    label="Vendor"
                    name="vendor"
                    value={formData.vendor}
                    onChange={handleChange}
                  />
                  <FloatingField
                    label="Purchase Cost"
                    type="number"
                    name="purchase_cost"
                    value={formData.purchase_cost}
                    onChange={handleChange}
                  />
                  <FloatingField
                    label="Purchase Date"
                    type="date"
                    name="purchase_date"
                    value={formData.purchase_date}
                    onChange={handleChange}
                  />
                  <FloatingField
                    label="Warranty Expiry"
                    type="date"
                    name="warranty_expiry"
                    value={formData.warranty_expiry}
                    min={formData.purchase_date || undefined}
                    onChange={handleChange}
                  />
                </div>

                <div className="field-grid" style={{ marginTop: 14 }}>
                  <FloatingField
                    label="Description"
                    as="textarea"
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                  />
                  <FloatingField
                    label="Notes"
                    as="textarea"
                    name="notes"
                    value={formData.notes}
                    onChange={handleChange}
                  />
                </div>
              </div>
            </section>

            <aside className="glass-panel">
              <h2 className="panel-title">Media and Attachments</h2>
              <div className="upload-zone">
                <label>
                  Asset Image Upload
                  <input
                    type="file"
                    name="image_name"
                    onChange={handleChange}
                  />
                  <span className="field-help">
                    {formData.image_name || "No image selected"}
                  </span>
                </label>
              </div>
              <div className="field-grid" style={{ marginTop: 14 }}>
                <label>
                  Purchase Invoice Upload
                  <input
                    type="file"
                    name="invoice_name"
                    onChange={handleChange}
                  />
                  <span className="field-help">
                    {formData.invoice_name || "Awaiting file"}
                  </span>
                </label>
                <label>
                  Warranty Card Upload
                  <input
                    type="file"
                    name="warranty_card_name"
                    onChange={handleChange}
                  />
                  <span className="field-help">
                    {formData.warranty_card_name || "Awaiting file"}
                  </span>
                </label>
              </div>
              <div className="toast warning">
                ⟳{" "}
                <span>
                  Drafts auto-save locally while you complete the form.
                </span>
              </div>
            </aside>
          </form>
        </main>
      </div>
    </div>
  );
}

export default AddAsset;
