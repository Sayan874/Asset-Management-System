import React, { useEffect, useMemo, useState } from "react";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import { useMasterData } from "../hooks/useMasterData";

const API_BASE_URL =
  process.env.REACT_APP_API_BASE_URL ||
  `${window.location.protocol}//${window.location.hostname}:8000`;

const pageSize = 8;

const initialForm = {
  request_id: "",
  asset_id: "",
  asset_name: "",
  maintenance_type: "",
  title: "",
  priority: "Medium",
  status: "Open",
  assigned_to: "",
  scheduled_date: "",
  due_date: "",
  completed_date: "",
  estimated_cost: "",
  description: "",
  resolution_notes: "",
};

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
  warranty_expiry: asset.warranty_expiry ?? asset.warrantyExpiry ?? "",
});

const normalizeRequest = (request = {}) => ({
  ...request,
  _id:
    request._id ?? request.id ?? request.request_id ?? request.requestId ?? "",
  request_id: request.request_id ?? request.requestId ?? "",
  asset_id: request.asset_id ?? request.assetId ?? "",
  asset_name: request.asset_name ?? request.assetName ?? "",
  maintenance_type:
    request.maintenance_type ?? request.maintenanceType ?? request.type ?? "",
  title: request.title ?? request.request_title ?? request.requestTitle ?? "",
  priority: request.priority ?? "Medium",
  status: request.status ?? "Open",
  assigned_to: request.assigned_to ?? request.assignedTo ?? "",
  scheduled_date: request.scheduled_date ?? request.scheduledDate ?? "",
  due_date: request.due_date ?? request.dueDate ?? "",
  completed_date: request.completed_date ?? request.completedDate ?? "",
  estimated_cost: request.estimated_cost ?? request.estimatedCost ?? "",
  description: request.description ?? "",
  resolution_notes: request.resolution_notes ?? request.resolutionNotes ?? "",
});

const getRequestKey = (request = {}) =>
  request._id || request.id || request.request_id || "";

const statusClass = (status) => {
  const value = String(status || "open").toLowerCase();
  if (value === "completed") return "status-pill status-available";
  if (value === "in progress") return "status-pill status-in-use";
  if (value === "cancelled") return "status-pill status-retired";
  return "status-pill status-maintenance";
};

const isOverdue = (request) => {
  if (
    !request.due_date ||
    request.status === "Completed" ||
    request.status === "Cancelled"
  )
    return false;
  return new Date(request.due_date).getTime() < new Date().setHours(0, 0, 0, 0);
};

