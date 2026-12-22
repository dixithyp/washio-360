// Shop → Details tab: contact details, admin login and a quick summary.
import { useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { Bike, CalendarCheck, Car, Check, Copy, Hash, Mail, MapPin, Phone, User, Users } from 'lucide-react'
import StatCard from '../../components/ui/StatCard'
import Alert from '../../components/ui/Alert'
import { copyText } from '../../utils/clipboard'

function InfoRow({ icon: Icon, label, children }) {
  return (
    <div className="flex items-start gap-3 py-3.5">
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

export default function ShopDetails() {
  const { shop, stats } = useOutletContext()
  const [copied, setCopied] = useState(false)
  // Totals come from server-side counts; a failed count shows "—", never a fake 0
  const show = (key) => (stats.loading ? '…' : stats.stats ? stats.stats[key].toLocaleString('en-IN') : '—')
  const base = `/admin/shops/${shop.id}/customers`

  async function copyId() {
    if (!(await copyText(shop.id))) return // nothing to show: the ID stays visible to copy by hand
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <>
      {/* Summary — each card opens the Customers tab, filtered */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard to={base} icon={Users} tone="navy" label="Customers" value={show('total')} size="sm" />
        <StatCard to={`${base}?date=today`} icon={CalendarCheck} tone="green" label="Registered today" value={show('today')} size="sm" />
        <StatCard to={`${base}?type=Car`} icon={Car} label="Cars" value={show('cars')} size="sm" />
        <StatCard to={`${base}?type=Bike`} icon={Bike} tone="amber" label="Bikes" value={show('bikes')} size="sm" />
      </div>
      {stats.error && <div className="mt-4"><Alert>{stats.error}</Alert></div>}

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="card px-4 py-3 sm:px-6">
          <h2 className="pt-3 pb-1 text-base font-bold">Shop details</h2>
          <div className="divide-y divide-line">
            <InfoRow icon={Hash} label="Shop ID">
              <span className="flex items-center gap-2">
                <span className="truncate font-mono text-xs">{shop.id}</span>
                <button onClick={copyId} className="icon-btn h-7 w-7" title="Copy shop ID" aria-label="Copy shop ID">
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                </button>
              </span>
            </InfoRow>
            <InfoRow icon={User} label="Owner">{shop.ownerName}</InfoRow>
            <InfoRow icon={Phone} label="Phone">{shop.phone}</InfoRow>
            <InfoRow icon={MapPin} label="Address">{shop.address}</InfoRow>
          </div>
        </div>

        <div className="card px-4 py-3 sm:px-6">
          <h2 className="pt-3 pb-1 text-base font-bold">Shop admin login</h2>
          <div className="divide-y divide-line">
            <InfoRow icon={Mail} label="Login email">{shop.adminEmail}</InfoRow>
          </div>
          <p className="pt-2 pb-4 text-sm text-slate-500">
            The owner signs in on the main site to see this shop's customers. To send them a password reset link, use{' '}
            <Link to="/admin/shop-admins" className="font-medium text-brand-600 hover:underline">Shop admins</Link>.
          </p>
        </div>
      </div>
    </>
  )
}
