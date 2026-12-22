// Customer list for one shop: a table on desktop, cards on phones.
// Loads from Firestore 50 at a time (see useCustomerPages) — filters, search and sorting
// run on the server, and "View more" fetches only the next 50.
// The filter bar stays at the top of the screen while scrolling.
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  ArrowDownUp, Bike, Calendar, Car, CarFront, ChevronDown, Download, Eye, MapPin, Pencil, RefreshCw, Search, SlidersHorizontal, Trash2, Users, X,
} from 'lucide-react'
import { Spinner } from './ui/Loader'
import Alert from './ui/Alert'
import ActionMenu, { useContextMenu } from './ui/ActionMenu'
import { useRowClicks } from '../hooks/useRowClicks'
import WhatsAppButton from './ui/WhatsAppButton'
import ConfirmDialog from './ui/ConfirmDialog'
import { useAuth } from '../context/AuthContext'
import { useCustomerPages } from '../hooks/useCustomerPages'
import { SORT_OPTIONS, fetchAllCustomerMatches } from '../services/customerService'
import { downloadCsv } from '../utils/csv'
import { deleteCustomerAndLog } from '../services/customerActions'
import { formatDay, formatTime, formatVehicleNumber, friendlyError, ordinal } from '../utils/helpers'
import { DATE_PRESETS, STATE_OPTIONS, getVehicleArea } from '../utils/filters'

