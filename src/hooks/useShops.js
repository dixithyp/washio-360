import { useEffect, useState } from 'react'
import { listenToShop, listenToShops } from '../services/shopService'
import { friendlyError } from '../utils/helpers'

// Live list of all shops (Super Admin only).
export function useShops() {
  const [state, setState] = useState({ shops: [], loading: true, error: '' })

  useEffect(() => {
    return listenToShops(
      (shops) => setState({ shops, loading: false, error: '' }),
      (err) => setState({ shops: [], loading: false, error: friendlyError(err) }),
    )
  }, [])

  return state
}

// Live details of one shop.
// Results are tagged with the shopId they belong to, so switching shops
// never shows the previous shop's details while the new one loads.
export function useShop(shopId) {
  const [state, setState] = useState({ key: null, shop: null, loading: true, error: '' })

  useEffect(() => {
    if (!shopId) return
    return listenToShop(
      shopId,
      (shop) => setState({ key: shopId, shop, loading: false, error: '' }),
      (err) => setState({ key: shopId, shop: null, loading: false, error: friendlyError(err) }),
    )
  }, [shopId])

  if (!shopId) return { shop: null, loading: false, error: 'No shop is linked to this account.' }
  if (state.key !== shopId) return { shop: null, loading: true, error: '' }
  return { shop: state.shop, loading: state.loading, error: state.error }
}
