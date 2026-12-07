// What the pages look like before an administrator changes anything. It must
// match the defaults the server returns.

export const DEFAULT_PAGE_APPEARANCE = {
  themeMode: "system",
  accentColor: null,
  overlayOpacity: 0,
  overlayBlur: 0,
  backgroundDesktop: null,
  backgroundMobile: null,
}

export const DEFAULT_APPEARANCE = {
  branding: { siteName: null, logo: null },
  pages: {
    customer: DEFAULT_PAGE_APPEARANCE,
    admin: DEFAULT_PAGE_APPEARANCE,
  },
}

// Names shown when the administrator has not set one.
export const DEFAULT_CUSTOMER_NAME = "Wi-Fi Portal"
export const DEFAULT_ADMIN_NAME = "Wi-Fi Coupon Portal"

// The Customer page and the admin area (including login) are styled separately.
export function getPageKey(pathname) {
  return /^\/(admin|login|logout)(\/|$)/.test(pathname) ? "admin" : "customer"
}
