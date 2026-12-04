// Washio 360 runs as TWO websites from the same code:
//   Main site  (shop owners + customers):  e.g. washio-360.web.app      | dev: localhost:5173
//   Admin site (Main Admin only):           e.g. washio-360-admin.web.app | dev: admin.localhost:5173
// This file decides which one we are on, based on the web address.

const hostname = window.location.hostname
const adminHost = import.meta.env.VITE_ADMIN_HOST

export const isAdminSite = hostname.startsWith('admin.') || (!!adminHost && hostname === adminHost)

// Address of the MAIN site (used inside QR codes, even when created on the admin site).
export function getMainSiteUrl() {
  const configured = import.meta.env.VITE_PUBLIC_APP_URL
  if (configured) return configured.replace(/\/$/, '')
  if (hostname.startsWith('admin.')) return window.location.origin.replace('//admin.', '//')
  return window.location.origin
}

// True when we can't be sure where QR codes should point (admin site in production without VITE_PUBLIC_APP_URL).
export const mainSiteUrlMissing =
  isAdminSite && !import.meta.env.VITE_PUBLIC_APP_URL && !hostname.startsWith('admin.')
