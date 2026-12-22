// Main Admin: one customer of a shop (view / edit / delete). Changes go into the audit trail.
import { useOutletContext } from 'react-router-dom'
import CustomerDetails from '../../components/CustomerDetails'

export default function ShopCustomerDetailsTab() {
  const { shop } = useOutletContext()
  return <CustomerDetails shopId={shop.id} listPath={`/admin/shops/${shop.id}/customers`} />
}
