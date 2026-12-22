import { useEffect, useState } from 'react'
import { getDailyCounts } from '../services/customerService'
import { friendlyError } from '../utils/helpers'

// New customers per day for one shop: { days: [{ date, count }], loading, error }.
// `refreshKey` should change when someone registers, so the chart updates.
// A failed count shows an error, never fake zeros.
export function useDailyCounts(shopId, days = 7, refreshKey) {
  const [state, setState] = useState({ key: null, days: [], loading: true, error: '' })

  useEffect(() => {
    if (!shopId) return
    let cancelled = false
    getDailyCounts(shopId, days)
      .then((result) => !cancelled && setState({ key: shopId, days: result, loading: false, error: '' }))
      .catch(
        (err) =>
          !cancelled &&
          setState({ key: shopId, days: [], loading: false, error: `The chart couldn't be loaded: ${friendlyError(err)}` }),
      )
    return () => {
      cancelled = true
    }
  }, [shopId, days, refreshKey])

  if (!shopId) return { days: [], loading: false, error: '' }
  if (state.key !== shopId) return { days: [], loading: true, error: '' }
  return state
}
