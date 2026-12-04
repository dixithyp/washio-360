// Shop → Customers tab: this shop's customers with search, filters and pagination.
import { useOutletContext } from 'react-router-dom'
import CustomerTable from '../../components/CustomerTable'

export default function ShopCustomersTab() {
  const { shop, customers, stats } = useOutletContext()
  return (
    <CustomerTable
      {...customers}
      shopId={shop.id}
      onLoadMore={customers.loadMore}
      totalCount={stats.stats?.total}
    />
  )
}
