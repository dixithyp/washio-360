import PageHeader from '../../components/ui/PageHeader'
import CustomerTable from '../../components/CustomerTable'
import { useAuth } from '../../context/AuthContext'
import { useCustomers } from '../../hooks/useCustomers'
import { useCustomerStats } from '../../hooks/useCustomerStats'

export default function ShopCustomers() {
  const { profile } = useAuth()
  const customers = useCustomers(profile.shopId) // newest 200, "Load older" for more
  const { stats } = useCustomerStats(profile.shopId, `${customers.customers[0]?.id}|${customers.customers.length}`)
  const total = stats ? stats.total.toLocaleString('en-IN') : customers.loading ? '…' : '—'

  return (
    <>
      <PageHeader
        title="Customers"
        subtitle={`${total} registered customers. Search by name, mobile or vehicle number.`}
      />
      <CustomerTable {...customers} shopId={profile.shopId} onLoadMore={customers.loadMore} totalCount={stats?.total} />
    </>
  )
}
