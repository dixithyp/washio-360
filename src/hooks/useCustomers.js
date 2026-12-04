import { useCallback, useEffect, useState } from 'react'
import { listenToCustomers } from '../services/customerService'
import { friendlyError } from '../utils/helpers'

// Live list of one shop's NEWEST customers, a page at a time.
// Returns { customers, loading, error, hasMore, loadMore, loadingMore }.
// Results are tagged with the shopId they belong to, so switching shops never shows
// the previous shop's customers.
export function useCustomers(shopId, pageSize = 200) {
  const [max, setMax] = useState({ shopId, value: pageSize })
  const currentMax = max.shopId === shopId ? max.value : pageSize
  const [state, setState] = useState({ key: null, max: 0, customers: [], hasMore: false, loading: true, error: '' })

  useEffect(() => {
    if (!shopId) return
    return listenToCustomers(
      shopId,
      (customers, { hasMore }) =>
        setState({ key: shopId, max: currentMax, customers, hasMore, loading: false, error: '' }),
      (err) =>
        setState({ key: shopId, max: currentMax, customers: [], hasMore: false, loading: false, error: friendlyError(err) }),
      currentMax,
    )
  }, [shopId, currentMax])

  const loadMore = useCallback(() => {
    setMax((m) => ({ shopId, value: (m.shopId === shopId ? m.value : pageSize) + pageSize }))
  }, [shopId, pageSize])

  if (!shopId) {
    return { customers: [], loading: false, error: 'No shop is linked to this account.', hasMore: false, loadMore, loadingMore: false }
  }
  if (state.key !== shopId) {
    return { customers: [], loading: true, error: '', hasMore: false, loadMore, loadingMore: false }
  }
  return {
    customers: state.customers,
    loading: state.loading,
    error: state.error,
    hasMore: state.hasMore,
    loadMore,
    // keep showing the current page while the bigger one loads
    loadingMore: state.max < currentMax,
  }
}
