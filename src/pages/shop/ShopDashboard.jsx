import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Bike, CalendarCheck, Car, Eye, ListOrdered, Pencil, QrCode, Trash2, UserPlus, Users } from 'lucide-react'
import PageHeader from '../../components/ui/PageHeader'
import StatCard from '../../components/ui/StatCard'
import DropIcon from '../../components/ui/DropIcon'
import { Spinner } from '../../components/ui/Loader'
import Alert from '../../components/ui/Alert'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import { useContextMenu } from '../../components/ui/ActionMenu'
import { deleteCustomerAndLog } from '../../services/customerActions'
import WeeklyChart from '../../components/WeeklyChart'
import { useAuth } from '../../context/AuthContext'
import { useShop } from '../../hooks/useShops'
import { useCustomers } from '../../hooks/useCustomers'
import { useCustomerStats } from '../../hooks/useCustomerStats'
import { useDailyCounts } from '../../hooks/useDailyCounts'
import { useRowClicks } from '../../hooks/useRowClicks'
import { formatDay, formatTime, formatVehicleNumber, friendlyError } from '../../utils/helpers'

// Compact list of the newest registrations (right-hand card)
// Click a customer to view, double-click to edit, right-click (or long-press) for View / Edit / Delete.
function LatestList({ shopId, customers, loading, error }) {
  const navigate = useNavigate()
  const { openMenu, menu } = useContextMenu()
  const rowClicks = useRowClicks()
  const [toDelete, setToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const open = (c, edit) => navigate(`/shop/customers/${c.id}${edit ? '?mode=edit' : ''}`)
  const menuFor = (c) => [
    { label: 'View', icon: Eye, onClick: () => open(c) },
    { label: 'Edit', icon: Pencil, onClick: () => open(c, true) },
    { label: 'Delete', icon: Trash2, danger: true, onClick: () => setToDelete(c) },
  ]

  async function confirmDelete() {
    setDeleting(true)
    setDeleteError('')
    try {
      await deleteCustomerAndLog(shopId, toDelete, false) // the list updates by itself
    } catch (err) {
      setDeleteError(friendlyError(err))
    }
    setDeleting(false)
    setToDelete(null)
  }

  return (
    <div className="card flex flex-col overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3.5 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="hidden sm:inline-flex">
            <DropIcon icon={ListOrdered} size="sm" />
          </span>
          <div className="min-w-0">
            <h2 className="text-base font-bold">Latest registrations</h2>
            <p className="hidden text-sm text-slate-500 sm:block">Newest customers first</p>
          </div>
        </div>
        <Link to="/shop/customers" className="btn btn-ghost shrink-0 px-2.5 py-2 text-sm">
          View all <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {deleteError && <div className="px-4 pt-4 sm:px-5"><Alert>{deleteError}</Alert></div>}
      {error ? (
        <div className="p-4 sm:p-6"><Alert>{error}</Alert></div>
      ) : loading ? (
        <div className="flex flex-1 items-center justify-center p-10"><Spinner className="h-6 w-6" /></div>
      ) : customers.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center p-10 text-center">
          <Users className="h-9 w-9 text-slate-300" />
          <p className="mt-3 text-sm font-medium text-slate-600">No customers yet</p>
          <p className="mt-1 text-sm text-slate-400">They appear here as soon as someone scans your QR code.</p>
        </div>
      ) : (
        <ul className="divide-y divide-line">
          {customers.map((c) => {
            const isCar = c.vehicleType === 'Car'
            const TypeIcon = isCar ? Car : Bike
            return (
              <li
                key={c.id}
                className="flex cursor-pointer touch-manipulation items-center gap-3 px-4 py-2.5 outline-none select-none hover:bg-brand-50/50 focus-visible:bg-brand-50 sm:px-5"
                tabIndex={0}
                role="button"
                title="Click to view · double-click to edit · right-click for actions"
                aria-label={`${c.fullName}. Press Enter to view.`}
                {...rowClicks({ onView: () => open(c), onEdit: () => open(c, true) })}
                onContextMenu={(e) => openMenu(e, menuFor(c))}
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-navy-900 font-display text-sm font-bold text-white">
                  {c.fullName?.charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-navy-900">{c.fullName}</p>
                  <p className="truncate font-mono text-xs tracking-wide text-slate-500">{formatVehicleNumber(c.vehicleNumber)}</p>
                </div>
                <div className="shrink-0 text-right">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      isCar ? 'bg-brand-50 text-brand-700' : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    <TypeIcon className="h-3 w-3" /> {c.vehicleType}
                  </span>
                  <p className="mt-1 text-[11px] text-slate-400">
                    {['Today', 'Yesterday'].includes(formatDay(c.createdAt)) ? `${formatDay(c.createdAt)}, ${formatTime(c.createdAt)}` : formatDay(c.createdAt)}
                  </p>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {menu}
      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete customer?"
        message={toDelete ? `${toDelete.fullName} (${formatVehicleNumber(toDelete.vehicleNumber)}) will be permanently deleted. This cannot be undone.` : ''}
        confirmLabel="Delete customer"
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  )
}

export default function ShopDashboard() {
  const { profile } = useAuth()
  const { shop } = useShop(profile.shopId)
  // Only the 5 newest customers are downloaded; totals and daily numbers are counted on the server
  const { customers, loading, error } = useCustomers(profile.shopId, 5)
  const refreshKey = `${customers[0]?.id}|${customers.length}`
  const stats = useCustomerStats(profile.shopId, refreshKey)
  const daily = useDailyCounts(profile.shopId, 7, refreshKey)
  const show = (key) => (stats.loading ? '…' : stats.stats ? stats.stats[key].toLocaleString('en-IN') : '—')

  return (
    <>
      <PageHeader
        title={shop ? `Welcome, ${shop.name}` : 'Dashboard'}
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
        <StatCard to="/shop/customers?date=today" icon={CalendarCheck} label="Registered today" value={show('today')} tone="green" size="sm" />
        <StatCard to="/shop/customers?type=Car" icon={Car} label="Cars" value={show('cars')} size="sm" />
        <StatCard to="/shop/customers?type=Bike" icon={Bike} label="Bikes" value={show('bikes')} tone="amber" size="sm" />
      </div>
      {stats.error && <div className="mt-4"><Alert>{stats.error}</Alert></div>}

      {/* Graph (left) + latest registrations list (right) */}
      <div className="mt-5 grid items-stretch gap-4 md:grid-cols-2 lg:gap-5">
        <WeeklyChart days={daily.days} loading={daily.loading} error={daily.error} />
        <LatestList shopId={profile.shopId} customers={customers} loading={loading} error={error} />
      </div>
    </>
  )
}
