import { useEffect, useState } from 'react'
import { getCustomerStats } from '../services/customerService'
import { friendlyError } from '../utils/helpers'

// Server-side totals for one shop: { stats: { total, today, cars, bikes } | null, loading, error }.
// `refreshKey` should change when the live list changes (e.g. the newest customer's id), so the
// totals update when someone registers. A failed count shows an error, never a fake 0.
export function useCustomerStats(shopId, refreshKey) {
  const [state, setState] = useState({ key: null, stats: null, loading: true, error: '' })

  useEffect(() => {
    if (!shopId) return
    let cancelled = false
    getCustomerStats(shopId)
      .then((stats) => !cancelled && setState({ key: shopId, stats, loading: false, error: '' }))
      .catch(
        (err) =>
          !cancelled &&
          setState({ key: shopId, stats: null, loading: false, error: `Totals couldn't be loaded: ${friendlyError(err)}` }),
      )
    return () => {
      cancelled = true
    }
  }, [shopId, refreshKey])

  if (!shopId) return { stats: null, loading: false, error: '' }
  if (state.key !== shopId) return { stats: null, loading: true, error: '' }
  return state
}
