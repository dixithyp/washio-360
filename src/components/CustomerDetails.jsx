// One customer. View mode shows the details as plain text (nothing editable);
// pressing "Edit" switches to input fields with Update / Cancel.
// Opened from the customer list: click = view, double-click = edit (?mode=edit), right-click / ⋮ = actions.
// Costs one Firestore read to open.
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Bike, Car, Hash, Pencil, Phone, Trash2, User } from 'lucide-react'
import Alert from './ui/Alert'
import ConfirmDialog from './ui/ConfirmDialog'
import PageHeader from './ui/PageHeader'
import { WhatsAppIcon } from './ui/WhatsAppButton'
import { whatsAppUrl } from '../utils/helpers'
import { Spinner } from './ui/Loader'
import { useAuth } from '../context/AuthContext'
import { getCustomer } from '../services/customerService'
import { deleteCustomerAndLog, updateCustomerAndLog } from '../services/customerActions'
import {
  formatDay, formatTime, formatVehicleNumber, friendlyError, normalizeVehicleNumber, ordinal,
} from '../utils/helpers'
import { getVehicleArea } from '../utils/filters'
import { VEHICLE_EXAMPLE, cleanNameInput, customerErrors, hasErrors } from '../utils/customerValidation'
import FieldError from './ui/FieldError'
import VehicleNumberInput from './ui/VehicleNumberInput'

const RED = 'border-red-400 focus:border-red-500 focus:ring-red-500/15'

// One read-only line in View mode: icon, label and value (plain text, not an input)
function ViewRow({ icon: Icon, label, children }) {
  return (
    <div className="flex items-start gap-3 px-4 py-3.5">
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0">
        <dt className="text-xs font-medium text-slate-400">{label}</dt>
        <dd className="mt-0.5 font-medium break-words text-navy-900">{children}</dd>
      </div>
    </div>
  )
}

const toForm = (c) => ({
  fullName: c.fullName || '',
  mobile: c.mobile || '',
  vehicleNumber: formatVehicleNumber(c.vehicleNumber || ''),
  vehicleType: c.vehicleType || 'Car',
})

