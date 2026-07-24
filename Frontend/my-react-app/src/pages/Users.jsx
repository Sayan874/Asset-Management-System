import React, { useEffect, useMemo, useState } from "react";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import PieChart from "./PieChart";
import { useMasterData } from "../hooks/useMasterData";

const API_BASE_URL =
  process.env.REACT_APP_API_BASE_URL ||
  `${window.location.protocol}//${window.location.hostname}:8000`;

const pageSize = 5;

const initialForm = {
  name: "",
  email: "",
  phone: "",
  department: "",
  role: "",
  password: "",
  status: "Active",
};

const normalizeUser = (user = {}) => ({
  ...user,
  _id: user._id ?? user.id ?? user.employee_id ?? user.employeeId ?? "",
  employee_id:
    user.employee_id ?? user.employeeId ?? user.emp_id ?? user.empId ?? "",
  name:
    user.name ??
    user.employee_name ??
    user.employeeName ??
    user.full_name ??
    "",
  email: user.email ?? user.mail ?? "",
  phone:
    user.phone ?? user.phone_number ?? user.phoneNumber ?? user.mobile ?? "",
  department: user.department ?? user.dept ?? "",
  role: user.role ?? user.designation ?? "",
  status: user.status ?? "Active",
});

const getUserKey = (user = {}) => user._id || user.id || user.employee_id || "";

const getInitials = (name = "", employeeId = "") => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return String(employeeId || "US")
    .slice(0, 2)
    .toUpperCase();
};

const statusClass = (status) => {
  const normalized = String(status || "active").toLowerCase();
  if (normalized === "active") return "status-pill status-available";
  if (normalized === "inactive") return "status-pill status-retired";
  if (normalized === "suspended") return "status-pill status-maintenance";
  return "status-pill status-in-use";
};

