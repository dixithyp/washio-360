import { useEffect, useState } from 'react'
import { fetchCustomersSince } from '../services/customerService'
import { fetchStartFor } from '../utils/analyticsRange'
import { friendlyError } from '../utils/helpers'

// One-time download of the customers needed for an analytics date range, from one or more shops.
// shops: [{ id, name, active }]. Each customer gets shopId / shopName attached.
// Only the chosen range (plus the previous period, for trends) is downloaded — not every customer.
export function useCustomersInRange(shops, shopsLoading, range) {
  const [state, setState] = useState({ key: null, customers: [], loading: true, error: '' })
  const key = `${range}|${shops.map((s) => `${s.id}:${s.name}`).join(',')}`

  useEffect(() => {
    if (shopsLoading) return
    let cancelled = false
    const since = fetchStartFor(range)
    Promise.all(
      shops.map((s) =>
        fetchCustomersSince(s.id, since).then((list) => list.map((c) => ({ ...c, shopId: s.id, shopName: s.name }))),
      ),
    )
      .then((lists) => {
        if (cancelled) return
        const customers = lists.flat().sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0))
        setState({ key, customers, loading: false, error: '' })
      })
      .catch((err) => !cancelled && setState({ key, customers: [], loading: false, error: friendlyError(err) }))
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, shopsLoading])

  if (shopsLoading || state.key !== key) return { customers: [], loading: true, error: '' }
  return state
}
