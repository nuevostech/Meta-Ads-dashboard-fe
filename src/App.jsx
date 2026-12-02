
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { useEffect, useState } from "react";

// Common Layout
import AdminLayout from "./components/layout/AdminLayout";

// Pages
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import AdAccounts from "./pages/AdAccounts";
import Alerts from "./pages/Alerts";
import Performance from "./pages/Performance";
import Campaigns from "./pages/Campaigns";
import Reports from "./pages/Reports";
import Settings from "./pages/Settings";

import "./App.css";

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || ""
).replace(/\/+$/, "");

// Check authentication and renew access token
function AuthProvider() {
  const [authStatus, setAuthStatus] = useState("checking");

  // Listen for successful login
  useEffect(() => {
    const handleLogin = () => {
      setAuthStatus("loggedIn");
    };

    window.addEventListener("auth-login", handleLogin);

    return () => {
      window.removeEventListener("auth-login", handleLogin);
    };
  }, []);

  // Listen for logout
  useEffect(() => {
    const handleLogout = () => {
      setAuthStatus("loggedOut");
    };

    window.addEventListener("auth-logout", handleLogout);

    return () => {
      window.removeEventListener("auth-logout", handleLogout);
    };
  }, []);

  // Check authentication and refresh access token
  useEffect(() => {
    let isMounted = true;

    const checkAuthentication = async () => {
      try {
        const response = await fetch(
          `${API_BASE_URL}/api/auth/refresh`,
          {
            method: "POST",
            credentials: "include",
          }
        );

        const data = await response.json();

        if (!response.ok || !data.success || !data.token) {
          localStorage.removeItem("token");
          localStorage.removeItem("adminUser");

          sessionStorage.removeItem("token");
          sessionStorage.removeItem("adminUser");

          if (isMounted) {
            setAuthStatus("loggedOut");
          }

          return;
        }

        // Store renewed access token in the correct storage
        const storage = localStorage.getItem("adminUser")
          ? localStorage
          : sessionStorage.getItem("adminUser")
            ? sessionStorage
            : localStorage;

        storage.setItem("token", data.token);

        if (isMounted) {
          setAuthStatus("loggedIn");
        }

      } catch (error) {
        console.error("Authentication check failed:", error);

        // Do not automatically delete saved credentials
        // when there is a temporary network error.
        if (isMounted) {
          setAuthStatus("loggedOut");
        }
      }
    };

    checkAuthentication();

    return () => {
      isMounted = false;
    };
  }, []);

  if (authStatus === "checking") {
    return <div className="auth-loading">Checking login...</div>;
  }

  return (
    <Routes>
      <Route
        path="/"
        element={
          <Navigate
            to={authStatus === "loggedIn" ? "/dashboard" : "/login"}
            replace
          />
        }
      />

      <Route
        path="/login"
        element={
          authStatus === "loggedIn"
            ? <Navigate to="/dashboard" replace />
            : <Login />
        }
      />

      <Route
        element={
          authStatus === "loggedIn"
            ? <AdminLayout />
            : <Navigate to="/login" replace />
        }
      >
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/ad-accounts" element={<AdAccounts />} />
        <Route path="/alerts" element={<Alerts />} />
        <Route path="/performance" element={<Performance />} />
        <Route path="/campaigns" element={<Campaigns />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/settings" element={<Settings />} />
      </Route>

      <Route
        path="*"
        element={<Navigate to="/login" replace />}
      />
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider />
    </BrowserRouter>
  );
}

export default App;
