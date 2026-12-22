// Shop owner: add a customer by hand (/shop/customers/new).
// Shows the same form customers see after scanning the QR code, inside the dashboard.
import CustomerRegister from '../customer/CustomerRegister'
import { useAuth } from '../../context/AuthContext'

export default function ShopAddCustomer() {
  const { profile } = useAuth()
  return <CustomerRegister shopId={profile.shopId} embedded />
}
