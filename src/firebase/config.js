// Firebase setup: connects the app to your Firebase project.
// The values come from the .env file (see .env.example).
// Each Firebase feature has its own small file, so a page only downloads what it uses:
//   ./db.js   – full Firestore (live updates, dashboards)
//   ./lite.js – Firestore Lite (public QR page)
//   ./auth.js – login
import { initializeApp } from 'firebase/app'
import { startAppCheck } from './appCheck'

export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
  console.error('Firebase config is missing. Create a .env file from .env.example and restart "npm run dev".')
}

export const app = initializeApp(firebaseConfig)
// Must start before any database or login request, so every request carries an App Check token
startAppCheck(app)
