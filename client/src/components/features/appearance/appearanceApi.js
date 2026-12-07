import { apiRequest, resolveApiUrl } from "@/lib/api.js"

function resolveMedia(media) {
  return media ? { ...media, url: resolveApiUrl(media.url) } : null
}

function resolvePage(page) {
  return {
    ...page,
    backgroundDesktop: resolveMedia(page.backgroundDesktop),
    backgroundMobile: resolveMedia(page.backgroundMobile),
  }
}

// The server sends relative file paths; the browser needs full URLs.
function resolveAppearance(data) {
  return {
    branding: {
      siteName: data.branding.siteName,
      logo: resolveMedia(data.branding.logo),
    },
    pages: {
      customer: resolvePage(data.pages.customer),
      admin: resolvePage(data.pages.admin),
    },
  }
}

// Public: needed by every visitor, logged in or not.
export async function fetchAppearance() {
  return resolveAppearance(await apiRequest("/api/appearance"))
}

// Admin only. Sends the file as multipart form data.
export async function uploadAppearanceMedia(file, purpose) {
  const body = new FormData()
  body.append("purpose", purpose)
  body.append("file", file)
  const data = await apiRequest("/api/appearance/media", {
    method: "POST",
    body,
  })
  return resolveMedia(data.media)
}

export async function saveBranding({ siteName, logoMediaId }) {
  const data = await apiRequest("/api/appearance/branding", {
    method: "PUT",
    body: { siteName, logoMediaId },
  })
  return resolveAppearance(data)
}

export async function savePageAppearance(pageKey, draft) {
  const data = await apiRequest(`/api/appearance/pages/${pageKey}`, {
    method: "PUT",
    body: toPagePayload(draft),
  })
  return resolveAppearance(data)
}

// The exact fields the server accepts. Also used to tell if a draft changed.
export function toPagePayload(draft) {
  return {
    themeMode: draft.themeMode,
    accentColor: draft.accentColor,
    overlayOpacity: draft.overlayOpacity,
    overlayBlur: draft.overlayBlur,
    backgroundDesktopMediaId: draft.backgroundDesktop?.id ?? null,
    backgroundMobileMediaId: draft.backgroundMobile?.id ?? null,
  }
}
