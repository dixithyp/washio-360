// Super Admin analytics: how Washio 360 itself is doing as a business.
//   • Shops sold (total, new this month) and how many are active
//   • Shops added per month (growth)
//   • Which shops really use it (sign-ups in the last 30 days) and which need a follow-up
// Built only from real data: shop records + server-side customer counts (no customer documents downloaded).
// One shop's own registration analytics live on that shop's page (Shops → a shop → Analytics).
import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Activity, AlertTriangle, BarChart3, CheckCircle2, PauseCircle, Store, TrendingUp, Trophy } from 'lucide-react'
import PageHeader from '../../components/ui/PageHeader'
import StatCard from '../../components/ui/StatCard'
import DropIcon from '../../components/ui/DropIcon'
import StatusBadge from '../../components/ui/StatusBadge'
import Avatar from '../../components/ui/Avatar'
import EmptyState from '../../components/ui/EmptyState'
import Alert from '../../components/ui/Alert'
import { Spinner } from '../../components/ui/Loader'
import { useShops } from '../../hooks/useShops'
import { useCustomerCounts } from '../../hooks/useCustomerCounts'
import { useShopActivity } from '../../hooks/useShopActivity'
import { formatDate } from '../../utils/helpers'

const ACTIVITY_DAYS = 30
const GROWTH_MONTHS = 12

