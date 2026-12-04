// Registration analytics, built only from real customer records.
// Used twice:
//   • Analytics page  – all shops   (pass `shops` → adds the "by shop" chart)
//   • Shop → Analytics – one shop   (no `shops`)
// Charts are lightweight HTML/CSS bars (no chart library), so they resize with the screen.
import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { BarChart3, Bike, Car, Download, MapPin, Store, TrendingDown, TrendingUp, Users } from 'lucide-react'
import Alert from './ui/Alert'
import DropIcon from './ui/DropIcon'
import EmptyState from './ui/EmptyState'
import SegmentedControl from './ui/SegmentedControl'
import { Spinner } from './ui/Loader'
import { getVehicleArea } from '../utils/filters'
import { formatVehicleNumber } from '../utils/helpers'
import { DEFAULT_RANGE, RANGES, normalizeRange } from '../utils/analyticsRange'

function startOfDay(d) {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x
}

function dateOf(c) {
  return c.createdAt?.toDate?.() || null
}

// Builds chart buckets: one per day for short ranges, one per month for long ones.
function buildSeries(customers, from, to, byMonth) {
  const buckets = []
  const cursor = new Date(from)
  if (byMonth) cursor.setDate(1)
  while (cursor <= to) {
    const start = new Date(cursor)
    if (byMonth) cursor.setMonth(cursor.getMonth() + 1)
    else cursor.setDate(cursor.getDate() + 1)
    buckets.push({
      start,
      end: new Date(cursor),
      label: byMonth
        ? start.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' })
        : start.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      count: 0,
    })
  }
  for (const c of customers) {
    const d = dateOf(c)
    if (!d) continue
    const b = buckets.find((x) => d >= x.start && d < x.end)
    if (b) b.count++
  }
  return buckets
}

