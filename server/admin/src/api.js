const loginPath = `${import.meta.env.BASE_URL}login`;

const request = async (path, options = {}) => {
  const headers = {
    "Content-Type": "application/json",
    ...options.headers,
  };

  let response;
  try {
    response = await fetch(`/api${path}`, {
      ...options,
      headers,
      credentials: "include",
    });
  } catch {
    throw new Error("Cannot reach the server. Check that it is running.");
  }

  if (response.status === 401 && !path.startsWith("/auth/")) {
    window.location.assign(loginPath);
    throw new Error("Session expired.");
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Request failed.");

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
  login: (username, password) =>
    request("/auth/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    }),
  logout: () => request("/auth/logout", { method: "POST" }),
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
