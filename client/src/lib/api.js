const API_BASE_URL = import.meta.env.PROD
  ? ""
  : (import.meta.env.VITE_API_BASE_URL ?? "http://localhost:5000")

// Turns a server path such as "/api/appearance/media/x.png" into a full URL
// for <img> and <video> tags, which do not go through apiRequest.
export function resolveApiUrl(path) {
  return `${API_BASE_URL}${path}`
}

export async function apiRequest(path, { method = "GET", body } = {}) {
  // A file upload must keep the browser's own multipart Content-Type.
  const isFormData = body instanceof FormData
  const headers = { Accept: "application/json" }
  if (!isFormData) {
    headers["Content-Type"] = "application/json"
  }

  const send = () =>
    fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      credentials: "include",
      body: body === undefined || isFormData ? body : JSON.stringify(body),
    })
  const response = await send()

  if (response.status === 204) {
    return null
  }

  const data = await response.json().catch(() => null)
  if (!response.ok) {
    throw new Error(
      data?.message ??
        data?.error ??
        `Request failed with status ${response.status}`
    )
  }
  return data
}

// Coin denomination API
export const coinDenominationApi = {
  list: () => apiRequest("/api/coin-denominations"),
  create: (data) =>
    apiRequest("/api/coin-denominations", { method: "POST", body: data }),
  update: (id, data) =>
    apiRequest(`/api/coin-denominations/${id}`, {
      method: "PATCH",
      body: data,
    }),
  delete: (id) =>
    apiRequest(`/api/coin-denominations/${id}`, { method: "DELETE" }),
}

// Coin slot API (hardware-driven via Allan 1239/1239A coin slot)
export const coinSlotApi = {
  getStatus: () => apiRequest("/api/coin-slot/status"),
  startSession: () => apiRequest("/api/coin-slot/start", { method: "POST" }),
  insertCoin: (value) =>
    apiRequest("/api/coin-slot/insert", { method: "POST", body: { value } }),
  finalizeSession: () =>
    apiRequest("/api/coin-slot/finalize", { method: "POST" }),
  cancelSession: () => apiRequest("/api/coin-slot/cancel", { method: "POST" }),
  checkIp: () => apiRequest("/api/coin-slot/check-ip"),
}
