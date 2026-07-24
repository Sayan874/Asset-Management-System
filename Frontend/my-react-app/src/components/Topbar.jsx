import React from "react";

function Topbar({ title = "Asset Management", theme = "light", toggleTheme }) {
  return (
    <header className="topbar">
      <div />
      <div className="topbar-actions">
        <button
          className="icon-button"
          type="button"
          aria-label="Refresh"
          title="Refresh"
          onClick={() => window.location.reload()}
          style={{ fontSize: "1.1rem" }}
        >
          ⟳
        </button>
        <button className="icon-button" type="button" aria-label="Notifications">
          ⌁
        </button>
        <button className="icon-button" type="button" aria-label="Settings">
          ⚙
        </button>
        <button
          className="theme-toggle"
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle light and dark theme"
        >
          {theme === "light" ? "☾" : "☀"}
        </button>
        <div className="profile-chip" title={title}>
          <span className="avatar">AD</span>
          <span>Admin</span>
        </div>
      </div>
    </header>
  );
}

export default Topbar;