function Panel({ icon, title, subtitle, action, children, className = '' }) {
  return (
    <section className={`card overflow-hidden ${className}`}>
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <DropIcon icon={icon} size="sm" />
          <div className="min-w-0">
            <h2 className="truncate text-base font-bold">{title}</h2>
            {subtitle && <p className="truncate text-sm text-slate-500">{subtitle}</p>}
          </div>
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}

// Shops added in each of the last 12 months (oldest first), from each shop's createdAt.
function buildGrowth(shops) {
  const now = new Date()
  const months = []
  for (let i = GROWTH_MONTHS - 1; i >= 0; i--) {
    const start = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const end = new Date(now.getFullYear(), now.getMonth() - i + 1, 1)
    months.push({
      start,
      end,
      label: start.toLocaleDateString('en-IN', { month: 'short' }),
      year: start.getFullYear(),
      count: 0,
    })
  }
  for (const s of shops) {
    const d = s.createdAt?.toDate?.()
    if (!d) continue
    const m = months.find((x) => d >= x.start && d < x.end)
    if (m) m.count++
  }
  // Running total at the end of each month (all shops ever added up to then)
  const before = shops.filter((s) => {
    const d = s.createdAt?.toDate?.()
    return d && d < months[0].start
  }).length
  let running = before
  for (const m of months) {
    running += m.count
    m.total = running
  }
  return months
}

export default function AdminAnalytics() {
  const { shops, loading, error } = useShops()
  const { counts, ready: countsReady, error: countsError } = useCustomerCounts(shops, loading)
  const { recent, ready: recentReady, error: recentError } = useShopActivity(shops, loading, ACTIVITY_DAYS)

  const growth = useMemo(() => buildGrowth(shops), [shops])
  const maxMonth = Math.max(1, ...growth.map((m) => m.count))

  const now = new Date()
  const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1)
  const newThisMonth = shops.filter((s) => (s.createdAt?.toDate?.() || 0) >= thisMonthStart).length
  const active = shops.filter((s) => s.active)
  const paused = shops.length - active.length
  const usingIt = recentReady ? active.filter((s) => (recent[s.id] || 0) > 0).length : null

  // Usage ranking: most sign-ups in the last 30 days first, then all-time customers
  const ranking = useMemo(
    () =>
      [...shops].sort(
        (a, b) => (recent[b.id] ?? -1) - (recent[a.id] ?? -1) || (counts[b.id] ?? -1) - (counts[a.id] ?? -1),
      ),
    [shops, recent, counts],
  )
  // Active shops with no sign-ups lately: worth a call
  const followUp = recentReady ? active.filter((s) => recent[s.id] === 0) : []

  const show = (n) => (loading ? '…' : n.toLocaleString('en-IN'))

  return (
    <>
      <PageHeader
        breadcrumbs={[{ label: 'Overview', to: '/admin' }, { label: 'Analytics' }]}
        eyebrow="Insights"
        title="Business analytics"
        subtitle="How Washio 360 is growing: shops sold, active shops and how much each shop uses it. For one shop's own numbers, open that shop."
      />
      <div className="space-y-3">
        <Alert>{error}</Alert>
        <Alert>{countsError}</Alert>
        <Alert>{recentError}</Alert>
      </div>

      {/* Headline numbers */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          variant="hero"
          icon={Store}
          label="Shops sold"
          value={show(shops.length)}
          hint={loading ? '' : `${newThisMonth} new this month`}
          to="/admin/shops"
        />
        <StatCard
          icon={CheckCircle2}
          tone="green"
          label="Active shops"
          value={show(active.length)}
          hint={loading || !shops.length ? '' : `${Math.round((active.length / shops.length) * 100)}% of all shops`}
          to="/admin/shops?status=active"
        />
        <StatCard
          icon={PauseCircle}
          tone="amber"
          label="Paused shops"
          value={show(paused)}
          hint="Switched to inactive"
          to="/admin/shops?status=inactive"
        />
        <StatCard
          icon={Activity}
          label={`Using it (last ${ACTIVITY_DAYS} days)`}
          value={usingIt == null ? '…' : `${usingIt} / ${active.length}`}
          hint="Active shops with at least one sign-up"
        />
      </div>

      {loading ? (
        <div className="flex justify-center p-12"><Spinner className="h-7 w-7" /></div>
      ) : shops.length === 0 ? (
        <div className="card mt-6">
          <EmptyState
            icon={Store}
            title="No shops yet"
            text="Analytics appear once you add your first shop."
            action={<Link to="/admin/shops/new" className="btn btn-primary">Add a shop</Link>}
          />
        </div>
      ) : (
        <>
          <div className="mt-6 grid gap-6 xl:grid-cols-5">
            {/* Growth: shops added per month */}
            <Panel icon={TrendingUp} title="Shops added per month" subtitle={`Last ${GROWTH_MONTHS} months`} className="xl:col-span-3">
              <div className="p-5 sm:p-6">
                <div
                  className="flex h-48 items-end gap-1 sm:h-56 sm:gap-2"
                  role="img"
                  aria-label={`Shops added per month: ${growth.map((m) => `${m.label} ${m.count}`).join(', ')}`}
                >
                  {growth.map((m) => (
                    <div key={m.start.toISOString()} className="group flex h-full flex-1 flex-col items-center justify-end gap-1">
                      <span className="text-[11px] font-semibold text-navy-900 tabular-nums">{m.count || ''}</span>
                      <div
                        className={`w-full rounded-t-md transition-colors ${m.count ? 'bg-brand-500 group-hover:bg-brand-600' : 'bg-slate-100'}`}
                        style={{ height: `${m.count ? Math.max(6, (m.count / maxMonth) * 100) : 3}%` }}
                        title={`${m.label} ${m.year}: ${m.count} new · ${m.total} in total`}
                      />
                    </div>
                  ))}
                </div>
                <div className="mt-2 flex gap-1 sm:gap-2">
                  {growth.map((m) => (
                    <span key={m.start.toISOString()} className="flex-1 truncate text-center text-[10px] text-slate-400 sm:text-xs">
                      {m.label}
                    </span>
                  ))}
                </div>
                <p className="mt-4 text-sm text-slate-500">
                  <span className="font-semibold text-navy-900">{growth[growth.length - 1].total}</span> shops in total ·{' '}
                  <span className="font-semibold text-navy-900">{growth.reduce((sum, m) => sum + m.count, 0)}</span> added in the last{' '}
                  {GROWTH_MONTHS} months
                </p>
              </div>
            </Panel>

            {/* Follow-up list */}
            <Panel
              icon={AlertTriangle}
              title="Needs a follow-up"
              subtitle={`Active, but no sign-ups in ${ACTIVITY_DAYS} days`}
              className="xl:col-span-2"
            >
              {!recentReady ? (
                <div className="flex justify-center p-10"><Spinner /></div>
              ) : followUp.length === 0 ? (
                <div className="flex flex-col items-center px-6 py-10 text-center">
                  <CheckCircle2 className="h-9 w-9 text-emerald-500" />
                  <p className="mt-3 text-sm font-medium text-slate-600">Every active shop had sign-ups recently.</p>
                </div>
              ) : (
                <ul className="divide-y divide-line">
                  {followUp.map((s) => (
                    <li key={s.id}>
                      <Link to={`/admin/shops/${s.id}`} className="flex items-center gap-3 px-5 py-3 transition hover:bg-brand-50/50 sm:px-6">
                        <Avatar name={s.name} size="sm" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-navy-900">{s.name}</p>
                          <p className="truncate text-xs text-slate-500">{s.ownerName} · {s.phone}</p>
                        </div>
                        <span className="shrink-0 text-xs text-slate-400">
                          {countsReady ? `${counts[s.id] ?? '—'} total` : '…'}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>

          {/* Usage ranking */}
          <Panel
            icon={Trophy}
            title="Shop usage ranking"
            subtitle={`Most sign-ups in the last ${ACTIVITY_DAYS} days first`}
            className="mt-6"
          >
            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="bg-surface/60 text-xs tracking-wider text-slate-400 uppercase">
                    <th className="w-12 px-6 py-3 font-semibold">#</th>
                    <th className="px-4 py-3 font-semibold">Shop</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 text-right font-semibold">Last {ACTIVITY_DAYS} days</th>
                    <th className="px-4 py-3 text-right font-semibold">All-time customers</th>
                    <th className="px-6 py-3 font-semibold">Sold on</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {ranking.map((s, i) => (
                    <tr key={s.id} className="transition-colors hover:bg-brand-50/50">
                      <td className="px-6 py-3.5 font-display font-bold text-slate-400 tabular-nums">{i + 1}</td>
                      <td className="px-4 py-3.5">
                        <Link to={`/admin/shops/${s.id}`} className="flex items-center gap-3">
                          <Avatar name={s.name} size="sm" />
                          <span className="min-w-0">
                            <span className="block truncate font-semibold text-navy-900 hover:text-brand-700">{s.name}</span>
                            <span className="block truncate text-xs text-slate-500">{s.ownerName}</span>
                          </span>
                        </Link>
                      </td>
                      <td className="px-4 py-3.5"><StatusBadge active={s.active} /></td>
                      <td className="px-4 py-3.5 text-right font-display font-semibold text-navy-900 tabular-nums">
                        {recentReady ? (recent[s.id] ?? '—') : '…'}
                      </td>
                      <td className="px-4 py-3.5 text-right text-slate-600 tabular-nums">{countsReady ? (counts[s.id] ?? '—') : '…'}</td>
                      <td className="px-6 py-3.5 text-slate-500">{formatDate(s.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Phone cards */}
            <ul className="divide-y divide-line md:hidden">
              {ranking.map((s, i) => (
                <li key={s.id}>
                  <Link to={`/admin/shops/${s.id}`} className="flex items-center gap-3 px-4 py-3.5">
                    <span className="w-5 shrink-0 text-center font-display text-sm font-bold text-slate-400">{i + 1}</span>
                    <Avatar name={s.name} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-navy-900">{s.name}</p>
                      <p className="text-xs text-slate-500">
                        {recentReady ? `${recent[s.id] ?? '—'} in ${ACTIVITY_DAYS} days` : '…'} ·{' '}
                        {countsReady ? `${counts[s.id] ?? '—'} total` : '…'}
                      </p>
                    </div>
                    <StatusBadge active={s.active} />
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>

          {/* Revenue isn't recorded anywhere yet — say so rather than show made-up numbers */}
          <div className="mt-6 flex items-start gap-3 rounded-2xl bg-brand-50 p-4 text-sm text-navy-800 ring-1 ring-brand-100 sm:p-5">
            <BarChart3 className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
            <p>
              <span className="font-semibold">Revenue isn't tracked yet.</span> Once you decide how shops pay for Washio 360
              (for example a monthly fee), each shop's fee can be recorded and revenue charts added here.
            </p>
          </div>
        </>
      )}
    </>
  )
}