// shopId: the customer's shop. listPath: the customer list to go back to.
// breadcrumbs: optional [{label, to}] shown above the title (the customer's name is added last).
export default function CustomerDetails({ shopId, listPath, breadcrumbs }) {
  const { customerId } = useParams()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const editing = params.get('mode') === 'edit'
  const isMainAdmin = useAuth()?.profile?.role === 'super_admin'

  const [customer, setCustomer] = useState(null)
  const [status, setStatus] = useState('loading') // loading | ready | notfound | error
  const [loadError, setLoadError] = useState('')
  const [form, setForm] = useState(null)
  const [formError, setFormError] = useState('')
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    let cancelled = false
    getCustomer(shopId, customerId)
      .then((c) => {
        if (cancelled) return
        if (!c) return setStatus('notfound')
        setCustomer(c)
        setForm(toForm(c))
        setStatus('ready')
      })
      .catch((err) => {
        if (cancelled) return
        setLoadError(friendlyError(err))
        setStatus('error')
      })
    return () => {
      cancelled = true
    }
  }, [shopId, customerId])

  function setMode(mode) {
    setFormError('')
    setSaved(false)
    setTouched({})
    setNameNotice('')
    if (mode === 'view' && customer) setForm(toForm(customer)) // discard unsaved changes
    setParams(mode === 'edit' ? { mode: 'edit' } : {}, { replace: true })
  }

  // Per-field messages, shown once a field has been left (or after pressing Update)
  const [touched, setTouched] = useState({})
  const [nameNotice, setNameNotice] = useState('')
  const errors = form ? customerErrors(form) : {}
  const fieldError = (field) => (touched[field] ? errors[field] : '')
  const touch = (field) => () => setTouched((t) => ({ ...t, [field]: true }))

  function setName(e) {
    const { value, removed } = cleanNameInput(e.target.value)
    setNameNotice(removed ? "Numbers and symbols aren't allowed in a name." : '')
    setForm((f) => ({ ...f, fullName: value }))
  }
  function setMobile(e) {
    const mobile = e.target.value.replace(/\D/g, '').slice(0, 10)
    setForm((f) => ({ ...f, mobile }))
    if (mobile.length === 10) setTouched((t) => ({ ...t, mobile: true }))
  }
  const setVehicleNumber = (vehicleNumber) => setForm((f) => ({ ...f, vehicleNumber }))

  async function handleUpdate(e) {
    e.preventDefault()
    if (hasErrors(errors)) {
      setTouched({ fullName: true, mobile: true, vehicleNumber: true })
      setFormError('Please correct the highlighted details.')
      const first = [['fullName', 'cd-name'], ['mobile', 'cd-mobile'], ['vehicleNumber', 'cd-vehicle']].find(([k]) => errors[k])
      if (first) document.getElementById(first[1])?.focus()
      return
    }
    setFormError('')
    setSaving(true)
    try {
      await updateCustomerAndLog(shopId, customer, form, isMainAdmin)
      const updated = {
        ...customer,
        fullName: form.fullName.trim().replace(/\s+/g, ' '),
        mobile: form.mobile.trim(),
        vehicleNumber: normalizeVehicleNumber(form.vehicleNumber),
        vehicleType: form.vehicleType,
      }
      setCustomer(updated)
      setForm(toForm(updated))
      setSaved(true)
      setParams({}, { replace: true }) // back to view mode
    } catch (err) {
      setFormError(friendlyError(err))
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    setDeleting(true)
    try {
      await deleteCustomerAndLog(shopId, customer, isMainAdmin)
      navigate(listPath, { replace: true })
    } catch (err) {
      setFormError(friendlyError(err))
      setConfirmDelete(false)
      setDeleting(false)
    }
  }

  const title = customer ? customer.fullName : 'Customer'
  const crumbs = breadcrumbs ? [...breadcrumbs, { label: title }] : undefined

  if (status === 'loading') return <div className="flex justify-center p-12"><Spinner className="h-7 w-7" /></div>
  if (status !== 'ready') {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <Alert>{status === 'notfound' ? 'This customer was not found. They may have been deleted.' : loadError}</Alert>
        <Link to={listPath} className="btn btn-secondary"><ArrowLeft className="h-4 w-4" /> Back to customers</Link>
      </div>
    )
  }

  const readOnly = !editing
  const area = getVehicleArea(normalizeVehicleNumber(form.vehicleNumber))

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title={editing ? `Edit ${title}` : title}
        breadcrumbs={crumbs}
        actions={
          !editing && (
            <>
              {whatsAppUrl(customer.mobile) && (
                <a
                  href={whatsAppUrl(customer.mobile)}
                  target="_blank"
                  rel="noreferrer"
                  className="btn bg-[#25D366] text-white hover:bg-[#1DA851]"
                >
                  <WhatsAppIcon /> WhatsApp
                </a>
              )}
              <button type="button" className="btn btn-primary" onClick={() => setMode('edit')}>
                <Pencil className="h-4 w-4" /> Edit
              </button>
              <button type="button" className="btn btn-danger" onClick={() => setConfirmDelete(true)}>
                <Trash2 className="h-4 w-4" /> Delete
              </button>
            </>
          )
        }
      />

      <Link to={listPath} className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-brand-600">
        <ArrowLeft className="h-4 w-4" /> All customers
      </Link>

      {saved && !editing && <div className="mb-4"><Alert type="success">Customer details updated.</Alert></div>}

      <form onSubmit={handleUpdate} className="card space-y-5 p-5 sm:p-8" noValidate>
        <Alert>{formError}</Alert>

        <div className="grid gap-3 rounded-xl bg-surface p-4 text-sm ring-1 ring-line sm:grid-cols-3">
          <div>
            <p className="text-xs text-slate-400">Registered</p>
            <p className="font-medium text-navy-900">{formatDay(customer.createdAt)} · {formatTime(customer.createdAt)}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Visit</p>
            <p className="font-medium text-navy-900">{customer.visitNumber ? `${ordinal(customer.visitNumber)} visit` : '—'}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Vehicle area</p>
            <p className="font-medium text-navy-900">{area.state}</p>
          </div>
        </div>

        {readOnly ? (
          /* View mode: plain text only — nothing can be changed until "Edit" is pressed */
          <dl className="divide-y divide-line rounded-xl ring-1 ring-line">
            <ViewRow icon={User} label="Full name">{customer.fullName}</ViewRow>
            <ViewRow icon={Phone} label="Mobile number"><span className="tabular-nums">{customer.mobile}</span></ViewRow>
            <ViewRow icon={Hash} label="Vehicle registration number">
              <span className="font-mono tracking-wider">{formatVehicleNumber(customer.vehicleNumber)}</span>
            </ViewRow>
            <ViewRow icon={customer.vehicleType === 'Bike' ? Bike : Car} label="Vehicle type">{customer.vehicleType}</ViewRow>
          </dl>
        ) : (
        <>
        <div>
          <label className="label" htmlFor="cd-name">Full name</label>
          <div className="relative">
            <User className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="cd-name"
              className={`input pl-10 ${fieldError('fullName') ? RED : ''}`}
              maxLength={60}
              placeholder="e.g. Ravi Kumar"
              value={form.fullName}
              onChange={setName}
              onBlur={touch('fullName')}
              aria-invalid={Boolean(fieldError('fullName')) || undefined}
              aria-describedby="cd-name-msg"
              autoFocus
            />
          </div>
          <FieldError id="cd-name-msg">{fieldError('fullName') || nameNotice}</FieldError>
        </div>

        <div>
          <label className="label" htmlFor="cd-mobile">Mobile number</label>
          <div className="relative">
            <Phone className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="cd-mobile"
              className={`input pl-10 ${fieldError('mobile') ? RED : ''}`}
              type="tel"
              inputMode="numeric"
              maxLength={10}
              placeholder="10-digit mobile, e.g. 9876543210"
              value={form.mobile}
              onChange={setMobile}
              onBlur={touch('mobile')}
              aria-invalid={Boolean(fieldError('mobile')) || undefined}
              aria-describedby="cd-mobile-msg"
            />
          </div>
          <FieldError id="cd-mobile-msg">{fieldError('mobile')}</FieldError>
        </div>

        <div>
          <label className="label" htmlFor="cd-vehicle">Vehicle registration number</label>
          <VehicleNumberInput
            id="cd-vehicle"
            value={form.vehicleNumber}
            onChange={setVehicleNumber}
            onBlur={touch('vehicleNumber')}
            invalid={Boolean(fieldError('vehicleNumber'))}
            describedBy="cd-vehicle-msg"
          />
          <FieldError id="cd-vehicle-msg">{fieldError('vehicleNumber')}</FieldError>
          {!fieldError('vehicleNumber') && (
            <p className="mt-1 text-xs text-slate-400">Example: {VEHICLE_EXAMPLE}. Hyphens are added automatically.</p>
          )}
        </div>

        <div>
          <span className="label">Vehicle type</span>
          <div className="grid grid-cols-2 gap-3">
            {[
              { value: 'Car', icon: Car },
              { value: 'Bike', icon: Bike },
            ].map(({ value, icon: Icon }) => {
              const selected = form.vehicleType === value
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, vehicleType: value }))}
                  aria-pressed={selected}
                  className={`flex items-center justify-center gap-2 rounded-xl border-2 p-3 text-sm font-semibold transition ${
                    selected ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-slate-200 text-slate-600 hover:border-slate-300'
                  }`}
                >
                  <Icon className="h-5 w-5" /> {value}
                </button>
              )
            })}
          </div>
        </div>
        </>
        )}

        {editing && (
          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <button type="button" className="btn btn-secondary" onClick={() => setMode('view')} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary px-6" disabled={saving}>
              {saving && <Spinner className="h-4 w-4 text-white" />}
              {saving ? 'Updating…' : 'Update'}
            </button>
          </div>
        )}
      </form>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete customer?"
        message={`${customer.fullName} (${formatVehicleNumber(customer.vehicleNumber)}) will be permanently deleted. This cannot be undone.`}
        confirmLabel="Delete customer"
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  )
}
