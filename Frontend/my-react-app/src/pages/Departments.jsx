import React, { useEffect, useMemo, useState } from "react";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import { useMasterData } from "../hooks/useMasterData";

const API_BASE_URL =
  process.env.REACT_APP_API_BASE_URL ||
  `${window.location.protocol}//${window.location.hostname}:8000`;

const pageSize = 8;

const initialForm = {
  department_id: "",
  department_name: "",
  department_head: "",
  department_head_id: "",
  description: "",
  location: "",
  budget: "",
  email: "",
  phone: "",
  status: "Active",
  creation_date: new Date().toISOString().slice(0, 10),
};

const normalizeDepartment = (department = {}) => ({
  ...department,
  _id: department._id ?? department.id ?? department.department_id ?? "",
  department_id: department.department_id ?? department.departmentId ?? "",
  department_name:
    department.department_name ??
    department.departmentName ??
    department.name ??
    "",
  department_head:
    department.department_head ?? department.departmentHead ?? "",
  description: department.description ?? "",
  location: department.location ?? "",
  budget: Number(department.budget ?? 0),
  email: department.email ?? "",
  phone: department.phone ?? "",
  status: department.status ?? "Active",
  creation_date: department.creation_date ?? department.creationDate ?? "",
});

const normalizeAsset = (asset = {}) => ({
  asset_id: asset.asset_id ?? asset.assetId ?? "",
  asset_name: asset.asset_name ?? asset.name ?? asset.assetName ?? "",
  department: asset.department ?? "",
  purchase_cost: Number(asset.purchase_cost ?? 0),
  status: asset.status ?? "",
});

const normalizeUser = (user = {}) => ({
  employee_id: user.employee_id ?? user.employeeId ?? user.emp_id ?? "",
  name: user.name ?? user.employee_name ?? user.employeeName ?? "",
  department: user.department ?? "",
  role: user.role ?? "",
});

const normalizeMaintenance = (request = {}) => ({
  request_id: request.request_id ?? request.requestId ?? "",
  asset_id: request.asset_id ?? request.assetId ?? "",
  status: request.status ?? "Open",
});

const getDepartmentKey = (department = {}) =>
  department._id || department.id || department.department_id || "";

