// Layout for one shop on the Main Admin site: shop header + tabs.
// Each tab is its own page:
//   /admin/shops/:shopId            → Details
//   /admin/shops/:shopId/customers  → Customers
//   /admin/shops/:shopId/qr         → QR code
//   /admin/shops/:shopId/analytics  → Analytics (this shop only)
import { Link, NavLink, Outlet, useLocation, useParams } from 'react-router-dom'
import { BarChart3, Info, Pencil, QrCode, Users } from 'lucide-react'
import Breadcrumbs from '../../components/ui/Breadcrumbs'
import Alert from '../../components/ui/Alert'
import Avatar from '../../components/ui/Avatar'
import StatusBadge from '../../components/ui/StatusBadge'
import { Spinner } from '../../components/ui/Loader'
import { useShop } from '../../hooks/useShops'
import { useCustomers } from '../../hooks/useCustomers'
import { useCustomerStats } from '../../hooks/useCustomerStats'
import { formatDate } from '../../utils/helpers'
import { usePageTitle } from '../../hooks/usePageTitle'

export default function ShopSection() {
  const { shopId } = useParams()
  const { pathname } = useLocation()
  const { shop, loading, error } = useShop(shopId)
  const customers = useCustomers(shopId) // one live listener (newest 200, "Load older") shared by all tabs
  // Totals counted on the server; recounted whenever the live list changes
  const stats = useCustomerStats(shopId, `${customers.customers[0]?.id}|${customers.customers.length}`)
  const tabName = pathname.endsWith('/customers') ? 'Customers' : pathname.endsWith('/qr') ? 'QR code' : pathname.endsWith('/analytics') ? 'Analytics' : 'Details'
  usePageTitle(shop ? `${shop.name} · ${tabName}` : 'Shop')

  if (loading) return <div className="flex justify-center p-12"><Spinner className="h-7 w-7" /></div>
  if (error || !shop) return <Alert>{error || 'Shop not found.'}</Alert>

  const base = `/admin/shops/${shop.id}`
  const tabs = [
    { to: base, label: 'Details', icon: Info, end: true },
    { to: `${base}/customers`, label: 'Customers', icon: Users, count: stats.loading ? '…' : stats.stats ? stats.stats.total : '—' },
    { to: `${base}/qr`, label: 'QR code', icon: QrCode },
    { to: `${base}/analytics`, label: 'Analytics', icon: BarChart3 },
  ]
  const currentTab = tabs.find((t) => (t.end ? pathname === t.to : pathname.startsWith(t.to))) || tabs[0]

  return (
    <>
      <Breadcrumbs
        items={[
          { label: 'Overview', to: '/admin' },
          { label: 'Shops', to: '/admin/shops' },
          { label: shop.name, to: base },
          { label: currentTab.label },
        ]}
        className="mb-5"
      />

      {/* Shop header */}
      <div className="card tread relative overflow-hidden bg-navy-900 p-5 sm:p-8">
        <div className="pointer-events-none absolute -top-20 -right-16 h-56 w-56 rounded-full bg-brand-500/20 blur-3xl" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
          <Avatar name={shop.name} size="lg" dark />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-xl font-bold break-words text-white sm:text-[28px]">{shop.name}</h1>
              <StatusBadge active={shop.active} />
            </div>
            <p className="mt-1 text-sm text-slate-300">
              {shop.active ? 'Accepting QR registrations' : 'QR registrations are paused'} · Added {formatDate(shop.createdAt)}
            </p>
          </div>
          <Link to={`${base}/edit`} className="btn self-start bg-white text-navy-900 hover:bg-brand-50 sm:self-center">
            <Pencil className="h-4 w-4" /> Edit shop
          </Link>
        </div>
      </div>

      {/* Tabs */}
      <nav aria-label="Shop sections" className="mt-4 mb-6 overflow-x-auto">
        <div className="inline-flex min-w-full gap-1 rounded-xl bg-white p-1 shadow-soft ring-1 ring-line sm:min-w-0">
          {tabs.map(({ to, label, icon: Icon, end, count }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold whitespace-nowrap transition sm:flex-none ${
                  isActive ? 'bg-navy-900 text-white shadow-soft' : 'text-slate-500 hover:bg-brand-50 hover:text-brand-700'
                }`
              }
            >
              <Icon className="h-4 w-4" />
              {label}
              {count != null && <span className="rounded-full bg-brand-500/15 px-1.5 text-xs tabular-nums">{count}</span>}
            </NavLink>
          ))}
        </div>
      </nav>

      <Outlet context={{ shop, customers, stats }} />
    </>
  )
}