function Maintenance({ theme, toggleTheme }) {
  const [assets, setAssets] = useState([]);
  const [requests, setRequests] = useState([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingRequest, setEditingRequest] = useState(null);
  const [formData, setFormData] = useState(initialForm);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All");
  const [priority, setPriority] = useState("All");
  const [maintenanceType, setMaintenanceType] = useState("All");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [pendingRequestId, setPendingRequestId] = useState("Loading...");

  const { employees: empOptions } = useMasterData();

  const fetchNextRequestId = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/maintenance/next-id`);
      const data = await res.json();
      setPendingRequestId(data.request_id || "MNT-???");
    } catch {
      setPendingRequestId("MNT-???");
    }
  };

  const fetchData = async () => {
    setLoading(true);
    setError("");

    try {
      const [assetResponse, requestResponse] = await Promise.all([
        fetch(`${API_BASE_URL}/assets`),
        fetch(`${API_BASE_URL}/maintenance`),
      ]);
      const assetData = await assetResponse.json();
      const requestData = await requestResponse.json();

      if (!assetResponse.ok) {
        throw new Error(
          assetData?.message || assetData?.detail || "Unable to load assets.",
        );
      }

      if (!requestResponse.ok) {
        throw new Error(
          requestData?.message ||
          requestData?.detail ||
          "Unable to load maintenance requests.",
        );
      }

      setAssets(Array.isArray(assetData) ? assetData.map(normalizeAsset) : []);
      setRequests(
        Array.isArray(requestData) ? requestData.map(normalizeRequest) : [],
      );
    } catch (err) {
      setError(err.message || "Unable to load maintenance data.");
      setAssets([]);
      setRequests([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    fetchNextRequestId();
  }, []);

  const assetMap = useMemo(
    () => new Map(assets.map((asset) => [asset.asset_id, asset])),
    [assets],
  );

  const filterOptions = useMemo(() => {
    const collect = (key) => [
      ...new Set(requests.map((request) => request[key]).filter(Boolean)),
    ];
    return {
      statuses: collect("status"),
      priorities: collect("priority"),
      types: collect("maintenance_type"),
    };
  }, [requests]);

  const filteredRequests = useMemo(() => {
    const lowered = query.toLowerCase();
    return requests.filter((request) => {
      const asset = assetMap.get(request.asset_id) || {};
      const matchesSearch = [
        request.request_id,
        request.title,
        request.asset_id,
        request.asset_name,
        request.maintenance_type,
        request.status,
        request.priority,
        request.assigned_to,
        asset.department,
      ]
        .join(" ")
        .toLowerCase()
        .includes(lowered);

      return (
        matchesSearch &&
        (status === "All" || request.status === status) &&
        (priority === "All" || request.priority === priority) &&
        (maintenanceType === "All" ||
          request.maintenance_type === maintenanceType)
      );
    });
  }, [requests, query, status, priority, maintenanceType, assetMap]);

  const totalPages = Math.max(1, Math.ceil(filteredRequests.length / pageSize));
  const visibleRequests = filteredRequests.slice(
    (page - 1) * pageSize,
    page * pageSize,
  );

  useEffect(() => {
    setPage(1);
  }, [query, status, priority, maintenanceType]);

  const metrics = useMemo(() => {
    const open = requests.filter((request) => request.status === "Open").length;
    const inProgress = requests.filter(
      (request) => request.status === "In Progress",
    ).length;
    const completed = requests.filter(
      (request) => request.status === "Completed",
    ).length;
    const overdue = requests.filter(isOverdue).length;
    const highPriority = requests.filter((request) =>
      ["High", "Critical"].includes(request.priority),
    ).length;
    const maintenanceAssets = assets.filter(
      (asset) => asset.status === "Maintenance",
    ).length;

    return [
      ["Total Requests", requests.length, "All maintenance tickets"],
      ["Open", open, "Waiting to begin"],
      ["In Progress", inProgress, "Currently active"],
      ["Completed", completed, "Finished work"],
      ["Overdue", overdue, "Past due date"],
      ["High Priority", highPriority, "High or critical"],
      ["Assets in Maintenance", maintenanceAssets, "Asset status"],
      ["Tracked Assets", assets.length, "Available for work orders"],
    ];
  }, [requests, assets]);

  const openCreateDrawer = () => {
    setEditingRequest(null);
    setFormData({ ...initialForm });
    setDrawerOpen(true);
    setError("");
    setToast("");
  };

  const openEditDrawer = (request) => {
    setEditingRequest(request);
    setFormData({
      request_id: request.request_id || "",
      asset_id: request.asset_id || "",
      asset_name: request.asset_name || "",
      maintenance_type: request.maintenance_type || "",
      title: request.title || "",
      priority: request.priority || "Medium",
      status: request.status || "Open",
      assigned_to: request.assigned_to || "",
      scheduled_date: request.scheduled_date || "",
      due_date: request.due_date || "",
      completed_date: request.completed_date || "",
      estimated_cost: request.estimated_cost || "",
      description: request.description || "",
      resolution_notes: request.resolution_notes || "",
    });
    setDrawerOpen(true);
    setError("");
    setToast("");
  };

  const closeDrawer = () => {
    setDrawerOpen(false);
    setEditingRequest(null);
    setFormData(initialForm);
    setSaving(false);
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((current) => {
      if (name === "asset_id") {
        const selectedAsset = assetMap.get(value);
        return {
          ...current,
          asset_id: value,
          asset_name: selectedAsset?.asset_name || "",
        };
      }

      return { ...current, [name]: value };
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setToast("");

    if (!formData.asset_id.trim() || !formData.title.trim()) {
      setError("Asset and title are required.");
      return;
    }

    if (
      formData.scheduled_date &&
      formData.due_date &&
      formData.due_date < formData.scheduled_date
    ) {
      setError("Due date cannot be before the scheduled date.");
      return;
    }

    const payload = { ...formData };
    setSaving(true);

    try {
      const endpoint = editingRequest
        ? `${API_BASE_URL}/maintenance/${getRequestKey(editingRequest)}`
        : `${API_BASE_URL}/maintenance`;

      const response = await fetch(endpoint, {
        method: editingRequest ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();

      if (
        !response.ok ||
        result?.message?.toLowerCase().includes("not found")
      ) {
        throw new Error(
          result?.message ||
          result?.detail ||
          "Unable to save maintenance request.",
        );
      }

      setToast(
        editingRequest
          ? "Maintenance request updated successfully."
          : "Maintenance request created successfully.",
      );
      closeDrawer();
      await fetchData();
      if (!editingRequest) await fetchNextRequestId();
    } catch (err) {
      setError(err.message || "Unable to save maintenance request.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="enterprise-shell">
      <Sidebar activePage="maintenance" />
      <div className="main-column">
        <Topbar title="Maintenance" theme={theme} toggleTheme={toggleTheme} />
        <main className="page-content">
          <div className="page-header">
            <div>
              <h1>Asset Maintenance</h1>
              <p>
                Plan preventive work, track repair requests, assign technicians,
                and monitor service risk across the asset lifecycle.
              </p>
            </div>
            <div className="toolbar-group">
              <button
                className="primary-btn"
                type="button"
                onClick={openCreateDrawer}
              >
                Add Maintenance Request
              </button>
            </div>
          </div>

          <section className="metrics-grid">
            {metrics.map(([label, value, caption]) => (
              <article className="metric-card" key={label}>
                <span>{label}</span>
                <strong>{loading ? "..." : value}</strong>
                <small>{caption}</small>
              </article>
            ))}
          </section>

          <section
            className="dashboard-grid full-height"
            style={{ gridTemplateColumns: "1fr" }}
          >
            <section className="glass-panel full-height">
              <div className="table-toolbar">
                <div className="toolbar-group compact-filter-group">
                  <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search maintenance..."
                    aria-label="Search maintenance requests"
                  />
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
                  <select
                    value={priority}
                    onChange={(event) => setPriority(event.target.value)}
                  >
                    <option value="All" className="placeholder">
                      Priority
                    </option>
                    {filterOptions.priorities.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                  <select
                    value={maintenanceType}
                    onChange={(event) => setMaintenanceType(event.target.value)}
                  >
                    <option value="All" className="placeholder">
                      Type
                    </option>
                    {filterOptions.types.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="toolbar-group" />
              </div>

              {toast && (
                <div className="toast success">
                  ✓ <span>{toast}</span>
                </div>
              )}
              {error && (
                <div className="toast error">
                  ! <span>{error}</span>
                </div>
              )}

              {loading ? (
                <div className="skeleton-card">
                  <div className="skeleton-line" />
                </div>
              ) : (
                <div className="asset-table-wrapper">
                  <table className="asset-table" style={{ fontSize: "0.83rem" }}>
                    <thead>
                      <tr>
                        <th style={{ padding: "0.45rem 0.75rem" }}>Request ID</th>
                        <th style={{ padding: "0.45rem 0.75rem" }}>Asset</th>
                        <th style={{ padding: "0.45rem 0.75rem" }}>Type</th>
                        <th style={{ padding: "0.45rem 0.75rem" }}>Priority</th>
                        <th style={{ padding: "0.45rem 0.75rem" }}>Status</th>
                        <th style={{ padding: "0.45rem 0.75rem" }}>Assigned To</th>
                        <th style={{ padding: "0.45rem 0.75rem" }}>Due Date</th>
                        <th style={{ padding: "0.45rem 0.75rem" }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibleRequests.length === 0 ? (
                        <tr>
                          <td colSpan={8}>
                            <div className="empty-state">
                              <div>
                                <div className="empty-illustration">⚙</div>
                                <strong>No maintenance requests found</strong>
                                <p className="empty-copy">
                                  Create a request or adjust the filters.
                                </p>
                              </div>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        visibleRequests.map((request) => (
                          <tr key={getRequestKey(request)}>
                            <td style={{ padding: "0.4rem 0.75rem" }}>{request.request_id || "-"}</td>
                            <td style={{ padding: "0.4rem 0.75rem" }}>
                              {request.asset_name || request.asset_id || "-"}
                            </td>
                            <td style={{ padding: "0.4rem 0.75rem" }}>{request.maintenance_type || "-"}</td>
                            <td style={{ padding: "0.4rem 0.75rem" }}>{request.priority}</td>
                            <td style={{ padding: "0.4rem 0.75rem" }}>
                              <span className={statusClass(request.status)}>
                                {isOverdue(request)
                                  ? "Overdue"
                                  : request.status}
                              </span>
                            </td>
                            <td style={{ padding: "0.4rem 0.75rem" }}>{request.assigned_to || "-"}</td>
                            <td style={{ padding: "0.4rem 0.75rem" }}>{request.due_date || "-"}</td>
                            <td style={{ padding: "0.4rem 0.75rem" }}>
                              <div className="toolbar-group">
                                <button
                                  className="ghost-btn"
                                  type="button"
                                  onClick={() => openEditDrawer(request)}
                                >
                                  Edit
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
          </section>
        </main>
      </div>

      {drawerOpen && (
        <>
          <div className="drawer-backdrop" onClick={closeDrawer} />
          <form className="drawer-panel" onSubmit={handleSubmit}>
            <div className="drawer-header">
              <div style={{ flexGrow: 1 }}>
                <p className="eyebrow">
                  {editingRequest
                    ? `Editing ${editingRequest.request_id}`
                    : "New maintenance request"}
                </p>
                <h2 className="panel-title">
                  {editingRequest
                    ? formData.title || "Update request"
                    : "Create work request"}
                </h2>
                <p className="brand-subtitle">
                  Capture asset service details, assignment, schedule, and
                  completion notes.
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

            <div className="drawer-content field-grid three">
              {/* Request ID — auto-generated, read-only */}
              <label>
                Request ID (Auto-Generated)
                <input
                  name="request_id"
                  value={
                    editingRequest
                      ? formData.request_id
                      : pendingRequestId
                  }
                  readOnly
                  style={{
                    background: "rgba(59,130,246,0.06)",
                    color: "#3b82f6",
                    fontWeight: 700,
                    fontFamily: "'SF Mono','Fira Code',monospace",
                    cursor: "not-allowed",
                    letterSpacing: "0.04em",
                  }}
                />
              </label>
              <label>
                Asset
                <select
                  name="asset_id"
                  value={formData.asset_id}
                  onChange={handleChange}
                  required
                >
                  <option value="" hidden />
                  {assets.map((asset) => (
                    <option
                      key={asset._id || asset.asset_id}
                      value={asset.asset_id}
                    >
                      {asset.asset_id} · {asset.asset_name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Asset Name
                <input
                  name="asset_name"
                  value={formData.asset_name}
                  onChange={handleChange}
                />
              </label>
              <label>
                Title
                <input
                  name="title"
                  value={formData.title}
                  onChange={handleChange}
                  required
                />
              </label>
              <label>
                Maintenance Type
                <select
                  name="maintenance_type"
                  value={formData.maintenance_type}
                  onChange={handleChange}
                >
                  <option value="" hidden />
                  <option>Preventive</option>
                  <option>Corrective</option>
                  <option>Inspection</option>
                  <option>Calibration</option>
                  <option>Emergency Repair</option>
                </select>
              </label>
              <label>
                Priority
                <select
                  name="priority"
                  value={formData.priority}
                  onChange={handleChange}
                >
                  <option>Low</option>
                  <option>Medium</option>
                  <option>High</option>
                  <option>Critical</option>
                </select>
              </label>
              <label>
                Status
                <select
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                >
                  <option>Open</option>
                  <option>In Progress</option>
                  <option>Completed</option>
                  <option>Cancelled</option>
                </select>
              </label>
              <label>
                Assigned To
                <select
                  name="assigned_to"
                  value={formData.assigned_to}
                  onChange={handleChange}
                >
                  <option value="">-- Select Employee --</option>
                  {empOptions.length === 0 ? (
                    <option disabled>No employees available — create one first</option>
                  ) : (
                    empOptions.map((emp) => (
                      <option key={emp.employee_id} value={emp.employee_id}>
                        {emp.employee_id} • {emp.name}
                      </option>
                    ))
                  )}
                </select>
              </label>
              <label>
                Estimated Cost
                <input
                  type="number"
                  name="estimated_cost"
                  value={formData.estimated_cost}
                  onChange={handleChange}
                />
              </label>
              <label>
                Scheduled Date
                <input
                  type="date"
                  name="scheduled_date"
                  value={formData.scheduled_date}
                  onChange={handleChange}
                />
              </label>
              <label>
                Due Date
                <input
                  type="date"
                  name="due_date"
                  value={formData.due_date}
                  onChange={handleChange}
                />
              </label>
              <label>
                Completed Date
                <input
                  type="date"
                  name="completed_date"
                  value={formData.completed_date}
                  onChange={handleChange}
                />
              </label>
              <label>
                Description
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                />
              </label>
              <label>
                Resolution Notes
                <textarea
                  name="resolution_notes"
                  value={formData.resolution_notes}
                  onChange={handleChange}
                />
              </label>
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
                {saving
                  ? "Saving..."
                  : editingRequest
                    ? "Save Changes"
                    : "Create Request"}
              </button>
            </div>
          </form>
        </>
      )}
    </div>
  );
}

export default Maintenance;
