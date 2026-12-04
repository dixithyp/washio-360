// Firebase Authentication, set up for email + password only.
// initializeAuth (instead of getAuth) skips the Google/Facebook pop-up sign-in code,
// which Washio 360 doesn't use, so the login pages download and start faster.
import { browserLocalPersistence, indexedDBLocalPersistence, initializeAuth } from 'firebase/auth'
import { app } from './config'

export const auth = initializeAuth(app, {
  persistence: [indexedDBLocalPersistence, browserLocalPersistence],
})
