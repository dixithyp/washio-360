// Shop → Customers tab: this shop's customers, 50 at a time, with search, filters and sorting.
import { useOutletContext } from 'react-router-dom'
import CustomerTable from '../../components/CustomerTable'

export default function ShopCustomersTab() {
  const { shop } = useOutletContext()
  return <CustomerTable shopId={shop.id} detailPath={`/admin/shops/${shop.id}/customers`} />
}
