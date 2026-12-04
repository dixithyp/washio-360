// Searchable customer list: a table on desktop, cards on mobile.
import { useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useSearchParams } from 'react-router-dom'
import { Bike, Calendar, Car, CarFront, ChevronDown, ChevronLeft, ChevronRight, MapPin, Pencil, Search, Users, X } from 'lucide-react'
import { Spinner } from './ui/Loader'
import Alert from './ui/Alert'
import { updateCustomerVehicleNumber } from '../services/customerService'
import { logAction } from '../services/auditService'
import { isAdminSite } from '../utils/site'
import { useEscapeKey } from '../hooks/useEscapeKey'
import { useFocusTrap } from '../hooks/useFocusTrap'
import { formatDate, formatTime, formatVehicleNumber, formatVehicleNumberInput, friendlyError, isValidVehicleNumber, normalizeVehicleNumber } from '../utils/helpers'
import { DATE_PRESETS, buildAreaOptions, getVehicleArea, makeDateMatcher, matchesArea } from '../utils/filters'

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

// shopId: the shop these customers belong to (enables vehicle-number editing).
// Server-side pagination (optional): the parent loads the newest customers in pages.
//   hasMore / onLoadMore / loadingMore – "Load older customers" button
//   totalCount – total on the server (from a count query), shown next to how many are loaded
export default function CustomerTable({
  customers,
  loading,
  error,
  showSearch = true,
  shopId,
  hasMore = false,
  onLoadMore,
  loadingMore = false,
  totalCount,
}) {
  const shopIdOf = (c) => c.shopId || shopId
  // Filters live in the page address (e.g. /shop/customers?date=today&type=Car),
  // so dashboard boxes can link to a filtered list and Back/refresh keep the filters.
  const [params, setParams] = useSearchParams()
  const [editingCustomer, setEditingCustomer] = useState(null)
  const [vehicleNumber, setVehicleNumber] = useState('')
  const [editError, setEditError] = useState('')
  const [savingVehicleNumber, setSavingVehicleNumber] = useState(false)
  const customerListRef = useRef(null)
  const editDialogRef = useRef(null) // must be created before useFocusTrap uses it
  useEscapeKey(Boolean(editingCustomer) && !savingVehicleNumber, () => setEditingCustomer(null))
  useFocusTrap(editDialogRef, Boolean(editingCustomer))
  const read = (key, fallback) => (showSearch ? params.get(key) || fallback : fallback)

  const search = read('q', '')
  const datePresetRaw = read('date', 'all')
  const datePreset = DATE_PRESETS.some((p) => p.value === datePresetRaw) ? datePresetRaw : 'all'
  const dateFrom = read('from', '')
  const dateTo = read('to', '')
  const area = read('area', 'all')
  const typeRaw = read('type', 'all')
  const vehicleType = ['Car', 'Bike'].includes(typeRaw) ? typeRaw : 'all'
  const pageSize = 50

  function setFilter(key, value, fallback = '') {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (key !== 'page') next.delete('page')
        if (!value || value === fallback) next.delete(key)
        else next.set(key, value)
        return next
      },
      { replace: true },
    )
  }

  const term = search.trim().toLowerCase()
  const vehicleTerm = normalizeVehicleNumber(search)
  const matchesDate = makeDateMatcher(datePreset, dateFrom, dateTo)
  const filtered = customers.filter(
    (c) =>
      (!term ||
        c.fullName?.toLowerCase().includes(term) ||
        c.mobile?.includes(term) ||
        (vehicleTerm && c.vehicleNumber?.includes(vehicleTerm))) &&
      matchesDate(c) &&
      matchesArea(c, area) &&
      (vehicleType === 'all' || c.vehicleType === vehicleType),
  )
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize))
  const requestedPage = Number.parseInt(read('page', '1'), 10)
  const currentPage = Number.isInteger(requestedPage) ? Math.min(Math.max(requestedPage, 1), pageCount) : 1
  const visibleCustomers = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  const areaOptions = buildAreaOptions(customers)
  const hasFilters = term || datePreset !== 'all' || area !== 'all' || vehicleType !== 'all'

  function clearFilters() {
    setParams({}, { replace: true })
  }

  function setPage(page) {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (page === 1) next.delete('page')
        else next.set('page', String(page))
        return next
      },
      { replace: true },
    )
  }

  function navigateToPage(page) {
    setPage(page)
    requestAnimationFrame(() => {
      customerListRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }

  function editVehicleNumber(customer) {
    setEditingCustomer(customer)
    setVehicleNumber(customer.vehicleNumber || '')
    setEditError('')
  }

  async function saveVehicleNumber(event) {
    event.preventDefault()
    if (!isValidVehicleNumber(vehicleNumber)) {
      setEditError('Please enter the complete vehicle registration number (e.g. KA 19 AB 1234).')
      return
    }

    setSavingVehicleNumber(true)
    setEditError('')
    try {
      const before = formatVehicleNumber(editingCustomer.vehicleNumber)
      await updateCustomerVehicleNumber(shopIdOf(editingCustomer), editingCustomer.id, vehicleNumber)
      // Main Admin changes go into the audit trail (shop owners can't write to it)
      if (isAdminSite) {
        await logAction({
          action: 'customer.vehicleUpdate',
          targetType: 'customer',
          targetId: editingCustomer.id,
          targetName: editingCustomer.fullName,
          details: `${before} → ${formatVehicleNumber(vehicleNumber)}`,
        })
      }
      setEditingCustomer(null)
    } catch (err) {
      setEditError(friendlyError(err))
    } finally {
      setSavingVehicleNumber(false)
    }
  }

  function setEditedVehicleNumber(event) {
    const input = event.currentTarget
    const { value, cursor } = formatVehicleNumberInput(input.value, input.selectionStart ?? input.value.length)
    setVehicleNumber(value)
    requestAnimationFrame(() => {
      if (document.activeElement === input) input.setSelectionRange(cursor, cursor)
    })
  }

  return (
    <div
      ref={customerListRef}
      className={`card scroll-mt-20 overflow-hidden ${showSearch && filtered.length > pageSize ? 'pb-20' : ''}`}
    >
      {showSearch && (
        <div className="space-y-3 border-b border-slate-200 p-4">
          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-[1fr_auto_auto_auto]">
            {/* Search */}
            <div className="relative sm:col-span-3 lg:col-span-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                className="input pl-10"
                placeholder="Search by name, mobile or vehicle number"
                value={search}
                onChange={(e) => setFilter('q', e.target.value)}
              />
            </div>

            {/* Date filter */}
            <div className="relative">
              <Calendar className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <select
                className="input pl-10 lg:w-44"
                value={datePreset}
                onChange={(e) => setFilter('date', e.target.value, 'all')}
                aria-label="Filter by registration date"
              >
                {DATE_PRESETS.map((p) => (
                  <option key={p.value} value={p.value}>{p.label}</option>
                ))}
              </select>
            </div>

            {/* Vehicle area (RTO) filter */}
            <div className="relative">
              <MapPin className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <select
                className="input pl-10 lg:w-56"
                value={area}
                onChange={(e) => setFilter('area', e.target.value, 'all')}
                aria-label="Filter by vehicle area"
              >
                <option value="all">All vehicle areas</option>
                {areaOptions.map((s) => (
                  <optgroup key={s.stateCode} label={s.state}>
                    <option value={`state:${s.stateCode}`}>All of {s.state} ({s.count})</option>
                    {s.stateCode !== 'BH' && s.stateCode !== 'OTHER' &&
                      s.rtos.map((r) => (
                        <option key={r.rto} value={`rto:${r.rto}`}>{r.label} ({r.count})</option>
                      ))}
                  </optgroup>
                ))}
              </select>
            </div>

            {/* Vehicle type filter */}
            <div className="relative">
              <CarFront className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <select
                className="input pl-10 lg:w-40"
                value={vehicleType}
                onChange={(e) => setFilter('type', e.target.value, 'all')}
                aria-label="Filter by vehicle type"
              >
                <option value="all">All vehicles</option>
                <option value="Car">Cars only</option>
                <option value="Bike">Bikes only</option>
              </select>
            </div>
          </div>

          {/* Custom date range */}
          {datePreset === 'custom' && (
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label className="label" htmlFor="dateFrom">From</label>
                <input id="dateFrom" type="date" className="input" value={dateFrom} max={dateTo || undefined} onChange={(e) => setFilter('from', e.target.value)} />
              </div>
              <div>
                <label className="label" htmlFor="dateTo">To</label>
                <input id="dateTo" type="date" className="input" value={dateTo} min={dateFrom || undefined} onChange={(e) => setFilter('to', e.target.value)} />
              </div>
            </div>
          )}

          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-slate-500">
              Showing{' '}
              <span className="font-semibold text-navy-900">
                {filtered.length
                  ? `${(currentPage - 1) * pageSize + 1}–${Math.min(currentPage * pageSize, filtered.length)}`
                  : '0'}
              </span>{' '}
              of {filtered.length}
            </p>
            {hasFilters && (
              <button onClick={clearFilters} className="inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:underline">
                <X className="h-4 w-4" /> Clear filters
              </button>
            )}
          </div>
        </div>
      )}

      {error && <div className="p-4"><Alert>{error}</Alert></div>}

      {loading ? (
        <div className="flex justify-center p-12"><Spinner className="h-7 w-7" /></div>
      ) : filtered.length === 0 ? (
        <div className="p-12 text-center">
          <Users className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 font-medium text-slate-600">
            {customers.length === 0 ? 'No customers yet' : 'No customers match your filters'}
          </p>
          {customers.length === 0 && (
            <p className="mt-1 text-sm text-slate-400">Customers appear here as soon as they scan the QR code.</p>
          )}
        </div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs tracking-wider text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3 font-semibold">Customer</th>
                  <th className="px-5 py-3 font-semibold">Mobile</th>
                  <th className="px-5 py-3 font-semibold">Vehicle No.</th>
                  <th className="px-5 py-3 font-semibold">Type</th>
                  <th className="px-5 py-3 font-semibold">Registered</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleCustomers.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-navy-900 text-sm font-semibold text-white">
                          {c.fullName?.charAt(0).toUpperCase()}
                        </div>
                        <span className="font-medium text-navy-900">{c.fullName}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">{c.mobile}</td>
                    <td className="px-5 py-3.5">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="font-mono font-medium tracking-wide text-navy-900">{formatVehicleNumber(c.vehicleNumber)}</span>
                        {shopIdOf(c) && (
                          <button
                            type="button"
                            className="icon-btn h-7 w-7"
                            aria-label={`Edit vehicle number for ${c.fullName}`}
                            title="Edit vehicle number"
                            onClick={() => editVehicleNumber(c)}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </span>
                      <span className="block text-xs text-slate-400">{getVehicleArea(c.vehicleNumber).state}</span>
                    </td>
                    <td className="px-5 py-3.5"><VehicleBadge type={c.vehicleType} /></td>
                    <td className="px-5 py-3.5 text-slate-600">
                      {formatDate(c.createdAt)}
                      <span className="block text-xs text-slate-400">{formatTime(c.createdAt)}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <ul className="divide-y divide-slate-100 md:hidden">
            {visibleCustomers.map((c) => (
              <li key={c.id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-navy-900">{c.fullName}</p>
                    <p className="text-sm text-slate-500">{c.mobile}</p>
                  </div>
                  <VehicleBadge type={c.vehicleType} />
                </div>
                <div className="mt-2 flex items-center justify-between text-sm">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="font-mono font-medium text-navy-900">{formatVehicleNumber(c.vehicleNumber)}</span>
                    <span className="ml-2 text-xs text-slate-400">{getVehicleArea(c.vehicleNumber).label}</span>
                    {shopIdOf(c) && (
                      <button
                        type="button"
                        className="icon-btn h-7 w-7"
                        aria-label={`Edit vehicle number for ${c.fullName}`}
                        title="Edit vehicle number"
                        onClick={() => editVehicleNumber(c)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </span>
                  <span className="text-slate-400">{formatDate(c.createdAt)}</span>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      {/* Older customers live on the server; load them a page at a time */}
      {showSearch && !loading && (hasMore || loadingMore) && onLoadMore && (
        <div className="flex flex-col items-center gap-2 border-t border-slate-200 px-4 py-4 text-center">
          <p className="text-sm text-slate-500">
            Showing the newest <span className="font-semibold text-navy-900">{customers.length.toLocaleString('en-IN')}</span>
            {totalCount != null && <> of {totalCount.toLocaleString('en-IN')}</>} customers. Search and filters cover the loaded
            customers.
          </p>
          <button type="button" className="btn btn-secondary" onClick={onLoadMore} disabled={loadingMore}>
            {loadingMore ? <Spinner className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            {loadingMore ? 'Loading…' : 'Load older customers'}
          </button>
        </div>
      )}

      {showSearch && filtered.length > pageSize && createPortal(
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 shadow-lg backdrop-blur-md lg:left-[var(--sidebar-w,17rem)]">
          <div className="mx-auto flex max-w-7xl items-center gap-2 px-3 py-3 sm:px-6 lg:px-10">
            <button
              type="button"
              className="btn btn-secondary shrink-0 px-3 py-2"
              onClick={() => navigateToPage(currentPage - 1)}
              disabled={currentPage === 1}
              aria-label="Previous customer page"
            >
              <ChevronLeft className="h-4 w-4" /> Previous
            </button>
            <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto">
              {Array.from({ length: pageCount }, (_, index) => {
                const page = index + 1
                const firstCustomer = index * pageSize + 1
                const lastCustomer = Math.min(page * pageSize, filtered.length)
                const isCurrentPage = page === currentPage

                return (
                  <button
                    key={page}
                    type="button"
                    className={`shrink-0 rounded-lg px-2.5 py-2 text-sm font-medium transition ${
                      isCurrentPage ? 'bg-brand-600 text-white' : 'text-navy-700 hover:bg-brand-50'
                    }`}
                    onClick={() => navigateToPage(page)}
                    aria-label={`Show customers ${firstCustomer} through ${lastCustomer}`}
                    aria-current={isCurrentPage ? 'page' : undefined}
                  >
                    {firstCustomer}–{lastCustomer}
                  </button>
                )
              })}
            </div>
            <button
              type="button"
              className="btn btn-secondary shrink-0 px-3 py-2"
              onClick={() => navigateToPage(currentPage + 1)}
              disabled={currentPage === pageCount}
              aria-label="Next customer page"
            >
              Next <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>,
        document.body,
      )}

      {editingCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="editVehicleTitle">
          <form ref={editDialogRef} onSubmit={saveVehicleNumber} className="card max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto p-6 shadow-lift sm:p-7">
            <h2 id="editVehicleTitle" className="text-lg font-semibold text-navy-900">Edit vehicle number</h2>
            <p className="mt-1 text-sm text-slate-600">{editingCustomer.fullName}</p>
            <label className="label mt-5" htmlFor="editVehicleNumber">Vehicle registration number</label>
            <input
              id="editVehicleNumber"
              data-autofocus
              className="input font-mono tracking-wider uppercase"
              maxLength={15}
              autoCapitalize="characters"
              placeholder="KA-19-AB-1234"
              value={vehicleNumber}
              onChange={setEditedVehicleNumber}
              disabled={savingVehicleNumber}
            />
            <p className="mt-1 text-xs text-slate-400">Type the hyphens or leave them out; the number will be formatted automatically.</p>
            {editError && <div className="mt-3"><Alert>{editError}</Alert></div>}
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" className="btn btn-secondary" onClick={() => setEditingCustomer(null)} disabled={savingVehicleNumber}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={savingVehicleNumber}>
                {savingVehicleNumber && <Spinner className="h-4 w-4 text-white" />}
                Save
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
