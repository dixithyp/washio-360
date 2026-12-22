// Security headers for Washio 360.
// Used by the local preview server (vite.config.js) so they can be tested before deploying.
// KEEP IN SYNC with the "headers" in firebase.json (that's what the live site sends).
//
// What they do:
//   Content-Security-Policy – only lets the page load code/styles/fonts/connections from the
//                             places the app really uses (blocks injected scripts)
//   X-Frame-Options / frame-ancestors – nobody can embed the app in a frame (click-jacking)
//   X-Content-Type-Options – browsers must not guess file types
//   Referrer-Policy        – don't leak full page addresses to other sites
//   Permissions-Policy     – the app never needs camera, microphone, location or payments
export const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self' https://apis.google.com https://www.google.com/recaptcha/ https://www.gstatic.com/recaptcha/",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: blob:",
  "connect-src 'self' https://*.googleapis.com https://*.cloudfunctions.net https://*.run.app https://*.firebaseio.com wss://*.firebaseio.com https://www.google.com",
  "frame-src https://washio-360.firebaseapp.com https://www.google.com/recaptcha/ https://recaptcha.google.com/recaptcha/",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ')

export const SECURITY_HEADERS = {
  'Content-Security-Policy': CONTENT_SECURITY_POLICY,
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
  'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
}
