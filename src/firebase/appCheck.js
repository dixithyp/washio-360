// Firebase App Check: proves requests come from the real Washio 360 website (not bots or scripts), using Google Fraud Defense (reCAPTCHA Enterprise),
// which protects the public customer-registration form from spam.
//
// It is switched on only when VITE_RECAPTCHA_SITE_KEY is set in .env (see README section 9).
// Without the key the app works exactly as before.
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check'

export function startAppCheck(app) {
  const siteKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY
  if (!siteKey) return null
  // Local testing: set VITE_APPCHECK_DEBUG=true and register the debug token shown in the console
  if (import.meta.env.VITE_APPCHECK_DEBUG === 'true') {
    self.FIREBASE_APPCHECK_DEBUG_TOKEN = true
  }
  try {
    return initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider(siteKey),
      isTokenAutoRefreshEnabled: true,
    })
  } catch (err) {
    console.warn('App Check could not start:', err)
    return null
  }
}
