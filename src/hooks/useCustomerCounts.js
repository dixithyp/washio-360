import { useEffect, useState } from 'react'
import { countCustomers } from '../services/shopService'

// Counts customers of every shop (one small server-side count query per shop).
// Returns { counts: { [shopId]: number }, total, ready, error }.
// A shop whose count failed is left out of `counts` (shown as "—", never as 0).
export function useCustomerCounts(shops, shopsLoading) {
  const [state, setState] = useState({ counts: {}, total: 0, ready: false, error: '' })
  const key = shops.map((s) => s.id).join(',')

  useEffect(() => {
    if (shopsLoading) return
    let cancelled = false
    Promise.allSettled(shops.map((s) => countCustomers(s.id).then((n) => [s.id, n]))).then((results) => {
      if (cancelled) return
      const ok = results.filter((r) => r.status === 'fulfilled').map((r) => r.value)
      const failed = results.length - ok.length
      setState({
        counts: Object.fromEntries(ok),
        total: ok.reduce((sum, [, n]) => sum + n, 0),
        ready: true,
        error: failed ? `Customer counts couldn't be loaded for ${failed} shop${failed > 1 ? 's' : ''}.` : '',
      })
    })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, shopsLoading])

  return state
}
