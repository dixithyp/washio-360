// Public page opened by scanning a shop's QR code: /register/:shopId
// No login needed. Saves to Firestore: shops/{shopId}/customers
import { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Bike, Car, CheckCircle2, Phone, Store, User, XCircle } from 'lucide-react'
import Logo from '../../components/ui/Logo'
import Alert from '../../components/ui/Alert'
import OfflineBanner from '../../components/ui/OfflineBanner'
import { FullPageLoader, Spinner } from '../../components/ui/Loader'
import { getPublicShop, registerCustomer } from '../../services/publicService'
import { usePageTitle } from '../../hooks/usePageTitle'
import { formatVehicleNumber, formatVehicleNumberInput, friendlyError, isValidVehicleNumber } from '../../utils/helpers'

const emptyForm = { fullName: '', mobile: '', vehicleNumber: 'KA-19', vehicleType: 'Car' }

function validate(form) {
  const name = form.fullName.trim()
  if (name.length < 2) return 'Please enter your full name.'
  if (name.length > 60) return 'Name is too long.'
  if (!/^[0-9]{10}$/.test(form.mobile.trim())) return 'Mobile number must be exactly 10 digits.'
  if (!isValidVehicleNumber(form.vehicleNumber))
    return 'Please enter the complete vehicle registration number (e.g. KA-19-AB-1234).'
  if (!['Car', 'Bike'].includes(form.vehicleType)) return 'Please choose Car or Bike.'
  return ''
}

function Shell({ children }) {
  return (
    <div className="min-h-screen bg-gradient-to-b from-navy-900 via-navy-900 to-navy-800 px-4 py-8">
      <div className="mx-auto max-w-md">
        <div className="mb-6 flex justify-center">
          <Logo dark showTagline />
        </div>
        <OfflineBanner className="mb-4" />
        {children}
        <p className="mt-6 text-center text-xs text-blue-200/60">Powered by Yentrox Technologies</p>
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

export default function CustomerRegister() {
  const { shopId } = useParams()
  const [shop, setShop] = useState(null)
  const [status, setStatus] = useState('loading') // loading | ready | notfound | closed | done | error
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  // Anti-spam: a hidden field people never see (bots fill it in) and a minimum fill time
  const [website, setWebsite] = useState('')
  const openedAt = useRef(0)
  const submittingRef = useRef(false) // blocks a double tap before the button disables
  useEffect(() => {
    openedAt.current = Date.now()
  }, [])
  usePageTitle(shop ? `Register at ${shop.name}` : 'Register')

  useEffect(() => {
    getPublicShop(shopId)
      .then((s) => {
        setShop(s)
        setStatus(!s ? 'notfound' : s.active ? 'ready' : 'closed')
      })
      .catch(() => setStatus('error'))
  }, [shopId])

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))

  function setVehicleNumber(e) {
    const input = e.currentTarget
    const { value, cursor } = formatVehicleNumberInput(input.value, input.selectionStart ?? input.value.length)
    setForm((f) => ({ ...f, vehicleNumber: value }))
    requestAnimationFrame(() => {
      if (document.activeElement === input) input.setSelectionRange(cursor, cursor)
    })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (submittingRef.current) return
    const problem = validate(form)
    if (problem) return setError(problem)
    // A bot filled the hidden field: pretend it worked, save nothing
    if (website) return setStatus('done')
    // Real people take a few seconds to fill three fields
    if (Date.now() - openedAt.current < 2500) {
      return setError('Please check your details, then tap Submit again.')
    }
    setError('')
    submittingRef.current = true
    setSubmitting(true)
    try {
      await registerCustomer(shopId, form)
      setStatus('done')
    } catch (err) {
      setError(friendlyError(err))
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  if (status === 'loading') return <FullPageLoader />

  if (status === 'notfound' || status === 'error') {
    return (
      <Shell>
        <MessageCard
          icon={XCircle}
          iconClass="text-red-500"
          title={status === 'notfound' ? 'Shop not found' : 'Something went wrong'}
          text={status === 'notfound' ? 'This QR code is not valid. Please ask the shop staff for help.' : 'Please check your internet connection and scan the QR code again.'}
        />
      </Shell>
    )
  }

  if (status === 'closed') {
    return (
      <Shell>
        <MessageCard icon={Store} iconClass="text-slate-400" title={shop.name} text="This shop is not accepting registrations right now. Please ask the shop staff for help." />
      </Shell>
    )
  }

  if (status === 'done') {
    return (
      <Shell>
        <MessageCard
          icon={CheckCircle2}
          iconClass="text-emerald-500"
          title="Registration successful!"
          text={`Thank you, ${form.fullName.trim()}. Your vehicle ${formatVehicleNumber(form.vehicleNumber)} is registered at ${shop.name}.`}
        >
          <button
            className="btn btn-secondary mt-6"
            onClick={() => {
              // Same person, next vehicle: keep name and mobile, reset the vehicle
              setForm((f) => ({ ...emptyForm, fullName: f.fullName, mobile: f.mobile }))
              openedAt.current = Date.now()
              setStatus('ready')
            }}
          >
            Register another vehicle
          </button>
        </MessageCard>
      </Shell>
    )
  }

  return (
    <Shell>
      <div className="card overflow-hidden">
        <div className="border-b border-slate-100 bg-brand-50 px-6 py-5 text-center">
          <p className="text-xs font-semibold tracking-wider text-brand-600 uppercase">Welcome to</p>
          <h1 className="mt-1 text-2xl font-extrabold text-navy-900">{shop.name}</h1>
          <p className="mt-1 text-sm text-slate-500">Fill in your details to register.</p>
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
              <input id="fullName" className="input pl-10" autoComplete="name" maxLength={60} placeholder="Your full name" value={form.fullName} onChange={set('fullName')} />
            </div>
          </div>

          <div>
            <label className="label" htmlFor="mobile">Mobile number</label>
            <div className="relative">
              <Phone className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="mobile"
                className="input pl-10"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                maxLength={10}
                placeholder="10-digit mobile number"
                value={form.mobile}
                onChange={(e) => setForm((f) => ({ ...f, mobile: e.target.value.replace(/\D/g, '') }))}
              />
            </div>
          </div>

          <div>
            <label className="label" htmlFor="vehicleNumber">Vehicle registration number</label>
            <input
              id="vehicleNumber"
              className="input font-mono tracking-wider uppercase"
              maxLength={15}
              autoCapitalize="characters"
              placeholder="KA-19-AB-1234"
              value={form.vehicleNumber}
              onChange={setVehicleNumber}
            />
            <p className="mt-1 text-xs text-slate-400">Type the hyphens or leave them out; the number will be formatted automatically.</p>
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
            {submitting ? 'Submitting…' : 'Submit'}
          </button>
        </form>
      </div>
    </Shell>
  )
}
