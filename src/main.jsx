import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
// App itself doesn't start Firebase (its pages load it on demand), so it is safe to import directly.
import App from './App.jsx'
import { reloadForNewVersion } from './utils/reloadForNewVersion'

// A page file from an older version couldn't be loaded (a new version was deployed while this
// page was open): reload to get the new version, before React shows the crash screen.
window.addEventListener('vite:preloadError', (event) => {
  if (reloadForNewVersion()) event.preventDefault()
})

const root = createRoot(document.getElementById('root'))

const firebaseReady = import.meta.env.VITE_FIREBASE_API_KEY && import.meta.env.VITE_FIREBASE_PROJECT_ID

if (!firebaseReady) {
  // No .env file yet: show setup help instead of a blank white page.
  root.render(
    <div className="flex min-h-screen items-center justify-center p-6">
      <div className="card max-w-lg p-8">
        <h1 className="text-xl font-bold text-navy-900">Firebase is not connected yet</h1>
        <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-slate-600">
          <li>
            In the project folder, copy <code className="font-mono">.env.example</code> to a new file named{' '}
            <code className="font-mono">.env</code>
          </li>
          <li>Paste your keys from Firebase Console → Project settings → Your apps</li>
          <li>
            Stop the server (<code className="font-mono">Ctrl + C</code>) and run{' '}
            <code className="font-mono">npm run dev</code> again
          </li>
        </ol>
      </div>
    </div>,
  )
} else {
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}
