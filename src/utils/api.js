
const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || ""
).replace(/\/+$/, "");

let refreshPromise = null;

// Generate a new access token using the refresh cookie
async function refreshAccessToken() {
  if (!refreshPromise) {
    refreshPromise = fetch(
      `${API_BASE_URL}/api/auth/refresh`,
      {
        method: "POST",
        credentials: "include",
      }
    )
      .then(async (response) => {
        const data = await response.json();

        if (!response.ok || !data.success || !data.token) {
          throw new Error(
            data.message || "Session expired. Please log in again."
          );
        }

        // Store renewed token in the same storage as adminUser
        const storage = localStorage.getItem("adminUser")
          ? localStorage
          : sessionStorage;

        storage.setItem("token", data.token);

        return data.token;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

// Common API function with automatic token renewal
export async function apiFetch(endpoint, options = {}) {
  const storage = localStorage.getItem("token")
    ? localStorage
    : sessionStorage;

  const token = storage.getItem("token");

  const makeRequest = (accessToken) => {
    const headers = new Headers(options.headers || {});

    if (accessToken) {
      headers.set("Authorization", `Bearer ${accessToken}`);
    }

    return fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
      credentials: "include",
    });
  };

  let response = await makeRequest(token);

  // If access token expired, refresh and retry once
  if (response.status === 401 && endpoint !== "/api/auth/refresh") {
    try {
      const newToken = await refreshAccessToken();

      response = await makeRequest(newToken);

      // If retry also fails, end the session
      if (response.status === 401) {
        throw new Error("Session expired. Please log in again.");
      }
    } catch (error) {
      localStorage.removeItem("token");
      localStorage.removeItem("adminUser");

      sessionStorage.removeItem("token");
      sessionStorage.removeItem("adminUser");

      window.dispatchEvent(new Event("auth-logout"));

      window.location.href = "/login";

      throw error;
    }
  }

  return response;
}
