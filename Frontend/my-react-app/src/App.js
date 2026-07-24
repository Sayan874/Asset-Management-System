import "./App.css";
import React, { useEffect, useState } from "react";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import AddAsset from "./pages/AddAsset";
import AssetList from "./pages/AssetList";
import Update from "./pages/Update";
import Users from "./pages/Users";
import Reports from "./pages/Reports";
import Maintenance from "./pages/Maintenance";
import Analytics from "./pages/Analytics";
import Departments from "./pages/Departments";
import Settings from "./pages/Settings";

function App() {
  const [theme, setTheme] = useState(
    () => window.localStorage.getItem("asset-theme") || "light",
  );
  const query = new URLSearchParams(window.location.search);
  const page = query.get("page");

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem("asset-theme", theme);
  }, [theme]);

  const toggleTheme = () =>
    setTheme((currentTheme) => (currentTheme === "light" ? "dark" : "light"));

  const sharedProps = { theme, toggleTheme };

  let content = <Login {...sharedProps} />;
  if (page === "dashboard") {
    content = <Dashboard {...sharedProps} />;
  } else if (page === "add") {
    content = <AddAsset {...sharedProps} />;
  } else if (page === "list") {
    content = <AssetList {...sharedProps} />;
  } else if (page === "update") {
    content = <Update {...sharedProps} />;
  } else if (page === "users") {
    content = <Users {...sharedProps} />;
  } else if (page === "reports") {
    content = <Reports {...sharedProps} />;
  } else if (page === "maintenance") {
    content = <Maintenance {...sharedProps} />;
  } else if (page === "analytics") {
    content = <Analytics {...sharedProps} />;
  } else if (page === "departments") {
    content = <Departments {...sharedProps} />;
  } else if (page === "settings") {
    content = <Settings {...sharedProps} />;
  }

  return <div className="app-shell">{content}</div>;
}

export default App;
