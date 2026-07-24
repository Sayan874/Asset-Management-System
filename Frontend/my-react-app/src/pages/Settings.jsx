import React, { useCallback, useEffect, useMemo, useState } from "react";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";

const API_BASE_URL =
  process.env.REACT_APP_API_BASE_URL ||
  `${window.location.protocol}//${window.location.hostname}:8000`;

const tabs = [
  "General",
  "Company",
  "Appearance",
  "Notifications",
  "Asset Configuration",
  "Security",
  "Backup & Restore",
  "About",
];

const defaultSettings = {
  company_name: "AssetOps",
  logo: "",
  address: "",
  website: "",
  email: "",
  phone: "",
  theme_mode: "light",
  accent_color: "#2563eb",
  sidebar_collapse: false,
  font_size: "Medium",
  email_alerts: true,
  maintenance_alerts: true,
  warranty_alerts: true,
  assignment_alerts: true,
  desktop_notifications: false,
  default_asset_prefix: "AST",
  auto_generate_asset_ids: true,
  qr_code_enable: true,
  barcode_enable: true,
  default_warranty: "12",
  maintenance_frequency: "Quarterly",
  current_password: "",
  new_password: "",
  confirm_password: "",
  session_timeout: "30",
  maximum_login_attempts: "5",
  remember_login: true,
  two_factor_authentication: false,
  last_backup: "",
};

const Field = ({ label, name, value, onChange, type = "text", options }) => (
  <label>
    {label}
    {options ? (
      <select name={name} value={value} onChange={onChange}>
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    ) : (
      <input type={type} name={name} value={value} onChange={onChange} />
    )}
  </label>
);

const Toggle = ({ label, name, checked, onChange }) => (
  <label className="remember-check">
    <input type="checkbox" name={name} checked={checked} onChange={onChange} />
    <span>{label}</span>
  </label>
);

