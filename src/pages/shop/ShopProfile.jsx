// Shop owner's profile: shop details, edit owner name + address, change password.
import { useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { ArrowLeft, KeyRound, LogOut, Mail, MapPin, Pencil, Phone, ShieldCheck, Store, User } from 'lucide-react'
import Alert from '../../components/ui/Alert'
import Avatar from '../../components/ui/Avatar'
import DropIcon from '../../components/ui/DropIcon'
import PageHeader from '../../components/ui/PageHeader'
import StatusBadge from '../../components/ui/StatusBadge'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import { Spinner } from '../../components/ui/Loader'
import { useAuth } from '../../context/AuthContext'
import { useShop } from '../../hooks/useShops'
import { updateOwnShopDetails } from '../../services/shopService'
import { friendlyError } from '../../utils/helpers'
import { cleanNameInput, nameError } from '../../utils/customerValidation'
import FieldError from '../../components/ui/FieldError'

function Detail({ icon: Icon, label, children }) {
  return (
    <div className="flex min-w-0 items-start gap-3 py-4">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-slate-400">{label}</p>
        <div className="mt-1 break-words text-sm font-medium text-navy-900">{children || '—'}</div>
      </div>
    </div>
  )
}

// Edit form for the two fields a shop owner may change
function EditDetailsForm({ shop, onDone }) {
  const [ownerName, setOwnerName] = useState(shop.ownerName || '')
  const [address, setAddress] = useState(shop.address || '')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [nameNotice, setNameNotice] = useState('')
  function changeOwnerName(e) {
    const { value, removed } = cleanNameInput(e.target.value)
    setNameNotice(removed ? "Numbers and symbols aren't allowed in a name." : '')
    setOwnerName(value)
  }

  async function save(e) {
    e.preventDefault()
    const nameProblem = nameError(ownerName)
    if (nameProblem) return setError(nameProblem)
    if (address.trim().length < 5 || address.trim().length > 200) return setError('Address must be 5 to 200 characters.')
    setError('')
    setSaving(true)
    try {
      await updateOwnShopDetails(shop.id, { ownerName, address })
      onDone('Your details were saved.')
    } catch (err) {
      setError(friendlyError(err))
      setSaving(false)
    }
  }

  return (
    <form onSubmit={save} className="space-y-5 p-5 sm:p-6">
      <Alert>{error}</Alert>
      <div>
        <label className="label" htmlFor="ownerName">Owner name</label>
        <input id="ownerName" className="input" maxLength={60} value={ownerName} onChange={changeOwnerName} disabled={saving} aria-describedby="ownerName-msg" />
        <FieldError id="ownerName-msg">{nameNotice}</FieldError>
      </div>
      <div>
        <label className="label" htmlFor="address">Shop address</label>
        <textarea id="address" className="input" rows={3} maxLength={200} value={address} onChange={(e) => setAddress(e.target.value)} disabled={saving} />
      </div>
      <p className="text-xs text-slate-400">
        The shop name, phone number and login email can only be changed by the Washio 360 admin.
      </p>
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button type="button" className="btn btn-secondary" onClick={() => onDone('')} disabled={saving}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving && <Spinner className="h-4 w-4 text-white" />}
          Save changes
        </button>
      </div>
    </form>
  )
}

export default function ShopProfile() {
  const { user, profile, resetPassword } = useAuth()
  const { openLogoutDialog } = useOutletContext()
  const { shop, loading, error } = useShop(profile?.shopId)
  const [editing, setEditing] = useState(false)
  const [message, setMessage] = useState({ type: 'success', text: '' })
  const [confirmReset, setConfirmReset] = useState(false)
  const [sending, setSending] = useState(false)

  function finishEditing(text) {
    setEditing(false)
    setMessage({ type: 'success', text })
  }

  async function sendPasswordLink() {
    setSending(true)
    try {
      await resetPassword(user.email)
      setMessage({
        type: 'success',
        text: `We emailed a secure link to ${user.email}. Open it to set your new password, then sign in again.`,
      })
    } catch (err) {
      setMessage({ type: 'error', text: friendlyError(err) })
    }
    setSending(false)
    setConfirmReset(false)
  }

  return (
    <div className="mx-auto max-w-3xl">
      <Link to="/shop" className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-brand-600">
        <ArrowLeft className="h-4 w-4" /> Back to dashboard
      </Link>

      <PageHeader
        title="Shop details"
        subtitle="Your shop's information and account security."
        actions={
          <button type="button" className="btn btn-danger" onClick={openLogoutDialog}>
            <LogOut className="h-4 w-4" />
            Log out
          </button>
        }
      />

      {message.text && <div className="mb-6"><Alert type={message.type}>{message.text}</Alert></div>}

      {loading ? (
        <div className="flex justify-center p-12"><Spinner className="h-7 w-7" /></div>
      ) : error || !shop ? (
        <Alert>{error || 'Shop details could not be found.'}</Alert>
      ) : (
        <>
          <section className="card overflow-hidden">
            <div className="flex flex-col gap-4 border-b border-line bg-brand-50/60 p-5 sm:flex-row sm:items-center sm:p-6">
              <Avatar name={shop.name} size="lg" />
              <div className="min-w-0 flex-1">
                <h2 className="break-words text-xl font-bold text-navy-900">{shop.name}</h2>
                <div className="mt-1"><StatusBadge active={shop.active} /></div>
              </div>
              {!editing && (
                <button
                  type="button"
                  className="btn btn-secondary self-start sm:self-center"
                  onClick={() => {
                    setMessage({ type: 'success', text: '' })
                    setEditing(true)
                  }}
                >
                  <Pencil className="h-4 w-4" /> Edit details
                </button>
              )}
            </div>

            {editing ? (
              <EditDetailsForm shop={shop} onDone={finishEditing} />
            ) : (
              <div className="grid gap-x-8 divide-y divide-line px-5 sm:grid-cols-2 sm:divide-y-0 sm:px-6">
                <Detail icon={User} label="Owner name">{shop.ownerName}</Detail>
                <Detail icon={Phone} label="Phone number">{shop.phone}</Detail>
                <Detail icon={Mail} label="Login email">{shop.adminEmail}</Detail>
                <Detail icon={Store} label="Shop ID">
                  <span className="break-all font-mono text-xs">{shop.id}</span>
                </Detail>
                <div className="sm:col-span-2 sm:border-t sm:border-line">
                  <Detail icon={MapPin} label="Address">{shop.address}</Detail>
                </div>
              </div>
            )}
          </section>

          {/* Account security */}
          <section className="card mt-6 p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <DropIcon icon={KeyRound} size="sm" />
              <div className="min-w-0">
                <h2 className="text-base font-bold">Account security</h2>
                <p className="flex items-center gap-1.5 text-sm text-slate-500">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                  <span className="truncate">Login email: {user?.email}</span>
                </p>
              </div>
            </div>
            <p className="mt-4 text-sm text-slate-600">
              To change your password, we'll email a secure link to your login email. Only someone with access to that
              inbox can set a new password.
            </p>
            <button className="btn btn-primary mt-4" onClick={() => setConfirmReset(true)}>
              <KeyRound className="h-4 w-4" /> Change password
            </button>
          </section>
        </>
      )}

      <ConfirmDialog
        open={confirmReset}
        title="Change your password?"
        message={`We'll send a password change link to ${user?.email}.`}
        confirmLabel="Send link"
        tone="primary"
        busy={sending}
        onConfirm={sendPasswordLink}
        onCancel={() => setConfirmReset(false)}
      />
    </div>
  )
}
