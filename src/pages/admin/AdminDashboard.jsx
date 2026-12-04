// Overview dashboard: only the high-level picture of the shop network.
// Customer details live inside each shop (Shops → a shop → Customers).
import { Link } from 'react-router-dom'
import {
  Activity,
  ArrowRight,
  BarChart3,
  Gauge as GaugeIcon,
  PauseCircle,
  Plus,
  Store,
  UserCog,
  Zap,
} from 'lucide-react'
import PageHeader from '../../components/ui/PageHeader'
import StatCard from '../../components/ui/StatCard'
import Gauge from '../../components/ui/Gauge'
import DropIcon from '../../components/ui/DropIcon'
import EmptyState from '../../components/ui/EmptyState'
import Alert from '../../components/ui/Alert'
import { Spinner } from '../../components/ui/Loader'
import ActivityFeed from '../../components/ActivityFeed'
import { useShops } from '../../hooks/useShops'
import { useAuditLogs } from '../../hooks/useAuditLogs'

function greeting() {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}

function Panel({ icon, title, subtitle, link, linkLabel, children }) {
  return (
    <div className="card flex flex-col overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <DropIcon icon={icon} size="sm" />
          <div className="min-w-0">
            <h2 className="truncate text-base font-bold">{title}</h2>
            {subtitle && <p className="truncate text-sm text-slate-500">{subtitle}</p>}
          </div>
        </div>
        {link && (
          <Link to={link} className="btn btn-ghost shrink-0 px-2.5 py-2 text-xs sm:text-sm">
            {linkLabel} <ArrowRight className="h-4 w-4" />
          </Link>
        )}
      </div>
      <div className="flex-1">{children}</div>
    </div>
  )
}

const quickActions = [
  { to: '/admin/shops/new', label: 'Add new shop', icon: Plus },
  { to: '/admin/shops', label: 'Manage shops', icon: Store },
  { to: '/admin/shop-admins', label: 'Shop admins', icon: UserCog },
  { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
]

export default function AdminDashboard() {
  const { shops, loading: shopsLoading, error: shopsError } = useShops()
  const { logs, loading: logsLoading, error: logsError } = useAuditLogs(8)

  const activeShops = shops.filter((s) => s.active).length
  const inactiveShops = shops.length - activeShops
  const show = (n) => (shopsLoading ? '…' : n.toLocaleString('en-IN'))

  return (
    <>
      <PageHeader
        eyebrow={greeting()}
        title="Overview"
        subtitle="The big picture of your Washio 360 network."
        actions={
          <Link to="/admin/shops/new" className="btn btn-primary px-5">
            <Plus className="h-4 w-4" /> Add new shop
          </Link>
        }
      />
      <Alert>{shopsError}</Alert>

      {/* Key numbers */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard variant="hero" to="/admin/shops" icon={Store} label="Total shops" value={show(shops.length)} hint="View all shops" />
        <StatCard
          to="/admin/shops?status=active"
          icon={Zap}
          tone="green"
          label="Active shops"
          value={show(activeShops)}
          hint="Accepting QR registrations"
        />
        <StatCard
          to="/admin/shops?status=inactive"
          icon={PauseCircle}
          tone="slate"
          label="Inactive shops"
          value={show(inactiveShops)}
          hint="QR registrations paused"
        />
      </div>

      <div className="mt-6 grid gap-6 lg:mt-8 xl:grid-cols-3">
        {/* Recent activity */}
        <div className="xl:col-span-2">
          <Panel icon={Activity} title="Recent activity" subtitle="Latest admin actions" link="/admin/activity" linkLabel="Activity log">
            {logsLoading ? (
              <div className="flex justify-center p-10"><Spinner /></div>
            ) : logsError ? (
              <div className="p-5"><Alert>{logsError}</Alert></div>
            ) : logs.length === 0 ? (
              <EmptyState icon={Activity} title="No activity yet" text="Adding, editing or deleting shops is recorded here." />
            ) : (
              <ActivityFeed logs={logs} />
            )}
          </Panel>
        </div>

        <div className="grid content-start gap-6 md:grid-cols-2 xl:grid-cols-1">
          {/* Network health */}
          <Panel icon={GaugeIcon} title="Network health" subtitle="Shops accepting customers">
            <div className="p-5 sm:p-6">
              {shopsLoading ? (
                <div className="flex justify-center p-8"><Spinner /></div>
              ) : (
                <Gauge value={shops.length ? activeShops / shops.length : 0} label="Shops active" />
              )}
            </div>
          </Panel>

          {/* Quick actions */}
          <Panel icon={Zap} title="Quick actions">
            <div className="grid grid-cols-2 gap-3 p-5 sm:p-6">
              {quickActions.map(({ to, label, icon: Icon }) => (
                <Link
                  key={to}
                  to={to}
                  className="flex flex-col items-start gap-2 rounded-xl border border-line p-3.5 text-sm font-semibold text-navy-900 transition hover:-translate-y-0.5 hover:border-brand-200 hover:bg-brand-50 hover:text-brand-700"
                >
                  <Icon className="h-5 w-5 text-brand-500" />
                  {label}
                </Link>
              ))}
            </div>
          </Panel>
        </div>
      </div>
    </>
  )
}
