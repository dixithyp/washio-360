import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Eye, Pencil, Plus, Search, Store, Trash2 } from 'lucide-react'
import PageHeader from '../../components/ui/PageHeader'
import { Spinner } from '../../components/ui/Loader'
import Alert from '../../components/ui/Alert'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import StatusBadge from '../../components/ui/StatusBadge'
import Avatar from '../../components/ui/Avatar'
import EmptyState from '../../components/ui/EmptyState'
import SegmentedControl from '../../components/ui/SegmentedControl'
import { useShops } from '../../hooks/useShops'
import { useCustomerCounts } from '../../hooks/useCustomerCounts'
import { deleteShop } from '../../services/shopService'
import { formatDate, friendlyError } from '../../utils/helpers'

export default function ShopsList() {
  const { shops, loading, error } = useShops()
  const { counts, ready, error: countsError } = useCustomerCounts(shops, loading)
  const [search, setSearch] = useState('')
  const [toDelete, setToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [message, setMessage] = useState({ type: 'error', text: '' })

  // ?status=active | inactive (the dashboard links here)
  const [params, setParams] = useSearchParams()
  const status = ['active', 'inactive'].includes(params.get('status')) ? params.get('status') : 'all'

  const term = search.trim().toLowerCase()
  const filtered = shops.filter(
    (s) =>
      (status === 'all' || (status === 'active' ? s.active : !s.active)) &&
      (!term ||
        s.name.toLowerCase().includes(term) ||
        s.ownerName.toLowerCase().includes(term) ||
        s.adminEmail.includes(term) ||
        s.phone.includes(term)),
  )

  const activeCount = shops.filter((s) => s.active).length

  async function confirmDelete() {
    setDeleting(true)
    try {
      const { loginDeleted } = await deleteShop(toDelete)
      setMessage({
        type: 'success',
        text: loginDeleted
          ? `"${toDelete.name}", its customers and its owner's login were deleted.`
          : `"${toDelete.name}" was deleted. Also remove ${toDelete.adminEmail} in Firebase Console > Authentication.`,
      })
    } catch (err) {
      setMessage({
        type: 'error',
        text: `${friendlyError(err)} The shop was not fully deleted; you can safely try deleting it again.`,
      })
    }
    setDeleting(false)
    setToDelete(null)
  }

  return (
    <>
      <PageHeader
        breadcrumbs={[{ label: 'Overview', to: '/admin' }, { label: 'Shops' }]}
        eyebrow="Shop management"
        title="Washing shops"
        subtitle="Add, edit and manage every shop on Washio 360."
        actions={
          <Link to="/admin/shops/new" className="btn btn-primary px-5">
            <Plus className="h-4 w-4" /> Add new shop
          </Link>
        }
      />

      {(error || countsError || message.text) && (
        <div className="mb-6 space-y-3">
          <Alert>{error}</Alert>
          <Alert>{countsError}</Alert>
          <Alert type={message.type}>{message.text}</Alert>
        </div>
      )}

      <div className="card overflow-hidden">
        {/* Toolbar */}
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:p-5 lg:flex-row lg:items-center">
          <div className="relative flex-1 lg:max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              className="input pl-10"
              placeholder="Search by shop, owner, email or phone"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <SegmentedControl
            label="Filter by status"
            value={status}
            onChange={(v) => setParams(v === 'all' ? {} : { status: v }, { replace: true })}
            options={[
              { value: 'all', label: 'All', count: shops.length },
              { value: 'active', label: 'Active', count: activeCount },
              { value: 'inactive', label: 'Inactive', count: shops.length - activeCount },
            ]}
          />
          <p className="text-sm text-slate-500 lg:ml-auto">
            Showing <span className="font-semibold text-navy-900">{filtered.length}</span> of {shops.length}
          </p>
        </div>

        {loading ? (
          <div className="flex justify-center p-12"><Spinner className="h-7 w-7" /></div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Store}
            title={shops.length === 0 ? 'No shops yet' : 'No shops match your filters'}
            text={shops.length === 0 ? 'Add your first washing shop to get started.' : 'Try a different search or status.'}
            action={
              shops.length === 0 && (
                <Link to="/admin/shops/new" className="btn btn-primary">
                  <Plus className="h-4 w-4" /> Add new shop
                </Link>
              )
            }
          />
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto xl:block">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="bg-surface/60 text-xs tracking-wider text-slate-400 uppercase">
                    <th className="px-6 py-3 font-semibold">Shop</th>
                    <th className="px-4 py-3 font-semibold">Contact</th>
                    <th className="px-4 py-3 font-semibold">Admin login</th>
                    <th className="px-4 py-3 text-right font-semibold">Customers</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Added</th>
                    <th className="px-6 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {filtered.map((shop) => (
                    <tr key={shop.id} className="group transition-colors hover:bg-brand-50/50">
                      <td className="px-6 py-4">
                        <Link to={`/admin/shops/${shop.id}`} className="flex items-center gap-3">
                          <Avatar name={shop.name} size="sm" />
                          <span className="min-w-0">
                            <span className="block font-semibold text-navy-900 group-hover:text-brand-700">{shop.name}</span>
                            <span className="block text-xs text-slate-500">{shop.ownerName}</span>
                          </span>
                        </Link>
                      </td>
                      <td className="px-4 py-4 text-slate-600 tabular-nums">{shop.phone}</td>
                      <td className="px-4 py-4 text-slate-600">{shop.adminEmail}</td>
                      <td className="px-4 py-4 text-right font-display font-semibold text-navy-900 tabular-nums">
                        {ready ? (counts[shop.id] ?? '—') : '…'}
                      </td>
                      <td className="px-4 py-4"><StatusBadge active={shop.active} /></td>
                      <td className="px-4 py-4 text-slate-500">{formatDate(shop.createdAt)}</td>
                      <td className="px-6 py-4">
                        <div className="flex justify-end gap-1">
                          <Link to={`/admin/shops/${shop.id}`} className="icon-btn" title="View shop and QR code" aria-label={`View ${shop.name}`}>
                            <Eye className="h-4 w-4" />
                          </Link>
                          <Link to={`/admin/shops/${shop.id}/edit`} className="icon-btn" title="Edit shop" aria-label={`Edit ${shop.name}`}>
                            <Pencil className="h-4 w-4" />
                          </Link>
                          <button
                            onClick={() => setToDelete(shop)}
                            className="icon-btn hover:bg-red-50 hover:text-red-600"
                            title="Delete shop"
                            aria-label={`Delete ${shop.name}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile / tablet cards */}
            <ul className="divide-y divide-line xl:hidden">
              {filtered.map((shop) => (
                <li key={shop.id} className="p-4 sm:p-5">
                  <div className="flex items-start gap-3">
                    <Avatar name={shop.name} size="md" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <Link to={`/admin/shops/${shop.id}`} className="truncate font-semibold text-navy-900">{shop.name}</Link>
                        <StatusBadge active={shop.active} />
                      </div>
                      <p className="text-sm text-slate-500">{shop.ownerName} · {shop.phone}</p>
                      <p className="mt-1 text-xs text-slate-400">
                        {ready ? `${counts[shop.id] ?? '—'} customers` : '…'} · Added {formatDate(shop.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 flex gap-2 sm:pl-14">
                    <Link to={`/admin/shops/${shop.id}`} className="btn btn-secondary min-w-0 flex-1 px-3 py-2">
                      <Eye className="h-4 w-4" /> View
                    </Link>
                    <Link to={`/admin/shops/${shop.id}/edit`} className="btn btn-secondary min-w-0 flex-1 px-3 py-2">
                      <Pencil className="h-4 w-4" /> Edit
                    </Link>
                    <button onClick={() => setToDelete(shop)} className="icon-btn h-10 w-10 shrink-0 border border-line hover:bg-red-50 hover:text-red-600" aria-label={`Delete ${shop.name}`}>
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      <ConfirmDialog
        open={!!toDelete}
        title="Delete shop?"
        message={`This permanently deletes "${toDelete?.name}", all of its customer records, and the shop admin's access. This cannot be undone.`}
        confirmLabel="Delete shop"
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </>
  )
}
