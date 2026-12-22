import { Link } from 'react-router-dom'
import { UserPlus } from 'lucide-react'
import PageHeader from '../../components/ui/PageHeader'
import CustomerTable from '../../components/CustomerTable'
import { useAuth } from '../../context/AuthContext'
import { useShop } from '../../hooks/useShops'

// Loads 50 customers at a time (see CustomerTable / useCustomerPages).
// "Export CSV" downloads every customer matching the current search and filters.
export default function ShopCustomers() {
  const { profile } = useAuth()
  const { shop } = useShop(profile.shopId)
  const exportName = (shop?.name || 'washio360').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase()

  return (
    <>
      <PageHeader
        title="Customers"
        actions={
          <Link to="/shop/customers/new" className="btn btn-primary">
            <UserPlus className="h-4 w-4" /> Add customer
          </Link>
        }
      />
      <CustomerTable shopId={profile.shopId} detailPath="/shop/customers" exportName={exportName || 'washio360'} />
    </>
  )
}
