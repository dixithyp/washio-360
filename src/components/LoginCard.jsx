// Login screen shared by the Main Admin and Shop Admin portals.
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Eye, EyeOff, Link2, Lock, Mail, MailCheck } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import Logo from './ui/Logo'
import Alert from './ui/Alert'
import { Spinner } from './ui/Loader'
import SegmentedControl from './ui/SegmentedControl'
import { friendlyError } from '../utils/helpers'
import { isAdminSite } from '../utils/site'
import { usePageTitle } from '../hooks/usePageTitle'

export default function LoginCard({ title, subtitle, role, redirectTo }) {
  const { login, sendLoginLink, isLoginLink, savedLinkEmail, loginWithLink, resetPassword } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  usePageTitle(isAdminSite ? 'Main Admin login' : 'Login')

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await login(email, password, role)
      navigate(redirectTo, { replace: true })
    } catch (err) {
      setError(friendlyError(err))
      setSubmitting(false)
    }
  }

  // ----- Option 2: email sign-in link (free) -----
  const [method, setMethod] = useState('password') // 'password' | 'link'
  const [linkSentTo, setLinkSentTo] = useState('') // email the link was sent to ('' = not sent yet)
  const [cooldown, setCooldown] = useState(0) // seconds until "Resend" is allowed

  // Did the user arrive here by tapping the link in their email?
  const [arrival, setArrival] = useState(() => {
    const link = isLoginLink()
    return { link, needEmail: link && !savedLinkEmail(), error: '' }
  })
  const [confirmEmail, setConfirmEmail] = useState('')
  const finishingRef = useRef(false)

  useEffect(() => {
    if (cooldown <= 0) return
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000)
    return () => clearTimeout(t)
  }, [cooldown])

  // Opened the link on the same device: sign in straight away
  useEffect(() => {
    if (!arrival.link || arrival.needEmail || finishingRef.current) return
    finishingRef.current = true
    loginWithLink(savedLinkEmail(), role)
      .then(() => navigate(redirectTo, { replace: true }))
      .catch((err) => setArrival((a) => ({ ...a, error: friendlyError(err) })))
  }, [arrival.link, arrival.needEmail, loginWithLink, savedLinkEmail, role, navigate, redirectTo])

  // Opened the link on another device: confirm the email first
  async function finishWithConfirmedEmail(e) {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await loginWithLink(confirmEmail, role)
      navigate(redirectTo, { replace: true })
    } catch (err) {
      setError(friendlyError(err))
      setSubmitting(false)
    }
  }

  function leaveLink() {
    // Clean the link out of the address bar and show the normal login
    navigate(window.location.pathname, { replace: true })
    setArrival({ link: false, needEmail: false, error: '' })
    setError('')
  }

  function switchMethod(next) {
    setMethod(next)
    setError('')
    setLinkSentTo('')
  }

  async function sendLink(e) {
    e?.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await sendLoginLink(email)
      setLinkSentTo(email.trim())
      setCooldown(60)
    } catch (err) {
      setError(friendlyError(err))
    } finally {
      setSubmitting(false)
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
          <p className="eyebrow text-brand-300">{isAdminSite ? 'Main Admin console' : 'Shop owner portal'}</p>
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

        <p className="relative text-sm text-slate-500">© {new Date().getFullYear()} Yentrox Technologies</p>
      </div>

      {/* Form */}
      <div className="flex flex-1 items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-[400px]">
          <div className="mb-10 lg:hidden">
            <Logo showTagline />
          </div>
          {arrival.link ? (
            /* Arrived by tapping the sign-in link */
            arrival.needEmail ? (
              <>
                <h1 className="text-[28px] font-bold">Confirm your email</h1>
                <p className="mt-1 text-sm text-slate-500">
                  You opened the sign-in link on a different device. Type the email you asked for the link with.
                </p>
                <form onSubmit={finishWithConfirmedEmail} className="mt-8 space-y-5">
                  <Alert>{error}</Alert>
                  <div>
                    <label className="label" htmlFor="confirmEmail">Email</label>
                    <input
                      id="confirmEmail"
                      type="email"
                      required
                      autoComplete="email"
                      className="input py-3"
                      placeholder="you@example.com"
                      value={confirmEmail}
                      onChange={(e) => setConfirmEmail(e.target.value)}
                    />
                  </div>
                  <button type="submit" className="btn btn-primary w-full py-3" disabled={submitting}>
                    {submitting && <Spinner className="h-4 w-4 text-white" />}
                    {submitting ? 'Signing in…' : 'Sign in'}
                  </button>
                  <button type="button" className="btn btn-secondary w-full" onClick={leaveLink}>
                    Back to login
                  </button>
                </form>
              </>
            ) : arrival.error ? (
              <>
                <h1 className="text-[28px] font-bold">Sign-in link didn't work</h1>
                <div className="mt-6 space-y-5">
                  <Alert>{arrival.error}</Alert>
                  <button type="button" className="btn btn-primary w-full" onClick={leaveLink}>
                    Back to login
                  </button>
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center py-10 text-center" role="status">
                <Spinner className="h-8 w-8" />
                <p className="mt-4 font-semibold text-navy-900">Signing you in…</p>
              </div>
            )
          ) : mode === 'reset' ? (
            <>
              <h1 className="text-[28px] font-bold">Reset password</h1>
              <p className="mt-1 text-sm text-slate-500">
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
          <h1 className="text-[28px] font-bold">{title}</h1>
          <p className="mt-1 text-sm text-slate-500">{subtitle}</p>

          {/* Choose how to sign in */}
          <div className="mt-6">
            <SegmentedControl
              label="Sign-in method"
              value={method}
              onChange={switchMethod}
              options={[
                { value: 'password', label: 'Password' },
                { value: 'link', label: 'Email link' },
              ]}
            />
          </div>

          {method === 'password' ? (
          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <Alert>{error}</Alert>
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
            <button type="submit" className="btn btn-primary w-full py-3" disabled={submitting}>
              {submitting && <Spinner className="h-4 w-4 text-white" />}
              {submitting ? 'Signing in…' : 'Sign in'}
              {!submitting && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>
          ) : !linkSentTo ? (
            /* Email link: step 1 — ask for the email */
            <form onSubmit={sendLink} className="mt-6 space-y-5">
              <Alert>{error}</Alert>
              <div>
                <label className="label" htmlFor="linkEmail">Email</label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="linkEmail"
                    type="email"
                    required
                    autoComplete="email"
                    className="input py-3 pl-10"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <p className="mt-1 text-xs text-slate-400">We'll email you a sign-in link. No password needed.</p>
              </div>
              <button type="submit" className="btn btn-primary w-full py-3" disabled={submitting}>
                {submitting ? <Spinner className="h-4 w-4 text-white" /> : <Link2 className="h-4 w-4" />}
                {submitting ? 'Sending link…' : 'Email me a sign-in link'}
              </button>
            </form>
          ) : (
            /* Email link: step 2 — check your inbox */
            <div className="mt-6 space-y-5">
              <div className="rounded-2xl bg-brand-50 p-5 text-center ring-1 ring-brand-100">
                <MailCheck className="mx-auto h-10 w-10 text-brand-600" />
                <p className="mt-3 font-semibold text-navy-900">Check your email</p>
                <p className="mt-1 text-sm text-slate-600">
                  We sent a sign-in link to <span className="font-semibold break-all text-navy-900">{linkSentTo}</span>. Open
                  it on this device to sign in. It may take a minute; check the Spam folder too.
                </p>
              </div>
              <Alert>{error}</Alert>
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <button type="button" className="font-medium text-brand-600 hover:underline" onClick={() => switchMethod('link')}>
                  Use a different email
                </button>
                <button
                  type="button"
                  className="font-medium text-brand-600 hover:underline disabled:cursor-not-allowed disabled:text-slate-400 disabled:no-underline"
                  onClick={() => sendLink()}
                  disabled={submitting || cooldown > 0}
                >
                  {cooldown > 0 ? `Resend link in ${cooldown}s` : 'Resend link'}
                </button>
              </div>
            </div>
          )}
          </>
          )}

          {/* The admin site has no home page, so no back link there */}
          {!isAdminSite && (
            <p className="mt-8 text-center text-sm text-slate-500">
              <Link to="/" className="font-medium text-brand-600 hover:underline">← Back to home</Link>
            </p>
          )}
          <p className="mt-8 text-center text-xs text-slate-400">Powered by Yentrox Technologies</p>
        </div>
      </div>
    </div>
  )
}
