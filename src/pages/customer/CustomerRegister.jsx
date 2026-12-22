// The customer registration form. Used in two places:
//   1. Public page opened by scanning a shop's QR code: /register/:shopId (no login needed)
//   2. Shop owner's "Add customer" page inside the dashboard (embedded): same form, same checks,
//      saved the same way, worded for the shop owner.
// Saves to Firestore: shops/{shopId}/customers
import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Bike, Car, CheckCircle2, Phone, Store, User, Users, XCircle } from 'lucide-react'
import Logo from '../../components/ui/Logo'
import YentroxLink from '../../components/ui/YentroxLink'
import Alert from '../../components/ui/Alert'
import PageHeader from '../../components/ui/PageHeader'
import OfflineBanner from '../../components/ui/OfflineBanner'
import { FullPageLoader, Spinner } from '../../components/ui/Loader'
import { getPhoneHistory, getPublicShop, registerCustomer } from '../../services/publicService'
import { usePageTitle } from '../../hooks/usePageTitle'
import FieldError from '../../components/ui/FieldError'
import VehicleNumberInput from '../../components/ui/VehicleNumberInput'
import { formatVehicleNumber, friendlyError } from '../../utils/helpers'
import { VEHICLE_EXAMPLE, cleanNameInput, customerErrors, hasErrors } from '../../utils/customerValidation'

const emptyForm = { fullName: '', mobile: '', vehicleNumber: 'KA-19', vehicleType: 'Car' }


// Anti-spam: real people take a few seconds to fill the form
function filledTooFast(openedAt) {
  return Date.now() - openedAt < 2500
}

function Shell({ children, embedded }) {
  if (embedded) {
    return (
      <div className="mx-auto max-w-md">
        <PageHeader title="Add customer" breadcrumbs={[{ label: 'Customers', to: '/shop/customers' }, { label: 'Add customer' }]} />
        <Link to="/shop/customers" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-brand-600">
          <ArrowLeft className="h-4 w-4" /> All customers
        </Link>
        <OfflineBanner className="mb-4" />
        {children}
      </div>
    )
  }
  return (
    <div className="min-h-screen bg-gradient-to-b from-navy-900 via-navy-900 to-navy-800 px-4 py-8">
      <div className="mx-auto max-w-md">
        <div className="mb-6 flex justify-center">
          <Logo dark showTagline />
        </div>
        <OfflineBanner className="mb-4" />
        {children}
        <p className="mt-6 text-center text-xs text-blue-200/60"><YentroxLink className="hover:text-white" /></p>
      </div>
    </div>
  )
}

function MessageCard({ icon: Icon, iconClass, title, text, children }) {
  return (
    <div className="card p-8 text-center">
      <Icon className={`mx-auto h-14 w-14 ${iconClass}`} />
      <h1 className="mt-4 text-xl font-bold text-navy-900">{title}</h1>
      <p className="mt-2 text-sm text-slate-600">{text}</p>
      {children}
    </div>
  )
}

