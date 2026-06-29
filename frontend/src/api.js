const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

async function request(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`${res.status} ${res.statusText}: ${body}`);
  }
  if (res.status === 204) return null;
  return res.json();
}

export const api = {
  listApplications: () => request("/applications"),
  getApplication: (id) => request(`/applications/${id}`),
  createApplication: (payload) =>
    request("/applications", { method: "POST", body: JSON.stringify(payload) }),
  updateApplication: (id, payload) =>
    request(`/applications/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
  deleteApplication: (id) => request(`/applications/${id}`, { method: "DELETE" }),
  moveStatus: (id, status, notes) =>
    request(`/applications/${id}/status`, {
      method: "POST",
      body: JSON.stringify({ status, notes: notes || null }),
    }),
    getAnalytics: () => request("/analytics"),
};