function csvCell(value) {
  const s = String(value ?? '')
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

function Card({ icon, title, subtitle, children, className = '' }) {
  return (
    <div className={`card p-5 sm:p-6 ${className}`}>
      <div className="mb-5 flex items-center gap-3">
        <DropIcon icon={icon} size="sm" />
        <div className="min-w-0">
          <h2 className="truncate text-base font-bold">{title}</h2>
          {subtitle && <p className="truncate text-sm text-slate-500">{subtitle}</p>}
        </div>
      </div>
      {children}
    </div>
  )
}

function Kpi({ label, value, hint, trend }) {
  return (
    <div className="card p-5">
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-1 font-display text-3xl font-bold tracking-tight text-navy-900 tabular-nums">{value}</p>
      {hint && (
        <p
          className={`mt-1 flex items-center gap-1 text-xs font-medium ${
            trend === 'up' ? 'text-emerald-600' : trend === 'down' ? 'text-red-600' : 'text-slate-400'
          }`}
        >
          {trend === 'up' && <TrendingUp className="h-3.5 w-3.5" />}
          {trend === 'down' && <TrendingDown className="h-3.5 w-3.5" />}
          {hint}
        </p>
      )}
    </div>
  )
}

function HBar({ label, sublabel, value, max }) {
  const pct = max ? Math.max(2, Math.round((value / max) * 100)) : 0
  return (
    <li>
      <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
        <span className="min-w-0 truncate font-medium text-navy-900">
          {label}
          {sublabel && <span className="ml-1.5 text-xs font-normal text-slate-400">{sublabel}</span>}
        </span>
        <span className="shrink-0 font-semibold text-navy-900 tabular-nums">{value}</span>
      </div>
      <div className="h-2 rounded-full bg-brand-50">
        <div className="h-2 rounded-full bg-brand-500 transition-[width] duration-500" style={{ width: `${pct}%` }} />
      </div>
    </li>
  )
}

// customers: [{ ...customer, shopId, shopName }]  ·  fileLabel: used in the CSV file name
export default function AnalyticsView({ customers, loading, error, shops = null, fileLabel = 'washio360' }) {
  const network = Array.isArray(shops)
  const [params, setParams] = useSearchParams()
  const range = normalizeRange(params.get('range'))

  const data = useMemo(() => {
    const today = startOfDay(new Date())
    const end = new Date(today)
    end.setDate(end.getDate() + 1)
    let from
    if (range === 'all') {
      // earliest registration (reduce, not Math.min(...), so huge lists can't overflow the stack)
      const earliest = customers.reduce((min, c) => {
        const t = dateOf(c)?.getTime()
        return t && t < min ? t : min
      }, Infinity)
      from = Number.isFinite(earliest) ? startOfDay(new Date(earliest)) : today
    } else {
      from = new Date(today)
      from.setDate(from.getDate() - (Number(range) - 1))
    }
    const days = Math.max(1, Math.round((end - from) / 86400000))
    const inRange = customers.filter((c) => {
      const d = dateOf(c)
      return d && d >= from && d < end
    })

    // Previous period of the same length, for the trend
    let previous = null
    if (range !== 'all') {
      const prevFrom = new Date(from)
      prevFrom.setDate(prevFrom.getDate() - days)
      previous = customers.filter((c) => {
        const d = dateOf(c)
        return d && d >= prevFrom && d < from
      }).length
    }

    const series = buildSeries(inRange, from, today, days > 92)
    const cars = inRange.filter((c) => c.vehicleType === 'Car').length
    const bikes = inRange.filter((c) => c.vehicleType === 'Bike').length

    const perShop = (shops || [])
      .map((s) => ({ id: s.id, name: s.name, active: s.active, count: inRange.filter((c) => c.shopId === s.id).length }))
      .sort((a, b) => b.count - a.count)

    const stateCounts = {}
    for (const c of inRange) {
      const a = getVehicleArea(c.vehicleNumber)
      stateCounts[a.state] = (stateCounts[a.state] || 0) + 1
    }
    const states = Object.entries(stateCounts)
      .map(([state, count]) => ({ state, count }))
      .sort((a, b) => b.count - a.count)

    return { from, days, inRange, previous, series, cars, bikes, perShop, states }
  }, [customers, shops, range])

  const total = data.inRange.length
  const change =
    data.previous === null ? null : data.previous === 0 ? (total > 0 ? 100 : 0) : Math.round(((total - data.previous) / data.previous) * 100)
  const maxBucket = Math.max(1, ...data.series.map((b) => b.count))
  const labelEvery = Math.max(1, Math.ceil(data.series.length / 8))
  const activeShopsWithSignups = data.perShop.filter((s) => s.count > 0).length
  const busiest = data.series.reduce((best, b) => (b.count > (best?.count || 0) ? b : best), null)

  function exportCsv() {
    const header = ['Customer', 'Mobile', 'Vehicle number', 'Vehicle type', 'Shop', 'Registered on']
    const rows = data.inRange.map((c) => [
      c.fullName,
      c.mobile,
      formatVehicleNumber(c.vehicleNumber),
      c.vehicleType,
      c.shopName,
      dateOf(c)?.toLocaleString('en-IN') || '',
    ])
    const csv = [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n')
    const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `${fileLabel}-registrations-${range === 'all' ? 'all-time' : `last-${range}-days`}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <>
      {error && <div className="mb-6"><Alert>{error}</Alert></div>}

      {/* Date range + export */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SegmentedControl
          label="Date range"
          value={range}
          onChange={(v) => setParams(v === DEFAULT_RANGE ? {} : { range: v }, { replace: true })}
          options={RANGES}
        />
        <button className="btn btn-secondary self-start sm:self-auto" onClick={exportCsv} disabled={loading || total === 0}>
          <Download className="h-4 w-4" /> Export CSV
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center p-12"><Spinner className="h-7 w-7" /></div>
      ) : customers.length === 0 ? (
        <div className="card">
          <EmptyState icon={BarChart3} title="No registrations in this period" text="Try a longer date range. Charts appear once customers scan a shop QR code." />
        </div>
      ) : (
        <>
          {/* KPIs */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Kpi
              label="Registrations"
              value={total.toLocaleString('en-IN')}
              hint={change === null ? 'All time' : `${change >= 0 ? '+' : ''}${change}% vs previous ${data.days} days`}
              trend={change === null ? null : change > 0 ? 'up' : change < 0 ? 'down' : null}
            />
            <Kpi label="Average per day" value={(total / data.days).toFixed(1)} hint={`Over ${data.days} days`} />
            <Kpi label="Cars / Bikes" value={`${data.cars} / ${data.bikes}`} hint={total ? `${Math.round((data.cars / total) * 100)}% cars` : '—'} />
            {network ? (
              <Kpi label="Shops with sign-ups" value={`${activeShopsWithSignups} / ${shops.length}`} hint="In this period" />
            ) : (
              <Kpi
                label={data.days > 92 ? 'Busiest month' : 'Busiest day'}
                value={busiest ? busiest.label : '—'}
                hint={busiest ? `${busiest.count} registrations` : 'No registrations yet'}
              />
            )}
          </div>

          {/* Registrations over time */}
          <Card icon={BarChart3} title="Registrations over time" subtitle={data.days > 92 ? 'Per month' : 'Per day'} className="mt-6">
            {total === 0 ? (
              <p className="py-10 text-center text-sm text-slate-500">No registrations in this period.</p>
            ) : (
              <div>
                <div className="flex h-48 items-end gap-[2px] sm:h-56 sm:gap-1" role="img" aria-label={`Registrations chart, ${total} in total`}>
                  {data.series.map((b) => (
                    <div key={b.start.toISOString()} className="group relative flex h-full min-w-0 flex-1 flex-col justify-end">
                      <div
                        className="rounded-t-[3px] bg-brand-500/85 transition group-hover:bg-brand-600"
                        style={{ height: `${b.count ? Math.max(3, (b.count / maxBucket) * 100) : 0}%` }}
                      />
                      {/* hover label */}
                      <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 rounded-md bg-navy-900 px-2 py-1 text-xs whitespace-nowrap text-white group-hover:block">
                        {b.label}: {b.count}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="mt-2 flex gap-[2px] border-t border-line pt-2 sm:gap-1">
                  {data.series.map((b, i) => (
                    <span key={b.start.toISOString()} className="min-w-0 flex-1 overflow-visible text-center text-[10px] whitespace-nowrap text-slate-400 sm:text-xs">
                      {i % labelEvery === 0 ? b.label : ''}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </Card>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            {/* Top shops (network only) */}
            {network && (
              <Card icon={Store} title="Registrations by shop" subtitle="Top 8 in this period">
                <ul className="space-y-4">
                  {data.perShop.slice(0, 8).map((s) => (
                    <HBar key={s.id} label={s.name} sublabel={s.active ? '' : 'inactive'} value={s.count} max={data.perShop[0]?.count || 1} />
                  ))}
                </ul>
              </Card>
            )}

            <div className={network ? 'grid gap-6' : 'contents'}>
              {/* Vehicle mix */}
              <Card icon={Users} title="Vehicle type" subtitle="Share of registrations">
                {total === 0 ? (
                  <p className="text-sm text-slate-500">No registrations in this period.</p>
                ) : (
                  <>
                    <div className="flex h-3 overflow-hidden rounded-full bg-amber-100">
                      <div className="bg-brand-500" style={{ width: `${(data.cars / total) * 100}%` }} />
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-3">
                      <div className="flex items-center gap-2.5 rounded-xl bg-brand-50 p-3">
                        <Car className="h-5 w-5 text-brand-600" />
                        <div>
                          <p className="font-display text-lg font-bold text-navy-900">{data.cars}</p>
                          <p className="text-xs text-slate-500">Cars · {Math.round((data.cars / total) * 100)}%</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2.5 rounded-xl bg-amber-50 p-3">
                        <Bike className="h-5 w-5 text-amber-600" />
                        <div>
                          <p className="font-display text-lg font-bold text-navy-900">{data.bikes}</p>
                          <p className="text-xs text-slate-500">Bikes · {Math.round((data.bikes / total) * 100)}%</p>
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </Card>

              {/* Vehicle areas */}
              <Card icon={MapPin} title="Vehicle registration state" subtitle="From the number plate">
                {data.states.length === 0 ? (
                  <p className="text-sm text-slate-500">No registrations in this period.</p>
                ) : (
                  <ul className="space-y-4">
                    {data.states.slice(0, 5).map((s) => (
                      <HBar key={s.state} label={s.state} value={s.count} max={data.states[0].count} />
                    ))}
                  </ul>
                )}
              </Card>
            </div>
          </div>
        </>
      )}
    </>
  )
}
