const resolveApiBase = () => {
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL.replace(/\/+$/, "");
  }

  if (
    import.meta.env.DEV ||
    (typeof window !== "undefined" &&
      window.location.pathname.startsWith("/admin"))
  ) {
    return "";
  }

  return "https://api.beebaboys.cloud";
};

const API_BASE_URL = resolveApiBase();
const TOKEN_KEY = "beeba_admin_token";
const loginPath = `${import.meta.env.BASE_URL}login`;

const readToken = () => {
  try {
    return sessionStorage.getItem(TOKEN_KEY) || "";
  } catch {
    return "";
  }
};

const writeToken = (token) => {
  try {
    if (token) sessionStorage.setItem(TOKEN_KEY, token);
    else sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    // storage disabled
  }
};

const request = async (path, options = {}) => {
  const token = readToken();
  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  let response;

  try {
    response = await fetch(`${API_BASE_URL}/api${path}`, {
      ...options,
      headers,
      credentials: "include",
    });
  } catch {
    throw new Error("Cannot reach the server. Check that it is running.");
  }

  if (response.status === 401 && !path.startsWith("/auth/")) {
    writeToken("");
    window.location.assign(loginPath);
    throw new Error("Session expired.");
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error || "Request failed.");
  }

  return data;
};

const query = (params = {}) => {
  const search = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value !== "" && value !== undefined && value !== null) {
      search.set(key, String(value));
    }
  }

  const string = search.toString();
  return string ? `?${string}` : "";
};

export const api = {
  login: async (username, password) => {
    const data = await request("/auth/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    });
    if (data?.token) writeToken(data.token);
    return data;
  },

  logout: async () => {
    writeToken("");
    return request("/auth/logout", { method: "POST" });
  },

  me: () => request("/auth/me"),
  dashboard: () => request("/admin/dashboard"),
  list: (resource, params) => request(`/admin/${resource}${query(params)}`),
  get: (resource, id) => request(`/admin/${resource}/${id}`),

  create: (resource, payload) =>
    request(`/admin/${resource}`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  update: (resource, id, payload) =>
    request(`/admin/${resource}/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  remove: (resource, id) =>
    request(`/admin/${resource}/${id}`, { method: "DELETE" }),

  settings: () => request("/admin/settings"),

  saveSettings: (payload) =>
    request("/admin/settings", {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
};
