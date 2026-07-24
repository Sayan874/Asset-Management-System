import React from "react";

const navItems = [
  ["dashboard", "Dashboard", "▦"],
  ["list", "Assets", "▤"],
  ["add", "Add Asset", "+"],
  ["update", "All Asset", "✎"],
  ["reports", "Reports", "◫"],
  ["analytics", "Analytics", "◧"],
  ["maintenance", "Maintenance", "⚙"],
  ["employees", "Employees", "◎"],
  ["departments", "Departments", "◇"],
  ["settings", "Settings", "⚙"],
];

function Sidebar({ activePage = "dashboard" }) {
  return (
    <aside className="sidebar" aria-label="Primary navigation">
      <div className="brand-lockup">
        <div className="brand-mark">AM</div>
        <div>
          <p className="brand-title">AssetOps</p>
        </div>
      </div>

      <nav className="sidebar-nav">
        {navItems.map(([page, label, icon]) => (
          <a
            key={page}
            className={`nav-link ${activePage === page ? "active" : ""}`}
            href={`/?page=${page === "employees" ? "users" : page}`}
          >
            <span aria-hidden="true">{icon}</span>
            <span>{label}</span>
          </a>
        ))}
        <a className="nav-link" href="/">
          <span aria-hidden="true">↩</span>
          <span>Logout</span>
        </a>
      </nav>
    </aside>
  );
}

export default Sidebar;
