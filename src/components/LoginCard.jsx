// The ONE login page for Main Admins and shop owners (at /login).
// After signing in, the account's role decides where it goes: Main Admin → /admin, shop owner → /shop.
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Eye, EyeOff, Lock, Mail } from 'lucide-react'
import { HOME_FOR_ROLE, useAuth } from '../context/AuthContext'
import Logo from './ui/Logo'
import YentroxLink from './ui/YentroxLink'
import Alert from './ui/Alert'
import { Spinner } from './ui/Loader'
import { friendlyError } from '../utils/helpers'
import { usePageTitle } from '../hooks/usePageTitle'

// Google's "G" logo (official colours)
function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  )
}

export default function LoginCard() {
  const { user, loading, login, loginWithGoogle, logout, resetPassword } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false) // email + password
  const [googleBusy, setGoogleBusy] = useState(false)
  const loggingIn = useRef(false)
  usePageTitle('Login')

  // Opening the login page always asks for a fresh sign-in:
  // if someone is still signed in from before, sign them out first.
  useEffect(() => {
    if (!loading && user && !loggingIn.current) logout()
  }, [loading, user, logout])

  const goHome = (profile) => navigate(HOME_FOR_ROLE[profile.role], { replace: true })

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    loggingIn.current = true
    try {
      goHome(await login(email, password))
    } catch (err) {
      loggingIn.current = false
      setError(friendlyError(err))
      setSubmitting(false)
    }
  }

  async function handleGoogle() {
    setError('')
    setGoogleBusy(true)
    loggingIn.current = true
    try {
      goHome(await loginWithGoogle())
    } catch (err) {
      loggingIn.current = false
      // Closing Google's window isn't an error worth showing
      if (err?.code !== 'auth/popup-closed-by-user' && err?.code !== 'auth/cancelled-popup-request') {
        setError(friendlyError(err))
      }
      setGoogleBusy(false)
    }
  }

  // ----- Forgot password -----
  const [mode, setMode] = useState('login') // 'login' | 'reset'
  const [resetSent, setResetSent] = useState(false)

  function openReset() {
    setError('')
    setResetSent(false)
    setMode('reset')
  }

  function backToLogin() {
    setError('')
    setMode('login')
  }

  async function handleReset(e) {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await resetPassword(email)
      setResetSent(true)
    } catch (err) {
      // For privacy, don't reveal whether an account exists for this email
      if (err?.code === 'auth/user-not-found') setResetSent(true)
      else setError(friendlyError(err))
    } finally {
      setSubmitting(false)
    }
  }

  const busy = submitting || googleBusy

  return (
    <div className="flex min-h-screen bg-surface">
      {/* Left brand panel (desktop only) */}
      <div className="tread relative hidden w-[46%] overflow-hidden bg-navy-900 p-12 lg:flex lg:flex-col lg:justify-between xl:p-16">
        <div className="pointer-events-none absolute -top-32 -right-32 h-[28rem] w-[28rem] rounded-full bg-brand-500/20 blur-3xl" />
        {/* Large water drop outlines */}
        <svg className="pointer-events-none absolute right-10 bottom-24 h-80 w-80 opacity-[0.12]" viewBox="0 0 100 100" fill="none" aria-hidden="true">
          <path d="M50 6C36 25 22 41 22 58a28 28 0 0 0 56 0C78 41 64 25 50 6z" stroke="#EAF4FC" strokeWidth="1.2" />
          <path d="M50 22C41 35 32 46 32 58a18 18 0 0 0 36 0c0-12-9-23-18-36z" stroke="#168BDF" strokeWidth="1.2" />
          <path d="M8 62a42 42 0 0 0 84 0" stroke="#EAF4FC" strokeWidth="0.8" strokeDasharray="3 4" />
        </svg>

        <Logo dark showTagline size={40} />

        <div className="relative max-w-lg">
          <p className="eyebrow text-brand-300">Washio 360 portal</p>
          <h2 className="mt-4 text-[44px] leading-[1.1] font-extrabold text-white">
            Scan. Wash. <span className="text-brand-400">Shine.</span>
          </h2>
          <p className="mt-5 text-lg leading-relaxed text-slate-300">
            Digital customer registration for modern car wash shops. Customers scan a QR code and appear on your dashboard
            instantly.
          </p>
          <div className="mt-8 flex flex-wrap gap-2.5">
            {['QR registration', 'Live customer list', 'Secure by Firebase'].map((t) => (
              <span key={t} className="rounded-full bg-white/[0.06] px-3.5 py-1.5 text-sm text-slate-200 ring-1 ring-white/10">
                {t}
              </span>
            ))}
          </div>
        </div>

        <p className="relative text-sm text-slate-500"><YentroxLink prefix={`© ${new Date().getFullYear()}`} className="hover:text-slate-300" /></p>
      </div>

      {/* Form */}
      <div className="flex flex-1 items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-[400px]">
          <div className="mb-8 flex justify-center lg:hidden">
            <Logo showTagline />
          </div>
          {mode === 'reset' ? (
            <>
              <h1 className="text-center text-[28px] font-bold">Reset password</h1>
              <p className="mt-1 text-center text-sm text-slate-500">
                Enter your login email. We'll send you a link to set a new password.
              </p>

              {resetSent ? (
                <div className="mt-8 space-y-5">
                  <Alert type="success">
                    If an account exists for {email.trim()}, a reset link has been sent. Check your inbox (and the
                    Spam folder), open the link, and choose a new password.
                  </Alert>
                  <button type="button" className="btn btn-primary w-full" onClick={backToLogin}>
                    Back to login
                  </button>
                </div>
              ) : (
                <form onSubmit={handleReset} className="mt-8 space-y-5">
                  <Alert>{error}</Alert>
                  <div>
                    <label className="label" htmlFor="resetEmail">Email</label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        id="resetEmail"
                        type="email"
                        required
                        autoComplete="email"
                        className="input py-3 pl-10"
                        placeholder="you@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                    </div>
                  </div>
                  <button type="submit" className="btn btn-primary w-full" disabled={submitting}>
                    {submitting && <Spinner className="h-4 w-4 text-white" />}
                    {submitting ? 'Sending…' : 'Send reset link'}
                  </button>
                  <button type="button" className="btn btn-secondary w-full" onClick={backToLogin}>
                    Back to login
                  </button>
                </form>
              )}
            </>
          ) : (
            <>
              <h1 className="text-center text-[28px] font-bold">Login</h1>

              <div className="mt-8 space-y-5">
                <Alert>{error}</Alert>

                {/* Option 1: Google account */}
                <button
                  type="button"
                  onClick={handleGoogle}
                  disabled={busy}
                  className="btn btn-secondary w-full py-3 text-navy-900"
                >
                  {googleBusy ? <Spinner className="h-5 w-5" /> : <GoogleIcon />}
                  {googleBusy ? 'Waiting for Google…' : 'Continue with Google'}
                </button>

                <div className="flex items-center gap-3 text-xs font-medium text-slate-400" aria-hidden="true">
                  <span className="h-px flex-1 bg-line" />
                  or sign in with email
                  <span className="h-px flex-1 bg-line" />
                </div>

                {/* Option 2: email + password */}
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div>
                    <label className="label" htmlFor="email">Email</label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        id="email"
                        type="email"
                        required
                        autoComplete="email"
                        className="input py-3 pl-10"
                        placeholder="you@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label className="text-sm font-medium text-navy-800" htmlFor="password">Password</label>
                      <button type="button" onClick={openReset} className="text-sm font-medium text-brand-600 hover:underline">
                        Forgot password?
                      </button>
                    </div>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        id="password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        autoComplete="current-password"
                        className="input py-3 pr-11 pl-10"
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                      />
                      {/* Show / hide the password */}
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="icon-btn absolute top-1/2 right-1.5 -translate-y-1/2"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        aria-pressed={showPassword}
                        title={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                  <button type="submit" className="btn btn-primary w-full py-3" disabled={busy}>
                    {submitting && <Spinner className="h-4 w-4 text-white" />}
                    {submitting ? 'Signing in…' : 'Sign in'}
                    {!submitting && <ArrowRight className="h-4 w-4" />}
                  </button>
                </form>
              </div>
            </>
          )}

          <p className="mt-8 text-center text-sm text-slate-500">
            <Link to="/" className="font-medium text-brand-600 hover:underline">← Back to home</Link>
          </p>
          <p className="mt-8 text-center text-xs text-slate-400"><YentroxLink className="hover:text-brand-600" /></p>
        </div>
      </div>
    </div>
  )
}
