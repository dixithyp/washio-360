// Catches any crash while showing a page, so people see a helpful message instead of a blank screen.
// Special case: after a new version is deployed (or the dev server restarts), the browser may ask for
// page files that no longer exist. That is fixed by reloading once, which we do automatically.
import { Component } from 'react'
import { AlertTriangle, RefreshCw } from 'lucide-react'
import { isOutdatedFilesError, reloadForNewVersion } from '../utils/reloadForNewVersion'

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('Washio 360 crashed:', error, info?.componentStack)
    // Outdated page files after a new deploy: reload once (at most every 15 s, so no reload loop)
    if (isOutdatedFilesError(error)) reloadForNewVersion()
  }

  render() {
    const { error } = this.state
    if (!error) return this.props.children
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface p-4">
        <div className="card w-full max-w-md p-8 text-center" role="alert">
          <AlertTriangle className="mx-auto h-12 w-12 text-amber-500" />
          <h1 className="mt-4 text-xl font-bold text-navy-900">Something went wrong</h1>
          <p className="mt-2 text-sm text-slate-600">
            {isOutdatedFilesError(error)
              ? 'A newer version of Washio 360 is available. Please reload the page.'
              : 'This page could not be shown. Reloading usually fixes it.'}
          </p>
          <p className="mt-4 rounded-lg bg-surface px-3 py-2 text-left font-mono text-xs break-words text-slate-500">
            {String(error?.message || error)}
          </p>
          <button className="btn btn-primary mt-6" onClick={() => window.location.reload()}>
            <RefreshCw className="h-4 w-4" /> Reload
          </button>
        </div>
      </div>
    )
  }
}
