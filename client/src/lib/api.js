const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ??
  (import.meta.env.DEV ? "http://localhost:5000" : "")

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
