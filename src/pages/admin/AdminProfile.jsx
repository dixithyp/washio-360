// Main Admin's own account: details, password reset and sign out.
import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { Clock, KeyRound, LogOut, Mail, ShieldCheck, User } from 'lucide-react'
import PageHeader from '../../components/ui/PageHeader'
import Alert from '../../components/ui/Alert'
import DropIcon from '../../components/ui/DropIcon'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import { useAuth } from '../../context/AuthContext'
import { logAction } from '../../services/auditService'
import { friendlyError } from '../../utils/helpers'

function formatStamp(value) {
  if (!value) return '—'
  const d = new Date(value)
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

function Row({ icon: Icon, label, children }) {
  return (
    <div className="flex items-start gap-3 py-4">
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-slate-400">{label}</p>
        <div className="text-sm font-medium break-words text-navy-900">{children}</div>
      </div>
    </div>
  )
}

export default function AdminProfile() {
  const { user, profile, resetPassword } = useAuth()
  const { openLogoutDialog } = useOutletContext() || {}
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState({ type: 'error', text: '' })

  async function sendReset() {
    setBusy(true)
    try {
      await resetPassword(user.email)
      await logAction({
        action: 'admin.passwordReset',
        targetType: 'superAdmin',
        targetId: user.uid,
        targetName: 'Own account',
        details: `Reset link sent to ${user.email}`,
      })
      setMessage({ type: 'success', text: `A password reset link was sent to ${user.email}. Check your inbox and Spam folder.` })
    } catch (err) {
      setMessage({ type: 'error', text: friendlyError(err) })
    }
    setBusy(false)
    setConfirmOpen(false)
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        breadcrumbs={[{ label: 'Overview', to: '/admin' }, { label: 'My profile' }]}
        eyebrow="Account"
        title="My profile"
        subtitle="Your Main Admin account and its security."
      />
      {message.text && <div className="mb-6"><Alert type={message.type}>{message.text}</Alert></div>}

      <div className="card px-5 py-2 sm:px-6">
        <Row icon={User} label="Name">{profile?.name || '—'}</Row>
        <div className="border-t border-line" />
        <Row icon={Mail} label="Login email">{user?.email}</Row>
        <div className="border-t border-line" />
        <Row icon={ShieldCheck} label="Role">Main Admin (full access to all shops)</Row>
        <div className="border-t border-line" />
        <Row icon={Clock} label="Last sign-in">{formatStamp(user?.metadata?.lastSignInTime)}</Row>
      </div>

      <div className="card mt-6 p-5 sm:p-6">
        <div className="flex items-center gap-3">
          <DropIcon icon={KeyRound} size="sm" />
          <div>
            <h2 className="text-base font-bold">Account security</h2>
            <p className="text-sm text-slate-500">Passwords are handled securely by Firebase Authentication.</p>
          </div>
        </div>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <button className="btn btn-primary" onClick={() => setConfirmOpen(true)}>
            <KeyRound className="h-4 w-4" /> Change password
          </button>
          {openLogoutDialog && (
            <button className="btn btn-secondary" onClick={openLogoutDialog}>
              <LogOut className="h-4 w-4" /> Log out
            </button>
          )}
        </div>
        <p className="mt-4 text-xs text-slate-400">
          Access to the Main Admin site is checked by the database security rules on every request, so it stays protected even if
          someone opens these pages directly.
        </p>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Change your password?"
        message={`We'll email a secure link to ${user?.email} where you can set a new password.`}
        confirmLabel="Send link"
        tone="primary"
        busy={busy}
        onConfirm={sendReset}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  )
}
