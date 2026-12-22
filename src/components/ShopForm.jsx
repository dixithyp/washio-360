// Form for adding (mode="create") or editing (mode="edit") a shop.
import { useRef, useState } from 'react'
import { Eye, EyeOff, KeyRound, Store } from 'lucide-react'
import Alert from './ui/Alert'
import DropIcon from './ui/DropIcon'
import { Spinner } from './ui/Loader'
import { friendlyError } from '../utils/helpers'
import { cleanNameInput, nameError } from '../utils/customerValidation'
import FieldError from './ui/FieldError'

const empty = { name: '', ownerName: '', phone: '', address: '', adminEmail: '', adminPassword: '', confirmPassword: '', active: true }

export default function ShopForm({ mode = 'create', initialValues, onSubmit, submitLabel }) {
  const [values, setValues] = useState({ ...empty, ...initialValues })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const isCreate = mode === 'create'
  const passwordsMismatch = isCreate && values.confirmPassword.length > 0 && values.confirmPassword !== values.adminPassword

  const set = (field) => (e) =>
    setValues((v) => ({ ...v, [field]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))

  // Owner name: numbers and symbols are removed as they're typed
  const [ownerNotice, setOwnerNotice] = useState('')
  function setOwnerName(e) {
    const { value, removed } = cleanNameInput(e.target.value)
    setOwnerNotice(removed ? "Numbers and symbols aren't allowed in a name." : '')
    setValues((v) => ({ ...v, ownerName: value }))
  }

  const submittingRef = useRef(false) // blocks a double click before the button disables

  async function handleSubmit(e) {
    e.preventDefault()
    if (submittingRef.current) return
    setError('')
    if (!values.name.trim()) return setError('Please enter the shop name.')
    const ownerProblem = nameError(values.ownerName)
    if (ownerProblem) return setError(`Owner name: ${ownerProblem}`)
    if (!/^[0-9]{10}$/.test(values.phone.trim())) return setError('Phone number must be 10 digits.')
    if (values.address.trim().length < 5) return setError('Please enter the full shop address (at least 5 characters).')
    if (isCreate && values.adminPassword.length < 6) return setError('Password must be at least 6 characters.')
    if (isCreate && values.adminPassword !== values.confirmPassword) return setError('The two passwords do not match.')

    submittingRef.current = true
    setSubmitting(true)
    try {
      // confirmPassword is only for checking here; it is never saved
      // eslint-disable-next-line no-unused-vars
      const { confirmPassword, ...toSave } = values
      await onSubmit(toSave)
    } catch (err) {
      setError(friendlyError(err))
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Alert>{error}</Alert>

      <section className="card p-4 sm:p-8">
        <div className="flex items-center gap-3">
          <DropIcon icon={Store} size="sm" />
          <div>
            <h2 className="text-base font-bold">Shop details</h2>
            <p className="text-sm text-slate-500">Shown to customers on the QR registration page.</p>
          </div>
        </div>
        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="label" htmlFor="name">Shop name *</label>
            <input id="name" className="input" required maxLength={60} value={values.name} onChange={set('name')} placeholder="Sparkle Car Wash" />
          </div>
          <div>
            <label className="label" htmlFor="ownerName">Owner name *</label>
            <input id="ownerName" className="input" required maxLength={60} value={values.ownerName} onChange={setOwnerName} placeholder="Ravi Kumar" aria-describedby="ownerName-msg" />
            <FieldError id="ownerName-msg">{ownerNotice}</FieldError>
          </div>
          <div>
            <label className="label" htmlFor="phone">Phone number *</label>
            <input id="phone" className="input" required inputMode="numeric" maxLength={10} value={values.phone} onChange={(e) => setValues((v) => ({ ...v, phone: e.target.value.replace(/\D/g, '') }))} placeholder="9876543210" />
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="address">Address *</label>
            <textarea id="address" className="input" rows={3} required maxLength={200} value={values.address} onChange={set('address')} placeholder="Street, area, city" />
          </div>
          {!isCreate && (
            <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl bg-surface p-4 ring-1 ring-line sm:col-span-2">
              <span className="text-sm text-slate-600">
                <span className="block font-semibold text-navy-900">Shop is active</span>
                When off, the QR code stops accepting new registrations.
              </span>
              {/* Toggle switch (a styled checkbox) */}
              <span className="relative inline-flex shrink-0 items-center">
                <input type="checkbox" className="peer sr-only" checked={values.active} onChange={set('active')} />
                <span className="h-6 w-11 rounded-full bg-slate-300 transition peer-checked:bg-brand-500 peer-focus-visible:ring-4 peer-focus-visible:ring-brand-500/25" />
                <span className="absolute left-0.5 h-5 w-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
              </span>
            </label>
          )}
        </div>
      </section>

      <section className="card p-4 sm:p-8">
        <div className="flex items-center gap-3">
          <DropIcon icon={KeyRound} size="sm" />
          <div>
            <h2 className="text-base font-bold">Shop admin login</h2>
            <p className="text-sm text-slate-500">
              {isCreate
                ? 'The shop owner uses this email and password to sign in.'
                : 'The login email cannot be changed here.'}
            </p>
          </div>
        </div>
        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="adminEmail">Login email *</label>
            <input
              id="adminEmail"
              type="email"
              className="input disabled:bg-surface disabled:text-slate-500"
              required
              disabled={!isCreate}
              value={values.adminEmail}
              onChange={set('adminEmail')}
              placeholder="shop@example.com"
              aria-describedby={isCreate ? 'adminEmailHint' : undefined}
            />
            {isCreate && (
              <p id="adminEmailHint" className="mt-1 text-xs text-amber-700">
                Check the spelling carefully. The owner signs in with this email, and it can't be changed later.
              </p>
            )}
          </div>
          {isCreate && (
            <>
              <div>
                <label className="label" htmlFor="adminPassword">Password *</label>
                <div className="relative">
                  <input
                    id="adminPassword"
                    type={showPassword ? 'text' : 'password'}
                    className="input pr-11"
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={values.adminPassword}
                    onChange={set('adminPassword')}
                    placeholder="At least 6 characters"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="icon-btn absolute top-1/2 right-1 h-8 w-8 -translate-y-1/2"
                    aria-label={showPassword ? 'Hide passwords' : 'Show passwords'}
                    title={showPassword ? 'Hide passwords' : 'Show passwords'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <div className="sm:col-start-2">
                <label className="label" htmlFor="confirmPassword">Confirm password *</label>
                <input
                  id="confirmPassword"
                  type={showPassword ? 'text' : 'password'}
                  className={`input ${passwordsMismatch ? 'border-red-400 focus:border-red-500 focus:ring-red-500/15' : ''}`}
                  required
                  autoComplete="new-password"
                  value={values.confirmPassword}
                  onChange={set('confirmPassword')}
                  placeholder="Type the password again"
                  aria-invalid={passwordsMismatch}
                  aria-describedby="confirmPasswordHint"
                />
                <p id="confirmPasswordHint" className={`mt-1 text-xs ${passwordsMismatch ? 'text-red-600' : 'text-slate-400'}`}>
                  {passwordsMismatch ? 'Passwords do not match.' : 'Give this password to the shop owner. They should change it after signing in.'}
                </p>
              </div>
            </>
          )}
        </div>
      </section>

      <div className="flex justify-end">
        <button type="submit" className="btn btn-primary px-6 py-3" disabled={submitting}>
          {submitting && <Spinner className="h-4 w-4 text-white" />}
          {submitLabel}
        </button>
      </div>
    </form>
  )
}