function Users({ theme, toggleTheme }) {
  const [users, setUsers] = useState([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [formData, setFormData] = useState(initialForm);
  const [query, setQuery] = useState("");
  const [department, setDepartment] = useState("All");
  const [role, setRole] = useState("All");
  const [status, setStatus] = useState("All");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  const { departments: deptOptions } = useMasterData();

  const fetchUsers = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_BASE_URL}/users`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data?.message || data?.detail || "Unable to load users.",
        );
      }

      setUsers(Array.isArray(data) ? data.map(normalizeUser) : []);
    } catch (err) {
      setError(err.message || "Unable to load users.");
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const filterOptions = useMemo(() => {
    const collect = (key) => [
      ...new Set(users.map((user) => user[key]).filter(Boolean)),
    ];
    return {
      departments: collect("department"),
      roles: collect("role"),
      statuses: collect("status"),
    };
  }, [users]);

  const filteredUsers = useMemo(() => {
    const lowered = query.toLowerCase();
    return users.filter((user) => {
      const matchesSearch = [
        user.name,
        user.email,
        user.department,
        user.role,
        user.phone,
        user.status,
      ]
        .join(" ")
        .toLowerCase()
        .includes(lowered);

      return (
        matchesSearch &&
        (department === "All" || user.department === department) &&
        (role === "All" || user.role === role) &&
        (status === "All" || user.status === status)
      );
    });
  }, [users, query, department, role, status]);

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / pageSize));
  const visibleUsers = filteredUsers.slice(
    (page - 1) * pageSize,
    page * pageSize,
  );

  useEffect(() => {
    setPage(1);
  }, [query, department, role, status]);

  const openCreateDrawer = () => {
    setEditingUser(null);
    setFormData(initialForm);
    setDrawerOpen(true);
    setError("");
    setToast("");
  };

  const openEditDrawer = (user) => {
    setEditingUser(user);
    setFormData({
      name: user.name || "",
      email: user.email || "",
      phone: user.phone || "",
      department: user.department || "",
      role: user.role || "",
      password: "",
      status: user.status || "Active",
    });
    setDrawerOpen(true);
    setError("");
    setToast("");
  };

  const closeDrawer = () => {
    setDrawerOpen(false);
    setEditingUser(null);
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

    if (
      !formData.name.trim() ||
      !formData.email.trim()
    ) {
      setError("Name and email are required.");
      return;
    }

    if (!editingUser && !formData.password.trim()) {
      setError("Password is required for a new user.");
      return;
    }

    const payload = { ...formData };
    if (editingUser && !payload.password.trim()) {
      delete payload.password;
    }

    setSaving(true);

    try {
      const endpoint = editingUser
        ? `${API_BASE_URL}/users/${getUserKey(editingUser)}`
        : `${API_BASE_URL}/users`;

      const response = await fetch(endpoint, {
        method: editingUser ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();

      if (
        !response.ok ||
        result?.message?.toLowerCase().includes("not found")
      ) {
        throw new Error(
          result?.message || result?.detail || "Unable to save user.",
        );
      }

      setToast(
        editingUser ? "User updated successfully." : "User added successfully.",
      );
      closeDrawer();
      await fetchUsers();
    } catch (err) {
      setError(err.message || "Unable to save user.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="enterprise-shell users-page">
      <Sidebar activePage="employees" />
      <style dangerouslySetInnerHTML={{
        __html: `
        /* =====================================================
           USERS PAGE — ENTERPRISE PREMIUM LAYOUT
           ===================================================== */

        /* Shell */
        .users-page .main-column {
          height: 100vh;
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }
        .users-page .page-content {
          flex: 1 1 0;
          min-height: 0;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          padding: 0.5rem 0.85rem 0.85rem;
          gap: 0.55rem;
        }

        /* Page header */
        .users-page .page-header {
          flex-shrink: 0;
          padding: 0.5rem 0.75rem 0.4rem;
        }
        .users-page .page-header .eyebrow {
          font-size: 0.7rem;
          font-weight: 800;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: var(--primary, #3b82f6);
          margin: 0 0 4px;
        }
        .users-page .page-header h1 {
          font-size: 1.5rem;
          margin: 0 0 2px;
          font-weight: 800;
          letter-spacing: -0.01em;
        }
        .users-page .page-header .hero-copy {
          font-size: 0.82rem;
          color: var(--muted);
          margin: 0;
          line-height: 1.5;
        }

        /* Metrics */
        .users-page .metrics-grid {
          display: flex;
          gap: 0.5rem;
          flex-shrink: 0;
        }
        .users-page .metric-card { padding: 0.6rem 1.2rem; min-width: 150px; }
        .users-page .metric-card span { font-size: 0.85rem; }
        .users-page .metric-card strong { font-size: 1.6rem; margin-top: 0.1rem; display: block; }
        .users-page .metric-card small { font-size: 0.75rem; }

        /* Table section */
        .users-page .users-table-layout {
          flex: 1 1 0;
          min-height: 0;
          display: flex;
          flex-direction: column;
        }
        .users-page .glass-panel.full-height {
          flex: 1 1 0;
          min-height: 0;
          display: flex;
          flex-direction: column;
          overflow: hidden;
          padding: 0.75rem 0.85rem 0.6rem;
          gap: 0;
        }

        /* Toolbar */
        .users-page .table-toolbar {
          flex-shrink: 0;
          margin-bottom: 0.55rem;
          gap: 0.5rem;
        }
        .users-page .compact-filter-group { gap: 0.4rem; }
        .users-page .compact-filter-group input,
        .users-page .compact-filter-group select {
          font-size: 0.88rem;
          padding: 0.4rem 0.65rem;
        }
        .users-page .primary-btn,
        .users-page .secondary-btn,
        .users-page .icon-button {
          padding: 0.4rem 1rem;
          font-size: 0.88rem;
          min-height: 36px;
        }

        /* Toasts */
        .users-page .toast {
          flex-shrink: 0;
          font-size: 0.78rem;
          padding: 0.3rem 0.6rem;
          margin: 0 0 0.3rem;
        }

        /* Table wrapper — only this scrolls */
        .users-page .asset-table-wrapper {
          flex: 1 1 0;
          min-height: 0;
          overflow-y: auto;
          overflow-x: auto;
        }

        /* Table base */
        .users-page .asset-table {
          width: 100%;
          min-width: 860px;
          table-layout: fixed;
          border-collapse: separate;
          border-spacing: 0;
        }

        /* Sticky header */
        .users-page .asset-table thead th {
          position: sticky;
          top: 0;
          z-index: 2;
          background: var(--surface, #f8fafc);
          font-size: 0.72rem;
          font-weight: 700;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: var(--muted, #64748b);
          padding: 0.7rem 0.9rem;
          border-bottom: 2px solid var(--border, #e2e8f0);
          white-space: nowrap;
        }

        /* Body rows */
        .users-page .asset-table tbody tr {
          transition: background 0.15s ease;
        }
        .users-page .asset-table tbody tr:hover {
          background: var(--hover-bg, rgba(59,130,246,0.04));
        }
        .users-page .asset-table td {
          padding: 0.75rem 0.9rem;
          font-size: 0.88rem;
          vertical-align: middle;
          border-bottom: 1px solid var(--border, #e2e8f0);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        /* Column widths — 7 columns */
        .users-page .asset-table th:nth-child(1) { width: 22%; } /* Employee */
        .users-page .asset-table th:nth-child(2) { width: 20%; } /* Email */
        .users-page .asset-table th:nth-child(3) { width: 13%; } /* Department */
        .users-page .asset-table th:nth-child(4) { width: 12%; } /* Role */
        .users-page .asset-table th:nth-child(5) { width: 13%; } /* Phone */
        .users-page .asset-table th:nth-child(6) { width: 9%;  } /* Status */
        .users-page .asset-table th:nth-child(7) { width: 11%; } /* Actions */

        /* Merged Employee cell */
        .users-page .emp-cell {
          display: flex;
          align-items: center;
          gap: 0.65rem;
          min-width: 0;
        }
        .users-page .emp-avatar {
          flex-shrink: 0;
          width: 36px;
          height: 36px;
          border-radius: 50%;
          background: linear-gradient(135deg, #3b82f6 0%, #6366f1 100%);
          color: #fff;
          font-size: 0.75rem;
          font-weight: 700;
          display: flex;
          align-items: center;
          justify-content: center;
          letter-spacing: 0.03em;
          box-shadow: 0 2px 8px rgba(59,130,246,0.25);
        }
        .users-page .emp-info {
          display: flex;
          flex-direction: column;
          gap: 2px;
          min-width: 0;
        }
        .users-page .emp-id-badge {
          display: inline-block;
          font-size: 0.68rem;
          font-weight: 700;
          letter-spacing: 0.06em;
          color: #3b82f6;
          background: rgba(59,130,246,0.1);
          border: 1px solid rgba(59,130,246,0.2);
          border-radius: 4px;
          padding: 1px 6px;
          white-space: nowrap;
          font-family: 'SF Mono', 'Fira Code', monospace;
        }
        .users-page .emp-name {
          font-size: 0.88rem;
          font-weight: 600;
          color: var(--text, #1e293b);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        /* Status badges */
        .users-page .status-pill {
          display: inline-flex;
          align-items: center;
          font-size: 0.72rem;
          font-weight: 700;
          padding: 3px 10px;
          border-radius: 20px;
          letter-spacing: 0.04em;
          text-transform: capitalize;
          white-space: nowrap;
        }
        .users-page .status-available {
          background: rgba(34,197,94,0.12);
          color: #16a34a;
          border: 1px solid rgba(34,197,94,0.25);
        }
        .users-page .status-retired {
          background: rgba(239,68,68,0.1);
          color: #dc2626;
          border: 1px solid rgba(239,68,68,0.2);
        }
        .users-page .status-maintenance {
          background: rgba(249,115,22,0.1);
          color: #ea580c;
          border: 1px solid rgba(249,115,22,0.2);
        }

        /* Action buttons — never stack */
        .users-page .action-btns {
          display: flex;
          flex-direction: row;
          align-items: center;
          gap: 0.4rem;
          flex-wrap: nowrap;
        }
        .users-page .ghost-btn,
        .users-page .danger-btn {
          min-height: 30px;
          padding: 4px 12px;
          font-size: 0.8rem;
          white-space: nowrap;
          flex-shrink: 0;
        }

        /* Pagination */
        .users-page .pagination {
          flex-shrink: 0;
          margin-top: 0.5rem;
          gap: 0.5rem;
          font-size: 0.85rem;
        }
        .users-page .pagination .secondary-btn {
          padding: 0.3rem 0.8rem;
          min-height: 32px;
          font-size: 0.85rem;
        }
      ` }} />
      <div className="main-column">
        <Topbar title="Users" theme={theme} toggleTheme={toggleTheme} />
        <main className="page-content">
          <div className="page-header">
            <div>
              <p className="eyebrow">Employee Management</p>
              <h1>Employees</h1>
            </div>
            <div className="toolbar-group">
              <button
                className="primary-btn"
                type="button"
                onClick={openCreateDrawer}
              >
                Add Employee
              </button>
            </div>
          </div>

          <section className="metrics-grid">
            <article className="metric-card">
              <span>Total Employees</span>
              <strong>{users.length}</strong>
              <small>All user records</small>
            </article>
          </section>

          <section className="users-table-layout">
            <section className="glass-panel full-height">
              <div className="table-toolbar">
                <div className="toolbar-group compact-filter-group">
                  <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search users..."
                    aria-label="Search users"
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
                    value={role}
                    onChange={(event) => setRole(event.target.value)}
                  >
                    <option value="All" className="placeholder">
                      Role
                    </option>
                    {filterOptions.roles.map((option) => (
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
                <div className="asset-table-wrapper users-table-wrapper">
                  <table className="asset-table users-table">
                    <thead>
                      <tr>
                        <th>Employee</th>
                        <th>Email</th>
                        <th>Department</th>
                        <th>Role</th>
                        <th>Phone Number</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibleUsers.length === 0 ? (
                        <tr>
                          <td colSpan={7}>
                            <div className="empty-state">
                              <div>
                                <div className="empty-illustration">◎</div>
                                <strong>No users found</strong>
                                <p className="empty-copy">
                                  Add a user or adjust search and filters.
                                </p>
                              </div>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        visibleUsers.map((user) => (
                          <tr key={getUserKey(user)}>
                            {/* Merged Employee column: avatar + ID badge + name */}
                            <td>
                              <div className="emp-cell">
                                <div className="emp-avatar">
                                  {getInitials(user.name, user.employee_id)}
                                </div>
                                <div className="emp-info">
                                  <span className="emp-id-badge">
                                    {user.employee_id || "—"}
                                  </span>
                                  <span className="emp-name">
                                    {user.name || "-"}
                                  </span>
                                </div>
                              </div>
                            </td>
                            <td title={user.email}>{user.email || "-"}</td>
                            <td>{user.department || "-"}</td>
                            <td>{user.role || "-"}</td>
                            <td>{user.phone || "-"}</td>
                            <td>
                              <span className={statusClass(user.status)}>
                                {user.status}
                              </span>
                            </td>
                            <td>
                              <div className="action-btns">
                                <button
                                  className="ghost-btn"
                                  type="button"
                                  onClick={() => openEditDrawer(user)}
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
                  {editingUser
                    ? `Editing ${editingUser.employee_id}`
                    : "Add user"}
                </p>
                <h2 className="panel-title">
                  {editingUser
                    ? formData.name || "Update employee profile"
                    : "Create employee profile"}
                </h2>
                <p className="brand-subtitle">
                  Maintain employee access for asset operations.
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
              <label>
                Name
                <input
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                />
              </label>
              <label>
                Email
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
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
                Department
                <select
                  name="department"
                  value={formData.department}
                  onChange={handleChange}
                >
                  <option value="">-- Select Department --</option>
                  {deptOptions.length === 0 ? (
                    <option disabled>No departments available — create one first</option>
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
                Role
                <select
                  name="role"
                  value={formData.role}
                  onChange={handleChange}
                >
                  <option value="" hidden />
                  <option>Admin</option>
                  <option>Manager</option>
                  <option>Maintenance Engineer</option>
                  <option>Technician</option>
                  <option>Auditor</option>
                  <option>Employee</option>
                </select>
              </label>
              <label>
                Password
                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder={
                    editingUser ? "Leave blank to keep current password" : ""
                  }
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
                  <option>Suspended</option>
                </select>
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
                  : editingUser
                    ? "Save Changes"
                    : "Add User"}
              </button>
            </div>
          </form>
        </>
      )}
    </div>
  );
}

export default Users;
