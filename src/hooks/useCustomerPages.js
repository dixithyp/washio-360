import { useCallback, useEffect, useState } from 'react'
import { CUSTOMER_PAGE_SIZE, countCustomerMatches, fetchCustomerPage } from '../services/customerService'
import { friendlyError } from '../utils/helpers'

// Customer list loaded from Firestore 50 at a time (saves Firestore reads = saves money).
// filters: { search, datePreset, dateFrom, dateTo, area, vehicleType, sort }
//   - Changing a filter downloads the first 50 matching customers (plus a cheap server-side count).
//   - loadMore() downloads only the NEXT 50 — customers already on screen are never fetched again.
//   - Search text waits until typing pauses, so each key press doesn't cost a query.
// Returns { customers, total, loading, loadingMore, error, hasMore, loadMore, refresh, removeLocal, replaceLocal, searching }
export function useCustomerPages(shopId, filters, { searchDelay = 450 } = {}) {
  const [search, setSearch] = useState(filters.search || '')
  useEffect(() => {
    const t = setTimeout(() => setSearch(filters.search || ''), filters.search ? searchDelay : 0)
    return () => clearTimeout(t)
  }, [filters.search, searchDelay])

  const key = JSON.stringify([
    shopId,
    {
      search,
      datePreset: filters.datePreset,
      dateFrom: filters.dateFrom,
      dateTo: filters.dateTo,
      area: filters.area,
      vehicleType: filters.vehicleType,
      sort: filters.sort,
    },
  ])
  const [reloadTick, setReloadTick] = useState(0)
  const loadId = `${key}#${reloadTick}`

  // state.loadId says which filters + reload the data belongs to
  const [state, setState] = useState({
    loadId: null,
    customers: [],
    cursor: null,
    hasMore: false,
    loadingMore: false,
    error: '',
    total: null,
  })

  useEffect(() => {
    if (!shopId) return
    let cancelled = false
    const filtersNow = JSON.parse(key)[1]
    fetchCustomerPage(shopId, filtersNow)
      .then(({ customers, cursor, hasMore }) => {
        if (cancelled) return
        setState((s) => ({ ...s, loadId, customers, cursor, hasMore, loadingMore: false, error: '' }))
      })
      .catch((err) => {
        if (cancelled) return
        setState((s) => ({ ...s, loadId, customers: [], cursor: null, hasMore: false, loadingMore: false, error: friendlyError(err) }))
      })
    countCustomerMatches(shopId, filtersNow)
      .then((total) => !cancelled && setState((s) => ({ ...s, totalFor: loadId, total })))
      .catch(() => !cancelled && setState((s) => ({ ...s, totalFor: loadId, total: null })))
    return () => {
      cancelled = true
    }
  }, [shopId, key, loadId])

  const ready = state.loadId === loadId

  const loadMore = useCallback(() => {
    if (!ready || !state.hasMore || state.loadingMore) return
    const requestId = loadId
    setState((s) => ({ ...s, loadingMore: true }))
    fetchCustomerPage(shopId, JSON.parse(key)[1], state.cursor)
      .then(({ customers, cursor, hasMore }) => {
        setState((s) => {
          if (s.loadId !== requestId) return s // filters changed meanwhile
          const seen = new Set(s.customers.map((c) => c.id))
          return { ...s, customers: [...s.customers, ...customers.filter((c) => !seen.has(c.id))], cursor, hasMore, loadingMore: false }
        })
      })
      .catch((err) => {
        setState((s) => (s.loadId !== requestId ? s : { ...s, loadingMore: false, error: friendlyError(err) }))
      })
  }, [ready, state.hasMore, state.loadingMore, state.cursor, loadId, shopId, key])

  const refresh = useCallback(() => setReloadTick((t) => t + 1), [])

  // Keep the list in step after an edit or delete, without downloading it again
  const removeLocal = useCallback((id) => {
    setState((s) => ({
      ...s,
      customers: s.customers.filter((c) => c.id !== id),
      total: s.total != null ? Math.max(0, s.total - 1) : s.total,
    }))
  }, [])
  const replaceLocal = useCallback((customer) => {
    setState((s) => ({ ...s, customers: s.customers.map((c) => (c.id === customer.id ? { ...c, ...customer } : c)) }))
  }, [])

  const common = { loadMore, refresh, removeLocal, replaceLocal, pageSize: CUSTOMER_PAGE_SIZE }
  if (!shopId) {
    return { ...common, customers: [], total: 0, loading: false, loadingMore: false, error: 'No shop is linked to this account.', hasMore: false, searching: false }
  }
  return {
    ...common,
    customers: ready ? state.customers : [],
    total: state.totalFor === loadId ? state.total : null,
    loading: !ready,
    loadingMore: ready && state.loadingMore,
    error: ready ? state.error : '',
    hasMore: ready && state.hasMore,
    // true while the typed search hasn't been sent yet
    searching: (filters.search || '') !== search,
  }
}
