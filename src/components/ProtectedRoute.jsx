// Only lets a user in if they are logged in AND have the right role.
import { Navigate, Outlet } from 'react-router-dom'
import { RefreshCw, ShieldAlert, WifiOff } from 'lucide-react'
import { HOME_FOR_ROLE, useAuth } from '../context/AuthContext'
import { FullPageLoader } from './ui/Loader'

export default function ProtectedRoute({ role, loginPath }) {
  const { user, profile, profileError, retryProfile, loading, logout } = useAuth()

  if (loading) return <FullPageLoader />
  if (!user) return <Navigate to={loginPath} replace />

  // Couldn't load the account (network problem) — don't mistake it for "no access"
  if (profileError) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <div className="card max-w-md p-8 text-center" role="alert">
          <WifiOff className="mx-auto h-12 w-12 text-amber-500" />
          <h1 className="mt-4 text-xl font-bold text-navy-900">Couldn't load your account</h1>
          <p className="mt-2 text-sm text-slate-600">Please check your internet connection and try again.</p>
          <div className="mt-6 flex flex-col-reverse justify-center gap-2 sm:flex-row">
            <button className="btn btn-danger" onClick={logout}>Log out</button>
            <button className="btn btn-primary" onClick={retryProfile}>
              <RefreshCw className="h-4 w-4" /> Try again
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (profile?.role !== role) {
    // Signed in to the other portal (e.g. a shop owner opened /admin): go to their own dashboard
    if (HOME_FOR_ROLE[profile?.role]) return <Navigate to={HOME_FOR_ROLE[profile.role]} replace />
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <div className="card max-w-md p-8 text-center">
          <ShieldAlert className="mx-auto h-12 w-12 text-red-500" />
          <h1 className="mt-4 text-xl font-bold text-navy-900">Access denied</h1>
          <p className="mt-2 text-sm text-slate-600">
            Your account ({user.email}) does not have access to this portal.
          </p>
          <button className="btn btn-danger mt-6" onClick={logout}>
            Log out
          </button>
        </div>
      </div>
    )
  }

  return <Outlet />
}
