import { Link } from 'react-router-dom'
import { Bike, CalendarCheck, Car, QrCode, Users } from 'lucide-react'
import PageHeader from '../../components/ui/PageHeader'
import StatCard from '../../components/ui/StatCard'
import CustomerTable from '../../components/CustomerTable'
import { useAuth } from '../../context/AuthContext'
import { useShop } from '../../hooks/useShops'
import { useCustomers } from '../../hooks/useCustomers'
import { useCustomerStats } from '../../hooks/useCustomerStats'
import Alert from '../../components/ui/Alert'

export default function ShopDashboard() {
  const { profile } = useAuth()
  const { shop } = useShop(profile.shopId)
  // Only the 5 newest customers are downloaded; the totals are counted on the server
  const { customers, loading, error } = useCustomers(profile.shopId, 5)
  const stats = useCustomerStats(profile.shopId, `${customers[0]?.id}|${customers.length}`)
  const show = (key) => (stats.loading ? '…' : stats.stats ? stats.stats[key].toLocaleString('en-IN') : '—')

  return (
    <>
      <PageHeader
        title={shop ? `Welcome, ${shop.name}` : 'Dashboard'}
        subtitle="New customers appear here instantly after scanning your QR code."
        actions={
          <Link to="/shop/qr" className="btn btn-primary">
            <QrCode className="h-4 w-4" /> My QR code
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* Each box opens the customer list with the matching filter */}
        <StatCard to="/shop/customers" icon={Users} label="Total customers" value={show('total')} tone="navy" />
        <StatCard to="/shop/customers?date=today" icon={CalendarCheck} label="Registered today" value={show('today')} tone="green" />
        <StatCard to="/shop/customers?type=Car" icon={Car} label="Cars" value={show('cars')} />
        <StatCard to="/shop/customers?type=Bike" icon={Bike} label="Bikes" value={show('bikes')} tone="amber" />
      </div>
      {stats.error && <div className="mt-4"><Alert>{stats.error}</Alert></div>}

      <div className="mt-8 mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-navy-900">Latest registrations</h2>
        <Link to="/shop/customers" className="text-sm font-medium text-brand-600 hover:underline">View all customers</Link>
      </div>
      <CustomerTable customers={customers} loading={loading} error={error} showSearch={false} shopId={profile.shopId} />
    </>
  )
}
