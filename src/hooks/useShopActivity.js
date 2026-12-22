import { useEffect, useState } from 'react'
import { countCustomersSince } from '../services/shopService'

// How many customers each shop registered in the last `days` days (default 30).
// One small server-side count query per shop; no customer documents are downloaded.
// Returns { recent: { [shopId]: number }, ready, error }.
// A shop whose count failed is left out of `recent` (shown as "—", never as 0).
export function useShopActivity(shops, shopsLoading, days = 30) {
  const [state, setState] = useState({ recent: {}, ready: false, error: '' })
  const key = shops.map((s) => s.id).join(',')

  useEffect(() => {
    if (shopsLoading) return
    let cancelled = false
    const since = new Date()
    since.setHours(0, 0, 0, 0)
    since.setDate(since.getDate() - (days - 1))
    Promise.allSettled(shops.map((s) => countCustomersSince(s.id, since).then((n) => [s.id, n]))).then((results) => {
      if (cancelled) return
      const ok = results.filter((r) => r.status === 'fulfilled').map((r) => r.value)
      const failed = results.length - ok.length
      setState({
        recent: Object.fromEntries(ok),
        ready: true,
        error: failed ? `Recent sign-ups couldn't be loaded for ${failed} shop${failed > 1 ? 's' : ''}.` : '',
      })
    })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, shopsLoading, days])

  return state
}