function VehicleBadge({ type }) {
  const isCar = type === 'Car'
  const Icon = isCar ? Car : Bike
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
        isCar ? 'bg-brand-50 text-brand-700' : 'bg-amber-50 text-amber-700'
      }`}
    >
      <Icon className="h-3.5 w-3.5" />
      {type}
    </span>
  )
}

// "2" = second visit. Customers registered before visit counting started show "—".
function VisitBadge({ n }) {
  if (!n) return <span className="text-slate-300" title="Registered before visit counting started">—</span>
  return (
    <span
      className={`inline-flex min-w-7 items-center justify-center rounded-full px-2 py-0.5 text-xs font-bold tabular-nums ${
        n > 1 ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/15' : 'bg-slate-100 text-slate-500'
      }`}
      title={n > 1 ? `Visit number ${n}` : 'First visit'}
    >
      {ordinal(n)}
    </span>
  )
}

// Old links used "state:KA" / "rto:KA01" for the area; keep them working
function readArea(raw) {
  if (!raw || raw === 'all') return 'all'
  const code = raw.replace(/^(state|rto):/, '').slice(0, 2).toUpperCase()
  return /^[A-Z]{2}$/.test(code) ? code : 'all'
}

// shopId: the shop whose customers are listed.
// detailPath: base address of the customer pages, e.g. "/shop/customers" → "/shop/customers/<id>"
// exportName: shows the "Export CSV" button; used at the start of the file name (e.g. "sparkle-car-wash").
export default function CustomerTable({ shopId, detailPath, exportName }) {
  const navigate = useNavigate()
  const isMainAdmin = useAuth()?.profile?.role === 'super_admin'
  // Filters live in the page address (e.g. /shop/customers?date=today&type=Car),
  // so dashboard boxes can link to a filtered list and Back/refresh keep the filters.
  const [params, setParams] = useSearchParams()
  const [toDelete, setToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [actionError, setActionError] = useState('')

  // The column names stick right under the (sticky) filter bar, whose height can change
  const filterBarRef = useRef(null)
  const [filterBarHeight, setFilterBarHeight] = useState(0)
  useEffect(() => {
    const el = filterBarRef.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(() => setFilterBarHeight(el.offsetHeight))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const headerTop = `calc(4rem + ${filterBarHeight}px)` // 4rem = top bar

  const search = params.get('q') || ''
  const datePresetRaw = params.get('date') || 'all'
  const datePreset = DATE_PRESETS.some((p) => p.value === datePresetRaw) ? datePresetRaw : 'all'
  const dateFrom = params.get('from') || ''
  const dateTo = params.get('to') || ''
  const area = readArea(params.get('area'))
  const typeRaw = params.get('type') || 'all'
  const vehicleType = ['Car', 'Bike'].includes(typeRaw) ? typeRaw : 'all'
  const sortRaw = params.get('sort') || 'newest'
  const sort = SORT_OPTIONS.some((o) => o.value === sortRaw) ? sortRaw : 'newest'

  const filtersNow = { search, datePreset, dateFrom, dateTo, area, vehicleType, sort }
  const list = useCustomerPages(shopId, filtersNow)

  // ----- Export CSV: every customer matching the current search + filters (not only the loaded page) -----
  const [exporting, setExporting] = useState(false)
  async function exportCsv() {
    setExporting(true)
    setActionError('')
    try {
      const rows = (await fetchAllCustomerMatches(shopId, filtersNow)).map((c) => {
        const d = c.createdAt?.toDate?.()
        return [
          c.fullName,
          c.mobile,
          formatVehicleNumber(c.vehicleNumber),
          c.vehicleType,
          getVehicleArea(c.vehicleNumber).state,
          c.visitNumber || '',
          d ? d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '',
          d ? d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '',
        ]
      })
      const today = new Date().toISOString().slice(0, 10)
      downloadCsv(
        `${exportName}-customers${hasFilters ? '-filtered' : ''}-${today}.csv`,
        ['Customer name', 'Mobile', 'Vehicle number', 'Vehicle type', 'Vehicle state', 'Visit number', 'Registered on', 'Time'],
        rows,
      )
    } catch (err) {
      setActionError(`Export failed: ${friendlyError(err)}`)
    } finally {
      setExporting(false)
    }
  }
  const { customers, total, loading, loadingMore, error, hasMore, loadMore, refresh, removeLocal } = list

  function setFilter(key, value, fallback = '') {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (!value || value === fallback) next.delete(key)
        else next.set(key, value)
        return next
      },
      { replace: true },
    )
  }

  const activeFilters = [datePreset !== 'all', area !== 'all', vehicleType !== 'all', sort !== 'newest'].filter(Boolean).length
  const hasFilters = search || activeFilters > 0

  function clearFilters() {
    setParams({}, { replace: true })
  }

  const openCustomer = (c, mode) => navigate(`${detailPath}/${c.id}${mode === 'edit' ? '?mode=edit' : ''}`)

  async function confirmDelete() {
    setDeleting(true)
    setActionError('')
    try {
      await deleteCustomerAndLog(shopId, toDelete, isMainAdmin)
      removeLocal(toDelete.id)
      setToDelete(null)
    } catch (err) {
      setActionError(friendlyError(err))
      setToDelete(null)
    } finally {
      setDeleting(false)
    }
  }

  const menuFor = (c) => [
    { label: 'View', icon: Eye, onClick: () => openCustomer(c, 'view') },
    { label: 'Edit', icon: Pencil, onClick: () => openCustomer(c, 'edit') },
    { label: 'Delete', icon: Trash2, danger: true, onClick: () => setToDelete(c) },
  ]
  // Click a customer to view, double-click to edit, right-click (or long-press) for the actions
  const { openMenu, menu: rowMenu } = useContextMenu()
  const rowClicks = useRowClicks()
  const rowHandlers = (c) => ({
    ...rowClicks({ onView: () => openCustomer(c, 'view'), onEdit: () => openCustomer(c, 'edit') }),
    onContextMenu: (e) => openMenu(e, menuFor(c)),
    tabIndex: 0,
    title: 'Click to view · double-click to edit · right-click for actions',
  })

  const searchHint = search && !list.searching && !loading && customers.length === 0

  // ----- Filters panel: choices are applied together with "Apply" (one query, not one per change) -----
  const [draft, setDraft] = useState(null) // { date, from, to, area, type } while the panel is open
  const filterBox = useRef(null)
  const openFilters = () => setDraft({ date: datePreset, from: dateFrom, to: dateTo, area, type: vehicleType })
  const closeFilters = () => setDraft(null)
  useEffect(() => {
    if (!draft) return
    const onDown = (e) => {
      if (!filterBox.current?.contains(e.target)) setDraft(null)
    }
    const onKey = (e) => e.key === 'Escape' && setDraft(null)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('touchstart', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('touchstart', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [draft])

  function applyFilters(next) {
    setParams(
      (prev) => {
        const p = new URLSearchParams(prev)
        const put = (key, value, fallback) => (!value || value === fallback ? p.delete(key) : p.set(key, value))
        put('date', next.date, 'all')
        put('from', next.date === 'custom' ? next.from : '', '')
        put('to', next.date === 'custom' ? next.to : '', '')
        put('area', next.area, 'all')
        put('type', next.type, 'all')
        return p
      },
      { replace: true },
    )
    setDraft(null)
  }
  const emptyFilters = { date: 'all', from: '', to: '', area: 'all', type: 'all' }

  // Active filters shown as removable chips under the bar
  const dateLabel =
    datePreset === 'custom'
      ? `${dateFrom || '…'} → ${dateTo || '…'}`
      : DATE_PRESETS.find((p) => p.value === datePreset)?.label
  const chips = [
    datePreset !== 'all' && { key: 'date', label: dateLabel, clear: () => applyFilters({ date: 'all', area, type: vehicleType }) },
    area !== 'all' && {
      key: 'area',
      label: STATE_OPTIONS.find((s) => s.code === area)?.label || area,
      clear: () => applyFilters({ date: datePreset, from: dateFrom, to: dateTo, area: 'all', type: vehicleType }),
    },
    vehicleType !== 'all' && {
      key: 'type',
      label: vehicleType === 'Car' ? 'Cars only' : 'Bikes only',
      clear: () => applyFilters({ date: datePreset, from: dateFrom, to: dateTo, area, type: 'all' }),
    },
  ].filter(Boolean)

  return (
    <div>
      {/* ---------- Filter bar: stays at the top while scrolling ---------- */}
      <div ref={filterBarRef} className="sticky top-16 z-10 -mx-4 bg-surface/95 px-4 pt-1 pb-3 backdrop-blur-md sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
        <div className="card space-y-3 p-3 sm:p-4">
          {/* Search · Filters · Sort by */}
          <div className="flex flex-wrap gap-2 sm:flex-nowrap">
            <div className="relative min-w-0 basis-full sm:flex-1 sm:basis-auto">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                className="input pr-9 pl-10"
                placeholder="Search name, mobile or vehicle no."
                value={search}
                onChange={(e) => setFilter('q', e.target.value)}
                aria-label="Search customers"
              />
              {list.searching && <Spinner className="absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2" />}
            </div>
            {/* Filters button + panel */}
            <div ref={filterBox} className="relative flex-1 sm:flex-none">
              <button
                type="button"
                className={`btn w-full sm:w-auto ${chips.length ? 'border border-brand-200 bg-brand-50 text-brand-700 hover:bg-brand-100' : 'btn-secondary'}`}
                onClick={() => (draft ? closeFilters() : openFilters())}
                aria-expanded={Boolean(draft)}
                aria-haspopup="dialog"
                aria-controls="customer-filters"
              >
                <SlidersHorizontal className="h-4 w-4" />
                Filters
                {chips.length > 0 && <span className="rounded-full bg-brand-600 px-1.5 text-xs text-white">{chips.length}</span>}
                <ChevronDown className={`h-4 w-4 transition ${draft ? 'rotate-180' : ''}`} />
              </button>

              {draft && (
                <div
                  id="customer-filters"
                  role="dialog"
                  aria-label="Filter customers"
                  className="absolute top-full left-0 z-30 mt-2 w-[min(20rem,calc(100vw-2rem))] rounded-2xl border border-line bg-white p-4 shadow-lift sm:right-0 sm:left-auto"
                >
                  <p className="mb-3 text-sm font-bold text-navy-900">Filter customers</p>
                  <div className="space-y-3">
                    <div>
                      <label className="label" htmlFor="f-date">Registration date</label>
                      <div className="relative">
                        <Calendar className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <select id="f-date" className="input pl-10" value={draft.date} onChange={(e) => setDraft((d) => ({ ...d, date: e.target.value }))}>
                          {DATE_PRESETS.map((p) => (
                            <option key={p.value} value={p.value}>{p.label}</option>
                          ))}
                        </select>
                      </div>
                      {draft.date === 'custom' && (
                        <div className="mt-2 grid grid-cols-2 gap-2">
                          <div>
                            <label className="mb-1 block text-xs text-slate-500" htmlFor="dateFrom">From</label>
                            <input id="dateFrom" type="date" className="input px-2" value={draft.from} max={draft.to || undefined} onChange={(e) => setDraft((d) => ({ ...d, from: e.target.value }))} />
                          </div>
                          <div>
                            <label className="mb-1 block text-xs text-slate-500" htmlFor="dateTo">To</label>
                            <input id="dateTo" type="date" className="input px-2" value={draft.to} min={draft.from || undefined} onChange={(e) => setDraft((d) => ({ ...d, to: e.target.value }))} />
                          </div>
                        </div>
                      )}
                    </div>
                    <div>
                      <label className="label" htmlFor="f-area">Vehicle area</label>
                      <div className="relative">
                        <MapPin className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <select id="f-area" className="input pl-10" value={draft.area} onChange={(e) => setDraft((d) => ({ ...d, area: e.target.value }))}>
                          <option value="all">All vehicle areas</option>
                          {STATE_OPTIONS.map((s) => (
                            <option key={s.code} value={s.code}>{s.label}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="label" htmlFor="f-type">Vehicle type</label>
                      <div className="relative">
                        <CarFront className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <select id="f-type" className="input pl-10" value={draft.type} onChange={(e) => setDraft((d) => ({ ...d, type: e.target.value }))}>
                          <option value="all">All vehicles</option>
                          <option value="Car">Cars only</option>
                          <option value="Bike">Bikes only</option>
                        </select>
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 flex gap-2">
                    <button type="button" className="btn btn-secondary flex-1" onClick={() => applyFilters(emptyFilters)}>
                      Reset
                    </button>
                    <button type="button" className="btn btn-primary flex-1" onClick={() => applyFilters(draft)}>
                      Apply
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Sort by — after Filters */}
            <div className="relative flex-1 sm:flex-none">
              <ArrowDownUp className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <select
                className="input pl-9 sm:w-56"
                value={sort}
                onChange={(e) => setFilter('sort', e.target.value, 'newest')}
                aria-label="Sort by"
                disabled={Boolean(search)}
                title={search ? 'While searching, results are sorted by the searched field' : undefined}
              >
                {SORT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>Sort by: {o.label}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Active filters as removable chips */}
          {chips.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {chips.map((c) => (
                <button
                  key={c.key}
                  type="button"
                  onClick={c.clear}
                  className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 ring-1 ring-brand-100 hover:bg-brand-100"
                  aria-label={`Remove filter: ${c.label}`}
                >
                  {c.label} <X className="h-3.5 w-3.5" />
                </button>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <p className="text-sm text-slate-500" aria-live="polite">
              {loading ? (
                'Loading…'
              ) : (
                <>
                  Showing <span className="font-semibold text-navy-900">{customers.length.toLocaleString('en-IN')}</span>
                  {total != null && <> of {total.toLocaleString('en-IN')}</>}
                </>
              )}
            </p>
            <div className="flex items-center gap-1">
              {hasFilters && (
                <button onClick={clearFilters} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-medium text-brand-600 hover:bg-brand-50">
                  <X className="h-4 w-4" /> Clear
                </button>
              )}
              {exportName && (
                <button
                  onClick={exportCsv}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-sm font-medium text-brand-600 hover:bg-brand-50 disabled:cursor-not-allowed disabled:text-slate-400 disabled:hover:bg-transparent"
                  disabled={loading || exporting || customers.length === 0}
                  title={hasFilters ? 'Download the customers matching these filters as a CSV file' : 'Download all customers as a CSV file'}
                >
                  {exporting ? <Spinner className="h-4 w-4" /> : <Download className="h-4 w-4" />}
                  {exporting ? 'Exporting…' : 'Export CSV'}
                </button>
              )}
              <button onClick={refresh} className="icon-btn h-8 w-8" title="Reload list" aria-label="Reload customer list" disabled={loading}>
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {(error || actionError) && (
        <div className="mb-4 space-y-2">
          <Alert>{error}</Alert>
          <Alert>{actionError}</Alert>
        </div>
      )}

      {/* ---------- List ---------- */}
      {/* No overflow clipping here: it would stop the column names from sticking */}
      <div className="card">
        {loading ? (
          <div className="flex justify-center p-12"><Spinner className="h-7 w-7" /></div>
        ) : customers.length === 0 ? (
          <div className="p-12 text-center">
            <Users className="mx-auto h-10 w-10 text-slate-300" />
            <p className="mt-3 font-medium text-slate-600">{hasFilters ? 'No customers match your filters' : 'No customers yet'}</p>
            <p className="mt-1 text-sm text-slate-400">
              {searchHint
                ? 'Search finds names, mobile numbers and vehicle numbers that START with what you type.'
                : !hasFilters
                  ? 'Customers appear here as soon as they scan the QR code.'
                  : null}
            </p>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden md:block">
              <table className="w-full text-left text-sm">
                {/* Column names stay visible under the filter bar while scrolling */}
                <thead className="text-xs tracking-wider text-brand-100 uppercase [&_th]:sticky [&_th]:z-[5] [&_th]:bg-navy-900 [&_th]:shadow-[inset_0_-2px_0_0_var(--color-brand-500)]">
                  <tr>
                    <th style={{ top: headerTop }} className="rounded-tl-2xl px-5 py-3 font-semibold">Customer</th>
                    <th style={{ top: headerTop }} className="px-4 py-3 font-semibold">Mobile</th>
                    <th style={{ top: headerTop }} className="px-4 py-3 font-semibold">Vehicle No.</th>
                    <th style={{ top: headerTop }} className="px-4 py-3 font-semibold">Type</th>
                    <th style={{ top: headerTop }} className="px-4 py-3 text-center font-semibold">Visit</th>
                    <th style={{ top: headerTop }} className="px-4 py-3 font-semibold">Registered</th>
                    <th style={{ top: headerTop }} className="w-24 rounded-tr-2xl px-3 py-3"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {customers.map((c) => (
                    <tr
                      key={c.id}
                      className="cursor-pointer transition-colors outline-none select-none hover:bg-brand-50/50 focus-visible:bg-brand-50"
                      {...rowHandlers(c)}
                      aria-label={`${c.fullName}. Press Enter to view.`}
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-navy-900 text-sm font-semibold text-white">
                            {c.fullName?.charAt(0).toUpperCase()}
                          </div>
                          <span className="font-medium text-navy-900">{c.fullName}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-slate-600 tabular-nums">{c.mobile}</td>
                      <td className="px-4 py-3.5">
                        <span className="font-mono font-medium tracking-wide text-navy-900">{formatVehicleNumber(c.vehicleNumber)}</span>
                        <span className="block text-xs text-slate-400">{getVehicleArea(c.vehicleNumber).state}</span>
                      </td>
                      <td className="px-4 py-3.5"><VehicleBadge type={c.vehicleType} /></td>
                      <td className="px-4 py-3.5 text-center"><VisitBadge n={c.visitNumber} /></td>
                      <td className="px-4 py-3.5 text-slate-600">
                        {formatDay(c.createdAt)}
                        <span className="block text-xs text-slate-400">{formatTime(c.createdAt)}</span>
                      </td>
                      <td className="px-3 py-3.5">
                        <div className="flex items-center justify-end gap-0.5">
                          <WhatsAppButton mobile={c.mobile} name={c.fullName} />
                          <ActionMenu items={menuFor(c)} label={`Actions for ${c.fullName}`} />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Phone cards */}
            <ul className="divide-y divide-slate-100 md:hidden">
              {customers.map((c) => (
                <li key={c.id} className="flex items-start gap-2 p-4">
                  <div
                    role="button"
                    className="min-w-0 flex-1 cursor-pointer touch-manipulation text-left outline-none select-none focus-visible:rounded-lg focus-visible:bg-brand-50"
                    {...rowHandlers(c)}
                    aria-label={`${c.fullName}. Press Enter to view.`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-navy-900">{c.fullName}</p>
                        <p className="text-sm text-slate-500 tabular-nums">{c.mobile}</p>
                      </div>
                      <VehicleBadge type={c.vehicleType} />
                    </div>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm">
                      <span className="font-mono font-medium text-navy-900">{formatVehicleNumber(c.vehicleNumber)}</span>
                      <span className="flex items-center gap-2 text-slate-400">
                        {c.visitNumber > 0 && <span className="text-xs"><VisitBadge n={c.visitNumber} /> visit</span>}
                        {formatDay(c.createdAt)}
                      </span>
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-col items-center gap-1">
                    <ActionMenu items={menuFor(c)} label={`Actions for ${c.fullName}`} />
                    <WhatsAppButton mobile={c.mobile} name={c.fullName} />
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}

        {/* Next 50 are downloaded only when asked for */}
        {!loading && hasMore && (
          <div className="flex justify-center border-t border-slate-200 px-4 py-4">
            <button type="button" className="btn btn-secondary min-w-[12rem]" onClick={loadMore} disabled={loadingMore}>
              {loadingMore ? <Spinner className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              {loadingMore ? 'Loading…' : 'View more'}
            </button>
          </div>
        )}
      </div>

      {/* Right-click menu (View / Edit / Delete) */}
      {rowMenu}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete customer?"
        message={toDelete ? `${toDelete.fullName} (${formatVehicleNumber(toDelete.vehicleNumber)}) will be permanently deleted. This cannot be undone.` : ''}
        confirmLabel="Delete customer"
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  )
}
