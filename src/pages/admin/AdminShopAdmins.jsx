// Shop admin accounts: one login per shop, created together with the shop.
// Real actions only: send a password-reset email, open the shop.
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Eye, KeyRound, Mail, Pencil, Search, ShieldCheck, UserCog } from 'lucide-react'
import PageHeader from '../../components/ui/PageHeader'
import Alert from '../../components/ui/Alert'
import Avatar from '../../components/ui/Avatar'
import StatusBadge from '../../components/ui/StatusBadge'
import EmptyState from '../../components/ui/EmptyState'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import { useContextMenu } from '../../components/ui/ActionMenu'
import SegmentedControl from '../../components/ui/SegmentedControl'
import Pagination from '../../components/ui/Pagination'
import { Spinner } from '../../components/ui/Loader'
import { useShops } from '../../hooks/useShops'
import { useRowClicks } from '../../hooks/useRowClicks'
import { useAuth } from '../../context/AuthContext'
import { logAction } from '../../services/auditService'
import { formatDate, friendlyError } from '../../utils/helpers'

const PAGE_SIZE = 20

export default function AdminShopAdmins() {
  const { shops, loading, error } = useShops()
  const { resetPassword } = useAuth()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [resetFor, setResetFor] = useState(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState({ type: 'error', text: '' })
  const [params, setParams] = useSearchParams()
  const status = ['active', 'inactive'].includes(params.get('status')) ? params.get('status') : 'all'

  const admins = shops.filter((s) => s.adminEmail)
  const term = search.trim().toLowerCase()
  const filtered = admins.filter(
    (s) =>
      (status === 'all' || (status === 'active' ? s.active : !s.active)) &&
      (!term || s.ownerName?.toLowerCase().includes(term) || s.adminEmail.includes(term) || s.name.toLowerCase().includes(term)),
  )
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const current = Math.min(page, pageCount)
  const rows = filtered.slice(0, current * PAGE_SIZE) // first batches; "View more" adds the next
  const activeCount = admins.filter((s) => s.active).length

  // Click an admin to view their shop, double-click to edit it, right-click (or long-press) for the actions
  const navigate = useNavigate()
  const { openMenu, menu: rowMenu } = useContextMenu()
  const rowClicks = useRowClicks()
  const openShop = (s) => navigate(`/admin/shops/${s.id}`)
  const editShop = (s) => navigate(`/admin/shops/${s.id}/edit`)
  const menuFor = (s) => [
    { label: 'View shop', icon: Eye, onClick: () => openShop(s) },
    { label: 'Edit shop', icon: Pencil, onClick: () => editShop(s) },
    { label: 'Reset password', icon: KeyRound, onClick: () => setResetFor(s) },
  ]
  const rowHandlers = (s) => ({
    ...rowClicks({ onView: () => openShop(s), onEdit: () => editShop(s) }),
    onContextMenu: (e) => openMenu(e, menuFor(s)),
    tabIndex: 0,
    title: 'Click to view the shop · double-click to edit it · right-click for actions',
    'aria-label': `${s.ownerName}, ${s.name}. Press Enter to view the shop.`,
  })

  async function sendReset() {
    setBusy(true)
    try {
      await resetPassword(resetFor.adminEmail)
      await logAction({
        action: 'admin.passwordReset',
        targetType: 'shopAdmin',
        targetId: resetFor.adminUid || '',
        targetName: resetFor.name,
        details: `Reset link sent to ${resetFor.adminEmail}`,
      })
      setMessage({ type: 'success', text: `A password reset link was sent to ${resetFor.adminEmail}.` })
    } catch (err) {
      setMessage({ type: 'error', text: friendlyError(err) })
    }
    setBusy(false)
    setResetFor(null)
  }

  return (
    <>
      <PageHeader
        breadcrumbs={[{ label: 'Overview', to: '/admin' }, { label: 'Shop admins' }]}
        eyebrow="Management"
        title="Shop admins"
        subtitle="Each shop has one admin login, created when the shop is added."
      />

      {(error || message.text) && (
        <div className="mb-6 space-y-3">
          <Alert>{error}</Alert>
          <Alert type={message.type}>{message.text}</Alert>
        </div>
      )}

      <div className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:p-5 lg:flex-row lg:items-center">
          <div className="relative flex-1 lg:max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              className="input pl-10"
              placeholder="Search by name, email or shop"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
            />
          </div>
          <SegmentedControl
            label="Filter by shop status"
            value={status}
            onChange={(v) => {
              setParams(v === 'all' ? {} : { status: v }, { replace: true })
              setPage(1)
            }}
            options={[
              { value: 'all', label: 'All', count: admins.length },
              { value: 'active', label: 'Active', count: activeCount },
              { value: 'inactive', label: 'Inactive', count: admins.length - activeCount },
            ]}
          />
        </div>

        {loading ? (
          <div className="flex justify-center p-12"><Spinner className="h-7 w-7" /></div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={UserCog}
            title={admins.length === 0 ? 'No shop admins yet' : 'No admins match your filters'}
            text={admins.length === 0 ? 'Adding a shop creates its admin login.' : 'Try a different search or status.'}
          />
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="bg-surface/60 text-xs tracking-wider text-slate-400 uppercase">
                    <th className="px-6 py-3 font-semibold">Admin</th>
                    <th className="px-4 py-3 font-semibold">Login email</th>
                    <th className="px-4 py-3 font-semibold">Shop</th>
                    <th className="px-4 py-3 font-semibold">Shop status</th>
                    <th className="px-4 py-3 font-semibold">Since</th>
                    <th className="px-6 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {rows.map((s) => (
                    <tr key={s.id} className="cursor-pointer transition-colors outline-none select-none hover:bg-brand-50/50 focus-visible:bg-brand-50" {...rowHandlers(s)}>
                      <td className="px-6 py-4">
                        <span className="flex items-center gap-3">
                          <Avatar name={s.ownerName} size="sm" />
                          <span className="font-semibold text-navy-900">{s.ownerName}</span>
                        </span>
                      </td>
                      <td className="px-4 py-4 text-slate-600">{s.adminEmail}</td>
                      <td className="px-4 py-4">
                        <span className="font-medium text-navy-900">{s.name}</span>
                      </td>
                      <td className="px-4 py-4"><StatusBadge active={s.active} /></td>
                      <td className="px-4 py-4 text-slate-500">{formatDate(s.createdAt)}</td>
                      <td className="px-6 py-4">
                        <div className="flex justify-end gap-1">
                          <button onClick={() => setResetFor(s)} className="icon-btn" title="Send password reset email" aria-label={`Send password reset to ${s.adminEmail}`}>
                            <KeyRound className="h-4 w-4" />
                          </button>
                          <Link to={`/admin/shops/${s.id}`} className="icon-btn" title="View shop" aria-label={`View ${s.name}`}>
                            <Eye className="h-4 w-4" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Phone / tablet cards */}
            <ul className="divide-y divide-line lg:hidden">
              {rows.map((s) => (
                <li key={s.id} className="p-4 sm:p-5">
                  <div className="flex cursor-pointer touch-manipulation items-start gap-3 rounded-lg outline-none select-none focus-visible:bg-brand-50" role="button" {...rowHandlers(s)}>
                    <Avatar name={s.ownerName} size="md" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="truncate font-semibold text-navy-900">{s.ownerName}</p>
                        <StatusBadge active={s.active} />
                      </div>
                      <p className="flex items-center gap-1.5 truncate text-sm text-slate-500">
                        <Mail className="h-3.5 w-3.5 shrink-0" /> <span className="truncate">{s.adminEmail}</span>
                      </p>
                      <p className="mt-0.5 truncate text-xs text-slate-400">{s.name} · since {formatDate(s.createdAt)}</p>
                    </div>
                  </div>
                  <div className="mt-3 flex gap-2 sm:pl-14">
                    <button onClick={() => setResetFor(s)} className="btn btn-secondary min-w-0 flex-1 px-3 py-2">
                      <KeyRound className="h-4 w-4" /> Reset password
                    </button>
                    <Link to={`/admin/shops/${s.id}`} className="btn btn-secondary min-w-0 flex-1 px-3 py-2">
                      <Eye className="h-4 w-4" /> Shop
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
            <Pagination page={current} pageCount={pageCount} total={filtered.length} pageSize={PAGE_SIZE} onChange={setPage} />
          </>
        )}
      </div>

      {/* Right-click menu (View shop / Edit shop / Reset password) */}
      {rowMenu}

      <div className="mt-6 flex items-start gap-3 rounded-2xl bg-brand-50 p-4 text-sm text-navy-800 ring-1 ring-brand-100 sm:p-5">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
        <p>
          A shop admin can only see their own shop's customers — this is enforced by the database security rules, not just the
          website. To pause a shop, edit the shop and switch it to inactive. Deleting a shop removes the admin's access; the
          login itself is removed in Firebase Console → Authentication.
        </p>
      </div>

      <ConfirmDialog
        open={!!resetFor}
        title="Send password reset?"
        message={`Firebase will email a password reset link to ${resetFor?.adminEmail}. Their current password keeps working until they set a new one.`}
        confirmLabel="Send reset link"
        tone="primary"
        busy={busy}
        onConfirm={sendReset}
        onCancel={() => setResetFor(null)}
      />
    </>
  )
}
