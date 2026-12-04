// Shop → Analytics tab: registration analytics for this one shop.
// Only the customers inside the chosen date range are downloaded (server-side filter).
import { useMemo } from 'react'
import { useOutletContext, useSearchParams } from 'react-router-dom'
import AnalyticsView from '../../components/AnalyticsView'
import { useCustomersInRange } from '../../hooks/useCustomersInRange'
import { normalizeRange } from '../../utils/analyticsRange'

export default function ShopAnalyticsTab() {
  const { shop } = useOutletContext()
  const [params] = useSearchParams()
  const range = normalizeRange(params.get('range'))
  const shops = useMemo(() => [{ id: shop.id, name: shop.name, active: shop.active }], [shop.id, shop.name, shop.active])
  const { customers, loading, error } = useCustomersInRange(shops, false, range)
  const fileLabel = `washio360-${shop.name.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}`

  return <AnalyticsView customers={customers} loading={loading} error={error} fileLabel={fileLabel} />
}