// shopId + embedded: used by the shop owner's "Add customer" page. Without them it's the public QR page.
export default function CustomerRegister({ shopId: shopIdProp, embedded = false }) {
  const params = useParams()
  const shopId = shopIdProp || params.shopId
  const [shop, setShop] = useState(null)
  const [status, setStatus] = useState('loading') // loading | ready | notfound | closed | done | error
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [visitNumber, setVisitNumber] = useState(0)
  // Per-field messages: shown once a field has been left (or after pressing Submit)
  const [touched, setTouched] = useState({})
  const [nameNotice, setNameNotice] = useState('') // "numbers aren't allowed" while typing
  const errors = customerErrors(form)
  const fieldError = (field) => (touched[field] ? errors[field] : '')
  const touch = (field) => () => setTouched((t) => ({ ...t, [field]: true }))
  // Anti-spam: a hidden field people never see (bots fill it in) and a minimum fill time
  const [website, setWebsite] = useState('')
  const openedAt = useRef(0)
  const submittingRef = useRef(false) // blocks a double tap before the button disables
  useEffect(() => {
    openedAt.current = Date.now()
  }, [])
  usePageTitle(embedded ? 'Add customer' : shop ? `Register at ${shop.name}` : 'Register')

  useEffect(() => {
    getPublicShop(shopId)
      .then((s) => {
        setShop(s)
        setStatus(!s ? 'notfound' : s.active ? 'ready' : 'closed')
      })
      .catch(() => setStatus('error'))
  }, [shopId])


  // ----- Returning customer: look up the mobile number's earlier vehicles -----
  // history: { mobile, visits, vehicles: [{ n, t }] } for the number currently typed (or null)
  const [history, setHistory] = useState(null)
  const [lookingUp, setLookingUp] = useState(false)
  const autofilled = useRef('') // the vehicle number we filled in, so we never overwrite what they typed
  const mobileComplete = /^[0-9]{10}$/.test(form.mobile)

  useEffect(() => {
    if (status !== 'ready' || !mobileComplete) return
    let cancelled = false
    const mobile = form.mobile
    const t = setTimeout(() => {
      setLookingUp(true)
      getPhoneHistory(shopId, mobile)
        .then((h) => {
          if (cancelled) return
          setHistory(h && h.vehicles.length ? { mobile, ...h } : null)
          const latest = h?.vehicles?.[0]
          if (!latest) return
          setForm((f) => {
            // Fill in only if they haven't typed their own number yet
            const untouched = !f.vehicleNumber || f.vehicleNumber === emptyForm.vehicleNumber || f.vehicleNumber === autofilled.current
            if (!untouched) return f
            const vehicleNumber = formatVehicleNumber(latest.n)
            autofilled.current = vehicleNumber
            return { ...f, vehicleNumber, vehicleType: latest.t === 'Bike' ? 'Bike' : 'Car' }
          })
        })
        .catch(() => !cancelled && setHistory(null)) // lookup is only a convenience
        .finally(() => !cancelled && setLookingUp(false))
    }, 300)
    return () => {
      cancelled = true
      clearTimeout(t)
    }
  }, [shopId, status, form.mobile, mobileComplete])

  const shownHistory = history && history.mobile === form.mobile ? history : null

  function chooseVehicle(n) {
    const v = shownHistory?.vehicles.find((x) => x.n === n)
    if (!v) return
    const vehicleNumber = formatVehicleNumber(v.n)
    autofilled.current = vehicleNumber
    setForm((f) => ({ ...f, vehicleNumber, vehicleType: v.t === 'Bike' ? 'Bike' : 'Car' }))
  }

  function setVehicleNumber(value) {
    setForm((f) => ({ ...f, vehicleNumber: value }))
  }

  function setName(e) {
    const { value, removed } = cleanNameInput(e.target.value)
    setNameNotice(removed ? "Numbers and symbols aren't allowed in a name." : '')
    setForm((f) => ({ ...f, fullName: value }))
  }

  function setMobile(e) {
    const raw = e.target.value
    const mobile = raw.replace(/\D/g, '').slice(0, 10)
    setForm((f) => ({ ...f, mobile }))
    // Check straight away once all 10 digits are in (e.g. a number starting with 5)
    if (mobile.length === 10) setTouched((t) => ({ ...t, mobile: true }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (submittingRef.current) return
    if (hasErrors(errors)) {
      setTouched({ fullName: true, mobile: true, vehicleNumber: true, vehicleType: true })
      setError('Please correct the highlighted details.')
      // Move to the first field that needs fixing
      const first = ['fullName', 'mobile', 'vehicleNumber'].find((k) => errors[k])
      if (first) document.getElementById(first)?.focus()
      return
    }
    // A bot filled the hidden field: pretend it worked, save nothing
    if (website) return setStatus('done')
    // Real people take a few seconds to fill three fields (not checked for the signed-in shop owner)
    if (!embedded && filledTooFast(openedAt.current)) {
      return setError('Please check your details, then tap Submit again.')
    }
    setError('')
    submittingRef.current = true
    setSubmitting(true)
    try {
      const result = await registerCustomer(shopId, form)
      setVisitNumber(result?.visitNumber || 0)
      setStatus('done')
    } catch (err) {
      setError(friendlyError(err))
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  if (status === 'loading') return embedded ? <div className="flex justify-center p-12"><Spinner className="h-7 w-7" /></div> : <FullPageLoader />

  if (status === 'notfound' || status === 'error') {
    return (
      <Shell embedded={embedded}>
        <MessageCard
          icon={XCircle}
          iconClass="text-red-500"
          title={status === 'notfound' ? 'Shop not found' : 'Something went wrong'}
          text={
            embedded
              ? status === 'notfound' ? 'Your shop could not be found. Please contact the Washio 360 admin.' : 'Please check your internet connection and try again.'
              : status === 'notfound' ? 'This QR code is not valid. Please ask the shop staff for help.' : 'Please check your internet connection and scan the QR code again.'
          }
        />
      </Shell>
    )
  }

  if (status === 'closed') {
    return (
      <Shell embedded={embedded}>
        <MessageCard
          icon={Store}
          iconClass="text-slate-400"
          title={shop.name}
          text={
            embedded
              ? 'Your shop is inactive, so new customers cannot be added. Please contact the Washio 360 admin.'
              : 'This shop is not accepting registrations right now. Please ask the shop staff for help.'
          }
        />
      </Shell>
    )
  }

  if (status === 'done') {
    return (
      <Shell embedded={embedded}>
        <MessageCard
          icon={CheckCircle2}
          iconClass="text-emerald-500"
          title={embedded ? 'Customer added' : 'Registration successful!'}
          text={
            embedded
              ? `${form.fullName.trim()} (${formatVehicleNumber(form.vehicleNumber)}) was added to your customers.`
              : `Thank you, ${form.fullName.trim()}. Your vehicle ${formatVehicleNumber(form.vehicleNumber)} is registered at ${shop.name}.`
          }
        >
          {visitNumber > 1 && (
            <p className="mt-3 inline-flex rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-700">
              Visit #{visitNumber}{embedded ? '' : ' — welcome back!'}
            </p>
          )}
          {embedded ? (
            <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
              <button
                className="btn btn-primary"
                onClick={() => {
                  setForm(emptyForm)
                  setTouched({})
                  setError('')
                  setHistory(null)
                  autofilled.current = ''
                  setStatus('ready')
                }}
              >
                Add another customer
              </button>
              <Link to="/shop/customers" className="btn btn-secondary">
                <Users className="h-4 w-4" /> View customers
              </Link>
            </div>
          ) : (
          <button
            className="btn btn-secondary mt-6"
            onClick={() => {
              // Same person, next vehicle: keep name and mobile, reset the vehicle
              setForm((f) => ({ ...emptyForm, fullName: f.fullName, mobile: f.mobile }))
              setTouched({})
              setError('')
              openedAt.current = Date.now()
              setStatus('ready')
            }}
          >
            Register another vehicle
          </button>
          )}
        </MessageCard>
      </Shell>
    )
  }

  return (
    <Shell embedded={embedded}>
      <div className="card overflow-hidden">
        <div className="border-b border-slate-100 bg-brand-50 px-6 py-5 text-center">
          <p className="text-xs font-semibold tracking-wider text-brand-600 uppercase">{embedded ? 'New customer at' : 'Welcome to'}</p>
          {embedded ? (
            <p className="mt-1 text-2xl font-extrabold text-navy-900">{shop.name}</p>
          ) : (
            <h1 className="mt-1 text-2xl font-extrabold text-navy-900">{shop.name}</h1>
          )}
          <p className="mt-1 text-sm text-slate-500">{embedded ? "Fill in the customer's details." : 'Fill in your details to register.'}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6" noValidate>
          <Alert>{error}</Alert>

          {/* Hidden from people and screen readers; only bots fill it in */}
          <div className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden="true">
            <label htmlFor="website">Website</label>
            <input id="website" name="website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
          </div>

          <div>
            <label className="label" htmlFor="fullName">Full name</label>
            <div className="relative">
              <User className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="fullName"
                className={`input pl-10 ${fieldError('fullName') ? 'border-red-400 focus:border-red-500 focus:ring-red-500/15' : ''}`}
                autoComplete="name"
                maxLength={60}
                placeholder={embedded ? 'e.g. Ravi Kumar' : 'Your full name, e.g. Ravi Kumar'}
                value={form.fullName}
                onChange={setName}
                onBlur={touch('fullName')}
                aria-invalid={Boolean(fieldError('fullName')) || undefined}
                aria-describedby="fullName-msg"
              />
            </div>
            <FieldError id="fullName-msg">{fieldError('fullName') || nameNotice}</FieldError>
          </div>

          <div>
            <label className="label" htmlFor="mobile">Mobile number</label>
            <div className="relative">
              <Phone className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="mobile"
                className={`input pl-10 ${fieldError('mobile') ? 'border-red-400 focus:border-red-500 focus:ring-red-500/15' : ''}`}
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                maxLength={10}
                placeholder="10-digit mobile, e.g. 9876543210"
                value={form.mobile}
                onChange={setMobile}
                onBlur={touch('mobile')}
                aria-invalid={Boolean(fieldError('mobile')) || undefined}
                aria-describedby="mobile-msg"
              />
              {lookingUp && mobileComplete && <Spinner className="absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2" />}
            </div>
            <FieldError id="mobile-msg">{fieldError('mobile')}</FieldError>
            {shownHistory && (
              <p className="mt-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800" role="status">
                {embedded
                  ? 'Returning customer: we filled in their last vehicle. You can change it below.'
                  : 'Welcome back! We filled in your last vehicle — you can change it below.'}
              </p>
            )}
          </div>

          <div>
            <label className="label" htmlFor="vehicleNumber">Vehicle registration number</label>
            <VehicleNumberInput
              id="vehicleNumber"
              value={form.vehicleNumber}
              onChange={setVehicleNumber}
              onBlur={touch('vehicleNumber')}
              invalid={Boolean(fieldError('vehicleNumber'))}
              describedBy="vehicleNumber-msg vehicleNumber-hint"
            />
            <FieldError id="vehicleNumber-msg">{fieldError('vehicleNumber')}</FieldError>
            {!fieldError('vehicleNumber') && (
              <p id="vehicleNumber-hint" className="mt-1 text-xs text-slate-400">
                Example: {VEHICLE_EXAMPLE}. Hyphens are added automatically.
              </p>
            )}
            {shownHistory && shownHistory.vehicles.length > 1 && (
              <div className="mt-3">
                <label className="label" htmlFor="savedVehicles">{embedded ? 'Their other vehicles' : 'Your other vehicles'}</label>
                <select
                  id="savedVehicles"
                  className="input"
                  value={shownHistory.vehicles.some((v) => formatVehicleNumber(v.n) === form.vehicleNumber) ? form.vehicleNumber.replace(/[^A-Z0-9]/g, '') : ''}
                  onChange={(e) => chooseVehicle(e.target.value)}
                >
                  <option value="">Choose a saved vehicle…</option>
                  {shownHistory.vehicles.map((v) => (
                    <option key={v.n} value={v.n}>
                      {formatVehicleNumber(v.n)} · {v.t === 'Bike' ? 'Bike' : 'Car'}
                    </option>
                  ))}
                </select>
              </div>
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
                    className={`flex flex-col items-center gap-2 rounded-xl border-2 p-4 text-sm font-semibold transition ${
                      selected ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-slate-200 text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    <Icon className="h-7 w-7" />
                    {value}
                  </button>
                )
              })}
            </div>
          </div>

          <button type="submit" className="btn btn-primary w-full py-3 text-base" disabled={submitting}>
            {submitting && <Spinner className="h-4 w-4 text-white" />}
            {submitting ? (embedded ? 'Adding…' : 'Submitting…') : embedded ? 'Add customer' : 'Submit'}
          </button>
        </form>
      </div>
    </Shell>
  )
}
