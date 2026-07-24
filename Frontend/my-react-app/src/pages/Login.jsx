import React, { useState } from "react";

const VALID_USERNAME = "admin";
const VALID_PASSWORD = "admin123";

function Login({ theme, toggleTheme }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!username.trim() || !password.trim()) {
      setError("Enter both login ID and password.");
      return;
    }

    setLoading(true);
    window.setTimeout(() => {
      if (username === VALID_USERNAME && password === VALID_PASSWORD) {
        setSuccess("Login successful. Opening your asset workspace...");
        if (rememberMe) {
          window.localStorage.setItem("asset-login", username);
        }
        window.location.href = `${window.location.origin}?page=dashboard`;
        return;
      }

      setLoading(false);
      setError("Invalid login ID or password. Use admin / admin123.");
    }, 550);
  };

  return (
    <main className="login-shell">
      <section className="login-art" aria-label="Asset management overview">
        <div>
          <p className="eyebrow">AssetOps Enterprise</p>
          <h1>Control every asset from a polished command center.</h1>
          <p className="hero-copy">
            A premium workspace for inventory, ownership, warranty, and
            lifecycle visibility across your organization.
          </p>
        </div>
        <div className="asset-illustration" aria-hidden="true">
          <div className="illustration-card one">
            <strong>1,248</strong>
            <p className="brand-subtitle">Tracked assets</p>
          </div>
          <div className="illustration-card two">
            <strong>96%</strong>
            <p className="brand-subtitle">Audit ready</p>
          </div>
          <div className="illustration-card three">
            <strong>24</strong>
            <p className="brand-subtitle">Warranty alerts</p>
          </div>
        </div>
      </section>

      <section className="login-card" aria-label="Login form">
        <div className="brand-lockup">
          <div className="brand-mark">AM</div>
          <div>
            <p className="brand-title">Asset Management</p>
            <p className="brand-subtitle">Secure administrator access</p>
          </div>
          <button
            className="theme-toggle"
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
          >
            {theme === "light" ? "☾" : "☀"}
          </button>
        </div>

        <h1>Welcome back</h1>
        <p>Sign in to manage assets, assignments, updates, and reports.</p>

        <form onSubmit={handleSubmit} className="login-form">
          <label className="floating-field">
            <span>Login ID</span>
            <input
              type="text"
              name="username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder="admin"
              autoComplete="username"
              required
            />
          </label>

          <div className="floating-field">
            <span>Password</span>
            <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="admin123"
                autoComplete="current-password"
                required
                style={{ width: "100%", paddingRight: "4.5rem" }}
              />
              <button
                className="ghost-btn"
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                style={{
                  position: "absolute",
                  right: "0.6rem",
                  padding: "0.2rem 0.5rem",
                  fontSize: "0.78rem",
                  lineHeight: 1,
                  whiteSpace: "nowrap",
                }}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          <div className="form-options">
            <label className="remember-check">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(event) => setRememberMe(event.target.checked)}
              />
              Remember me
            </label>
            <a href="/?page=dashboard" onClick={(event) => event.preventDefault()}>
              Forgot password?
            </a>
          </div>

          {success && <div className="toast success">✓ <span>{success}</span></div>}
          {error && <div className="toast error">! <span>{error}</span></div>}

          <button type="submit" className="primary-btn" disabled={loading}>
            {loading ? "Verifying..." : "Sign in"}
          </button>
        </form>
      </section>
    </main>
  );
}

export default Login;
