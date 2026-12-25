import { Link } from 'react-router-dom'
import { Bike, CalendarCheck, Car, QrCode, UserPlus, Users } from 'lucide-react'
import PageHeader from '../../components/ui/PageHeader'
import StatCard from '../../components/ui/StatCard'
import Alert from '../../components/ui/Alert'
import WeeklyChart from '../../components/WeeklyChart'
import { useAuth } from '../../context/AuthContext'
import { useCustomers } from '../../hooks/useCustomers'
import { useCustomerStats } from '../../hooks/useCustomerStats'
import { useDailyCounts } from '../../hooks/useDailyCounts'
import { usePageTitle } from '../../hooks/usePageTitle'

export default function ShopDashboard() {
  const { profile } = useAuth()
  usePageTitle('Dashboard')
  // Watches only the newest customer (1 document) so the numbers refresh when someone registers
  const { customers, error } = useCustomers(profile.shopId, 1)
  const refreshKey = customers[0]?.id
  const stats = useCustomerStats(profile.shopId, refreshKey)
  const daily = useDailyCounts(profile.shopId, 7, refreshKey)
  const show = (key) => (stats.loading ? '…' : stats.stats ? stats.stats[key].toLocaleString('en-IN') : '—')
  // Today's number is the chart's last bar, so it needs no count query of its own
  const today = daily.loading ? '…' : daily.days.length ? daily.days[daily.days.length - 1].count.toLocaleString('en-IN') : '—'

  return (
    <>
      <PageHeader
        title={<span className="sr-only">Dashboard</span>}
        actions={
          <>
            <Link to="/shop/customers/new" className="btn btn-secondary">
              <UserPlus className="h-4 w-4" /> Add customer
            </Link>
            <Link to="/shop/qr" className="btn btn-primary">
              <QrCode className="h-4 w-4" /> My QR code
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {/* Each box opens the customer list with the matching filter */}
        <StatCard to="/shop/customers" icon={Users} label="Total customers" value={show('total')} tone="navy" size="sm" />
        <StatCard to="/shop/customers?date=today" icon={CalendarCheck} label="Registered today" value={today} tone="green" size="sm" />
        <StatCard to="/shop/customers?type=Car" icon={Car} label="Cars" value={show('cars')} size="sm" />
        <StatCard to="/shop/customers?type=Bike" icon={Bike} label="Bikes" value={show('bikes')} tone="amber" size="sm" />
      </div>
      {(stats.error || error) && <div className="mt-4"><Alert>{stats.error || error}</Alert></div>}

      <div className="mt-5">
        <WeeklyChart days={daily.days} loading={daily.loading} error={daily.error} />
      </div>
    </>
  )
}