function Departments({ theme, toggleTheme }) {
  const [departments, setDepartments] = useState([]);
  const [assets, setAssets] = useState([]);
  const [users, setUsers] = useState([]);
  const [maintenance, setMaintenance] = useState([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedDepartment, setSelectedDepartment] = useState(null);
  const [editingDepartment, setEditingDepartment] = useState(null);
  const [formData, setFormData] = useState(initialForm);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All");
  const [sort, setSort] = useState("department_name");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [pendingDeptId, setPendingDeptId] = useState("Loading...");

  const { employees: empOptions } = useMasterData();

  const fetchNextDeptId = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/departments/next-id`);
      const data = await res.json();
      setPendingDeptId(data.department_id || "DEP-???");
    } catch {
      setPendingDeptId("DEP-???");
    }
  };

  const fetchData = async () => {
    setLoading(true);
    setError("");

    try {
      const [
        departmentResponse,
        assetResponse,
        userResponse,
        maintenanceResponse,
      ] = await Promise.all([
        fetch(`${API_BASE_URL}/departments`),
        fetch(`${API_BASE_URL}/assets`),
        fetch(`${API_BASE_URL}/users`),
        fetch(`${API_BASE_URL}/maintenance`),
      ]);
      const [departmentData, assetData, userData, maintenanceData] =
        await Promise.all([
          departmentResponse.json(),
          assetResponse.json(),
          userResponse.json(),
          maintenanceResponse.json(),
        ]);

      if (!departmentResponse.ok)
        throw new Error(
          departmentData?.message || "Unable to load departments.",
        );

      setDepartments(
        Array.isArray(departmentData)
          ? departmentData.map(normalizeDepartment)
          : [],
      );
      setAssets(
        assetResponse.ok && Array.isArray(assetData)
          ? assetData.map(normalizeAsset)
          : [],
      );
      setUsers(
        userResponse.ok && Array.isArray(userData)
          ? userData.map(normalizeUser)
          : [],
      );
      setMaintenance(
        maintenanceResponse.ok && Array.isArray(maintenanceData)
          ? maintenanceData.map(normalizeMaintenance)
          : [],
      );
    } catch (err) {
      setError(err.message || "Unable to load department data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    fetchNextDeptId();
  }, []);

  const assetDepartmentById = useMemo(
    () => new Map(assets.map((asset) => [asset.asset_id, asset.department])),
    [assets],
  );

  const enrichedDepartments = useMemo(
    () =>
      departments.map((department) => {
        const name = department.department_name;
        const departmentAssets = assets.filter(
          (asset) => asset.department === name,
        );
        const departmentUsers = users.filter(
          (user) => user.department === name,
        );
        const departmentMaintenance = maintenance.filter(
          (request) => assetDepartmentById.get(request.asset_id) === name,
        );

        return {
          ...department,
          totalEmployees: departmentUsers.length,
          totalAssets: departmentAssets.length,
          totalAssetValue: departmentAssets.reduce(
            (sum, asset) => sum + asset.purchase_cost,
            0,
          ),
          activeMaintenance: departmentMaintenance.filter(
            (request) => !["Completed", "Cancelled"].includes(request.status),
          ).length,
          employees: departmentUsers,
          assets: departmentAssets,
          maintenance: departmentMaintenance,
        };
      }),
    [departments, assets, users, maintenance, assetDepartmentById],
  );

  const filteredDepartments = useMemo(() => {
    const lowered = query.toLowerCase();
    return enrichedDepartments
      .filter((department) => {
        const matchesSearch = Object.values(department)
          .join(" ")
          .toLowerCase()
          .includes(lowered);
        return (
          matchesSearch && (status === "All" || department.status === status)
        );
      })
      .sort((a, b) =>
        String(a[sort] || "").localeCompare(String(b[sort] || "")),
      );
  }, [enrichedDepartments, query, status, sort]);

  useEffect(() => {
    setPage(1);
  }, [query, status, sort]);

  const visibleDepartments = filteredDepartments.slice(
    (page - 1) * pageSize,
    page * pageSize,
  );
  const totalPages = Math.max(
    1,
    Math.ceil(filteredDepartments.length / pageSize),
  );

  const metrics = useMemo(() => {
    const totalBudget = departments.reduce(
      (sum, department) => sum + department.budget,
      0,
    );
    return [
      ["Total Departments", departments.length, "Business units"],
      ["Total Employees", users.length, "Employee records"],
      ["Total Assets", assets.length, "Assets assigned"],
      ["Total Budget", `$${totalBudget.toLocaleString()}`, "Department budget"],
      [
        "Active Departments",
        departments.filter((department) => department.status === "Active")
          .length,
        "Enabled units",
      ],
    ];
  }, [departments, users, assets]);

  const openCreateDrawer = () => {
    setEditingDepartment(null);
    setSelectedDepartment(null);
    setFormData({ ...initialForm });
    setDrawerOpen(true);
    setError("");
  };

  const openEditDrawer = (department) => {
    setEditingDepartment(department);
    setSelectedDepartment(department);
    setFormData({
      department_id: department.department_id || "",
      department_name: department.department_name || "",
      department_head: department.department_head || "",
      description: department.description || "",
      location: department.location || "",
      budget: department.budget || "",
      email: department.email || "",
      phone: department.phone || "",
      status: department.status || "Active",
      creation_date: department.creation_date || "",
    });
    setDrawerOpen(true);
    setError("");
  };

  const closeDrawer = () => {
    setDrawerOpen(false);
    setEditingDepartment(null);
    setFormData(initialForm);
    setSaving(false);
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setToast("");

    if (!formData.department_name.trim()) {
      setError("Department name is required.");
      return;
    }

    setSaving(true);

    try {
      const endpoint = editingDepartment
        ? `${API_BASE_URL}/departments/${getDepartmentKey(editingDepartment)}`
        : `${API_BASE_URL}/departments`;
      const response = await fetch(endpoint, {
        method: editingDepartment ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const result = await response.json();

      if (
        !response.ok ||
        result?.message?.toLowerCase().includes("not found")
      ) {
        throw new Error(result?.message || "Unable to save department.");
      }

      setToast(
        editingDepartment
          ? "Department updated successfully."
          : "Department created successfully.",
      );
      closeDrawer();
      await fetchData();
      if (!editingDepartment) await fetchNextDeptId();
    } catch (err) {
      setError(err.message || "Unable to save department.");
    } finally {
      setSaving(false);
    }
  };

  const exportDepartments = () => {
    window.print();
  };

  return (
    <div className="enterprise-shell">
      <Sidebar activePage="departments" />
      <div className="main-column">
        <Topbar title="Departments" theme={theme} toggleTheme={toggleTheme} />
        <main className="page-content">
          <div className="page-header">
            <div>
              <h1>Departments</h1>
              <p>
                Manage organizational units, budgets, people, assets, and
                maintenance exposure in one operational view.
              </p>
            </div>
            <div className="toolbar-group">
              <button
                className="primary-btn"
                type="button"
                onClick={openCreateDrawer}
              >
                Add Department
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
                    placeholder="Search departments..."
                  />
                  <select
                    value={status}
                    onChange={(event) => setStatus(event.target.value)}
                  >
                    <option value="All" className="placeholder">
                      Status
                    </option>
                    <option>Active</option>
                    <option>Inactive</option>
                  </select>
                  <select
                    value={sort}
                    onChange={(event) => setSort(event.target.value)}
                  >
                    <option value="department_name">Sort by Name</option>
                    <option value="department_id">Sort by ID</option>
                    <option value="status">Sort by Status</option>
                  </select>
                </div>
                <div className="toolbar-group"></div>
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
                        <th style={{ padding: "0.45rem 0.75rem" }}>Department ID</th>
                        <th style={{ padding: "0.45rem 0.75rem" }}>Name</th>
                        <th style={{ padding: "0.45rem 0.75rem" }}>Head</th>
                        <th style={{ padding: "0.45rem 0.75rem" }}>Location</th>
                        <th style={{ padding: "0.45rem 0.75rem" }}>Budget</th>
                        <th style={{ padding: "0.45rem 0.75rem" }}>Employees</th>
                        <th style={{ padding: "0.45rem 0.75rem" }}>Status</th>
                        <th style={{ padding: "0.45rem 0.75rem" }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibleDepartments.length === 0 ? (
                        <tr>
                          <td colSpan={8}>
                            <div className="empty-state">
                              No departments found.
                            </div>
                          </td>
                        </tr>
                      ) : (
                        visibleDepartments.map((department) => (
                          <tr
                            key={getDepartmentKey(department)}
                            onClick={() => setSelectedDepartment(department)}
                          >
                            <td style={{ padding: "0.4rem 0.75rem" }}>{department.department_id || "-"}</td>
                            <td style={{ padding: "0.4rem 0.75rem" }}>{department.department_name}</td>
                            <td style={{ padding: "0.4rem 0.75rem" }}>{department.department_head || "-"}</td>
                            <td style={{ padding: "0.4rem 0.75rem" }}>{department.location || "-"}</td>
                            <td style={{ padding: "0.4rem 0.75rem" }}>${department.budget.toLocaleString()}</td>
                            <td style={{ padding: "0.4rem 0.75rem" }}>{department.totalEmployees}</td>
                            <td style={{ padding: "0.4rem 0.75rem" }}>
                              <span
                                className={
                                  department.status === "Active"
                                    ? "status-pill status-available"
                                    : "status-pill status-retired"
                                }
                              >
                                {department.status}
                              </span>
                            </td>
                            <td style={{ padding: "0.4rem 0.75rem" }}>
                              <div className="toolbar-group">
                                <button
                                  className="ghost-btn"
                                  type="button"
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    openEditDrawer(department);
                                  }}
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
                  {editingDepartment
                    ? `Editing ${editingDepartment.department_id}`
                    : "Add department"}
                </p>
                <h2 className="panel-title">
                  {editingDepartment
                    ? "Update department"
                    : "Create department"}
                </h2>
                <p className="brand-subtitle">
                  Department records power analytics, reports, and operational
                  ownership.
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
              {/* Department ID — auto-generated, read-only */}
              <label>
                Department ID (Auto-Generated)
                <input
                  name="department_id"
                  value={
                    editingDepartment
                      ? formData.department_id
                      : pendingDeptId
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
                Department Name
                <input
                  name="department_name"
                  value={formData.department_name}
                  onChange={handleChange}
                  required
                />
              </label>
              <label style={{ opacity: empOptions.length === 0 ? 0.6 : 1 }}>
                Department Head
                <select
                  name="department_head_id"
                  value={formData.department_head_id}
                  disabled={empOptions.length === 0}
                  onChange={(e) => {
                    const emp = empOptions.find(x => x.employee_id === e.target.value);
                    setFormData(prev => ({
                      ...prev,
                      department_head_id: e.target.value,
                      department_head: emp ? emp.name : "",
                    }));
                  }}
                >
                  <option value="">
                    {empOptions.length === 0
                      ? "No employees available. Assign later."
                      : "-- Optional: Select Employee --"}
                  </option>
                  {empOptions.map((emp) => (
                    <option key={emp.employee_id} value={emp.employee_id}>
                      {emp.employee_id} • {emp.name}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Location
                <input
                  name="location"
                  value={formData.location}
                  onChange={handleChange}
                />
              </label>
              <label>
                Budget
                <input
                  type="number"
                  name="budget"
                  value={formData.budget}
                  onChange={handleChange}
                />
              </label>
              <label>
                Email
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                />
              </label>
              <label>
                Phone
                <input
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                />
              </label>
              <label>
                Creation Date
                <input
                  type="date"
                  name="creation_date"
                  value={formData.creation_date}
                  onChange={handleChange}
                />
              </label>
              <label>
                Status
                <select
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                >
                  <option>Active</option>
                  <option>Inactive</option>
                </select>
              </label>
              <label>
                Description
                <textarea
                  name="description"
                  value={formData.description}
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
                {saving ? "Saving..." : "Save Department"}
              </button>
            </div>
          </form>
        </>
      )}
    </div>
  );
}

export default Departments;