function Settings({ theme, toggleTheme }) {
  const [activeTab, setActiveTab] = useState("General");
  const [settings, setSettings] = useState(defaultSettings);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  const fetchSettings = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_BASE_URL}/settings`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data?.message || data?.detail || "Unable to load settings.",
        );
      }

      const localTheme = window.localStorage.getItem("asset-theme") || theme;
      setSettings({
        ...defaultSettings,
        ...data,
        theme_mode: data.theme_mode || localTheme,
      });
    } catch (err) {
      setError(err.message || "Unable to load settings.");
    } finally {
      setLoading(false);
    }
  }, [theme]);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const handleChange = (event) => {
    const { name, value, checked, type } = event.target;
    const nextValue = type === "checkbox" ? checked : value;
    setSettings((current) => ({ ...current, [name]: nextValue }));

    if (name === "theme_mode" && ["light", "dark"].includes(value)) {
      window.localStorage.setItem("asset-theme", value);
      document.documentElement.dataset.theme = value;
      if (value !== theme) toggleTheme();
    }
  };

  const saveSettings = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setToast("");

    if (
      settings.new_password &&
      settings.new_password !== settings.confirm_password
    ) {
      setError("New password and confirm password do not match.");
      setSaving(false);
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/settings`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result?.message || result?.detail || "Unable to save settings.",
        );
      }

      window.localStorage.setItem(
        "asset-theme",
        settings.theme_mode === "system" ? theme : settings.theme_mode,
      );
      setToast("Settings saved successfully.");
    } catch (err) {
      setError(err.message || "Unable to save settings.");
    } finally {
      setSaving(false);
    }
  };

  const backupInfo = useMemo(
    () => ({
      version: "1.0.0",
      frontend: "React",
      backend: "FastAPI",
      database: "MongoDB",
      developer: "Asset Management Module",
    }),
    [],
  );

  const downloadBackup = () => {
    const blob = new Blob(
      [
        JSON.stringify(
          { settings, generated_at: new Date().toISOString() },
          null,
          2,
        ),
      ],
      {
        type: "application/json",
      },
    );
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "assetops-settings-backup.json";
    link.click();
    URL.revokeObjectURL(link.href);
    setSettings((current) => ({
      ...current,
      last_backup: new Date().toISOString(),
    }));
    setToast("Backup downloaded.");
  };

  return (
    <div className="enterprise-shell">
      <Sidebar activePage="settings" />
      <div className="main-column">
        <Topbar title="Settings" theme={theme} toggleTheme={toggleTheme} />
        <main className="page-content">
          <section className="hero-panel">
            <div>
              <p className="eyebrow">Enterprise administration</p>
              <h1>Settings</h1>
              <p className="hero-copy">
                Configure company identity, appearance, notifications, asset
                defaults, security rules, backup routines, and application
                information.
              </p>
            </div>
            <div className="hero-visual">
              <div className="mini-stat">
                <span>Theme</span>
                <strong>{settings.theme_mode}</strong>
              </div>
              <div className="mini-stat">
                <span>Alerts</span>
                <strong>{settings.email_alerts ? "On" : "Off"}</strong>
              </div>
            </div>
          </section>

          <form
            className="dashboard-grid"
            style={{ marginTop: 18 }}
            onSubmit={saveSettings}
          >
            <aside className="glass-panel">
              <h2 className="panel-title">Administration Tabs</h2>
              <div className="drawer-tabs">
                {tabs.map((tab) => (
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
                ))}
              </div>
              {loading && (
                <div className="skeleton-card">
                  <div className="skeleton-line" />
                </div>
              )}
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
            </aside>

            <section className="glass-panel">
              <h2 className="panel-title">{activeTab}</h2>

              {activeTab === "General" && (
                <div className="field-grid">
                  <Field
                    label="Company Name"
                    name="company_name"
                    value={settings.company_name}
                    onChange={handleChange}
                  />
                  <Field
                    label="Logo"
                    name="logo"
                    value={settings.logo}
                    onChange={handleChange}
                  />
                  <Field
                    label="Address"
                    name="address"
                    value={settings.address}
                    onChange={handleChange}
                  />
                  <Field
                    label="Website"
                    name="website"
                    value={settings.website}
                    onChange={handleChange}
                  />
                  <Field
                    label="Email"
                    name="email"
                    type="email"
                    value={settings.email}
                    onChange={handleChange}
                  />
                  <Field
                    label="Phone"
                    name="phone"
                    value={settings.phone}
                    onChange={handleChange}
                  />
                </div>
              )}

              {activeTab === "Company" && (
                <div className="timeline">
                  <div className="timeline-item">
                    <strong>{settings.company_name}</strong>
                    <p>
                      {settings.address || "Company address not configured."}
                    </p>
                  </div>
                  <div className="timeline-item">
                    <strong>Contact</strong>
                    <p>
                      {settings.email || "No email"} ·{" "}
                      {settings.phone || "No phone"}
                    </p>
                  </div>
                  <div className="timeline-item">
                    <strong>Website</strong>
                    <p>{settings.website || "No website configured."}</p>
                  </div>
                </div>
              )}

              {activeTab === "Appearance" && (
                <div className="field-grid">
                  <Field
                    label="Theme"
                    name="theme_mode"
                    value={settings.theme_mode}
                    onChange={handleChange}
                    options={["light", "dark", "system"]}
                  />
                  <Field
                    label="Accent Color"
                    name="accent_color"
                    type="color"
                    value={settings.accent_color}
                    onChange={handleChange}
                  />
                  <Field
                    label="Font Size"
                    name="font_size"
                    value={settings.font_size}
                    onChange={handleChange}
                    options={["Small", "Medium", "Large"]}
                  />
                  <Toggle
                    label="Sidebar Collapse"
                    name="sidebar_collapse"
                    checked={settings.sidebar_collapse}
                    onChange={handleChange}
                  />
                </div>
              )}

              {activeTab === "Notifications" && (
                <div className="field-grid">
                  <Toggle
                    label="Email Alerts"
                    name="email_alerts"
                    checked={settings.email_alerts}
                    onChange={handleChange}
                  />
                  <Toggle
                    label="Maintenance Alerts"
                    name="maintenance_alerts"
                    checked={settings.maintenance_alerts}
                    onChange={handleChange}
                  />
                  <Toggle
                    label="Warranty Alerts"
                    name="warranty_alerts"
                    checked={settings.warranty_alerts}
                    onChange={handleChange}
                  />
                  <Toggle
                    label="Assignment Alerts"
                    name="assignment_alerts"
                    checked={settings.assignment_alerts}
                    onChange={handleChange}
                  />
                  <Toggle
                    label="Desktop Notifications"
                    name="desktop_notifications"
                    checked={settings.desktop_notifications}
                    onChange={handleChange}
                  />
                </div>
              )}

              {activeTab === "Asset Configuration" && (
                <div className="field-grid">
                  <Field
                    label="Default Asset Prefix"
                    name="default_asset_prefix"
                    value={settings.default_asset_prefix}
                    onChange={handleChange}
                  />
                  <Field
                    label="Default Warranty Months"
                    name="default_warranty"
                    type="number"
                    value={settings.default_warranty}
                    onChange={handleChange}
                  />
                  <Field
                    label="Maintenance Frequency"
                    name="maintenance_frequency"
                    value={settings.maintenance_frequency}
                    onChange={handleChange}
                    options={["Monthly", "Quarterly", "Half-Yearly", "Yearly"]}
                  />
                  <Toggle
                    label="Auto Generate Asset IDs"
                    name="auto_generate_asset_ids"
                    checked={settings.auto_generate_asset_ids}
                    onChange={handleChange}
                  />
                  <Toggle
                    label="QR Code Enable"
                    name="qr_code_enable"
                    checked={settings.qr_code_enable}
                    onChange={handleChange}
                  />
                  <Toggle
                    label="Barcode Enable"
                    name="barcode_enable"
                    checked={settings.barcode_enable}
                    onChange={handleChange}
                  />
                </div>
              )}

              {activeTab === "Security" && (
                <div className="field-grid">
                  <Field
                    label="Change Password"
                    name="new_password"
                    type="password"
                    value={settings.new_password}
                    onChange={handleChange}
                  />
                  <Field
                    label="Confirm Password"
                    name="confirm_password"
                    type="password"
                    value={settings.confirm_password}
                    onChange={handleChange}
                  />
                  <Field
                    label="Session Timeout"
                    name="session_timeout"
                    type="number"
                    value={settings.session_timeout}
                    onChange={handleChange}
                  />
                  <Field
                    label="Maximum Login Attempts"
                    name="maximum_login_attempts"
                    type="number"
                    value={settings.maximum_login_attempts}
                    onChange={handleChange}
                  />
                  <Toggle
                    label="Remember Login"
                    name="remember_login"
                    checked={settings.remember_login}
                    onChange={handleChange}
                  />
                  <Toggle
                    label="Two-Factor Authentication"
                    name="two_factor_authentication"
                    checked={settings.two_factor_authentication}
                    onChange={handleChange}
                  />
                </div>
              )}

              {activeTab === "Backup & Restore" && (
                <div className="timeline">
                  <div className="timeline-item">
                    <strong>Last Backup</strong>
                    <p>{settings.last_backup || "No backup captured yet."}</p>
                  </div>
                  <div className="action-row">
                    <button
                      className="secondary-btn"
                      type="button"
                      onClick={downloadBackup}
                    >
                      Backup Database
                    </button>
                    <button
                      className="secondary-btn"
                      type="button"
                      onClick={downloadBackup}
                    >
                      Download Backup
                    </button>
                    <button
                      className="ghost-btn"
                      type="button"
                      onClick={() =>
                        setToast(
                          "Restore requires selecting a backup file from an admin workflow.",
                        )
                      }
                    >
                      Restore Database
                    </button>
                  </div>
                </div>
              )}

              {activeTab === "About" && (
                <div className="metrics-grid">
                  {Object.entries(backupInfo).map(([key, value]) => (
                    <article className="metric-card" key={key}>
                      <span>{key.replace(/_/g, " ")}</span>
                      <strong>{value}</strong>
                    </article>
                  ))}
                </div>
              )}

              <div className="action-row">
                <button className="primary-btn" type="submit" disabled={saving}>
                  {saving ? "Saving..." : "Save Settings"}
                </button>
                <button
                  className="icon-button"
                  type="button"
                  onClick={fetchSettings}
                  aria-label="Reload"
                  title="Reload"
                >
                  ⟳
                </button>
              </div>
            </section>
          </form>
        </main>
      </div>
    </div>
  );
}

export default Settings;
