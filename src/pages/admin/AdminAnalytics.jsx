// Analytics for the whole network (all shops).
// For one shop, open Shops → a shop → Analytics.
// Only the customers inside the chosen date range are downloaded (server-side filter).
import { useSearchParams } from 'react-router-dom'
import PageHeader from '../../components/ui/PageHeader'
import Alert from '../../components/ui/Alert'
import AnalyticsView from '../../components/AnalyticsView'
import { useShops } from '../../hooks/useShops'
import { useCustomersInRange } from '../../hooks/useCustomersInRange'
import { normalizeRange } from '../../utils/analyticsRange'

export default function AdminAnalytics() {
  const { shops, loading: shopsLoading, error: shopsError } = useShops()
  const [params] = useSearchParams()
  const range = normalizeRange(params.get('range'))
  const { customers, loading, error } = useCustomersInRange(shops, shopsLoading, range)

  return (
    <>
      <PageHeader
        breadcrumbs={[{ label: 'Overview', to: '/admin' }, { label: 'Analytics' }]}
        eyebrow="Insights"
        title="Analytics & reports"
        subtitle="Customer registrations across the whole network. For one shop, open Shops → a shop → Analytics."
      />
      <Alert>{shopsError}</Alert>
      <AnalyticsView customers={customers} loading={loading} error={error} shops={shops} fileLabel="washio360-all-shops" />
    </>
  )
}
