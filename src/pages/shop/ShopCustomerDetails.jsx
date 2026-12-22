// Shop owner: one customer's details (view / edit / delete)
import CustomerDetails from '../../components/CustomerDetails'
import { useAuth } from '../../context/AuthContext'

export default function ShopCustomerDetails() {
  const { profile } = useAuth()
  return (
    <CustomerDetails
      shopId={profile.shopId}
      listPath="/shop/customers"
      breadcrumbs={[{ label: 'Customers', to: '/shop/customers' }]}
    />
  )
}
