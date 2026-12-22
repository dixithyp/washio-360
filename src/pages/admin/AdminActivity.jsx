// Audit trail: every important Main Admin action, newest first.
import { useState } from 'react'
import { Activity, Search } from 'lucide-react'
import PageHeader from '../../components/ui/PageHeader'
import Alert from '../../components/ui/Alert'
import EmptyState from '../../components/ui/EmptyState'
import Pagination from '../../components/ui/Pagination'
import { Spinner } from '../../components/ui/Loader'
import { ActionIcon } from '../../components/ActivityFeed'
import { AUDIT_ACTIONS, actionLabel } from '../../services/auditService'
import { useAuditLogs } from '../../hooks/useAuditLogs'
import { formatDate, formatTime } from '../../utils/helpers'

const PAGE_SIZE = 25

export default function AdminActivity() {
  const { logs, loading, error } = useAuditLogs(500)
  const [search, setSearch] = useState('')
  const [action, setAction] = useState('all')
  const [page, setPage] = useState(1)

  const term = search.trim().toLowerCase()
  const filtered = logs.filter(
    (l) =>
      (action === 'all' || l.action === action) &&
      (!term ||
        l.targetName?.toLowerCase().includes(term) ||
        l.details?.toLowerCase().includes(term) ||
        l.actorEmail?.toLowerCase().includes(term)),
  )
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const current = Math.min(page, pageCount)
  const rows = filtered.slice(0, current * PAGE_SIZE) // first batches; "View more" adds the next

  return (
    <>
      <PageHeader
        breadcrumbs={[{ label: 'Overview', to: '/admin' }, { label: 'Activity log' }]}
        eyebrow="Insights"
        title="Activity log"
        subtitle="A permanent record of admin actions. Entries can't be edited or deleted."
      />

      <div className="card overflow-hidden">
        <div className="grid gap-3 border-b border-line p-4 sm:grid-cols-[1fr_auto] sm:p-5">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              className="input pl-10"
              placeholder="Search by shop, details or admin email"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
            />
          </div>
          <select
            className="input sm:w-56"
            value={action}
            onChange={(e) => {
              setAction(e.target.value)
              setPage(1)
            }}
            aria-label="Filter by action"
          >
            <option value="all">All actions</option>
            {Object.entries(AUDIT_ACTIONS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="flex justify-center p-12"><Spinner className="h-7 w-7" /></div>
        ) : error ? (
          <div className="p-5"><Alert>{error}</Alert></div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Activity}
            title={logs.length === 0 ? 'No activity yet' : 'No entries match your filters'}
            text={logs.length === 0 ? 'Adding, editing or deleting shops and sending password resets are recorded here.' : 'Try a different search or action.'}
          />
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="bg-surface/60 text-xs tracking-wider text-slate-400 uppercase">
                    <th className="px-6 py-3 font-semibold">Action</th>
                    <th className="px-4 py-3 font-semibold">Target</th>
                    <th className="px-4 py-3 font-semibold">Details</th>
                    <th className="px-4 py-3 font-semibold">By</th>
                    <th className="px-6 py-3 font-semibold">When</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {rows.map((l) => (
                    <tr key={l.id} className="align-top">
                      <td className="px-6 py-3.5">
                        <span className="flex items-center gap-3">
                          <ActionIcon action={l.action} />
                          <span className="font-semibold text-navy-900">{actionLabel(l.action)}</span>
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-medium text-navy-900">{l.targetName || '—'}</td>
                      <td className="max-w-xs px-4 py-3.5 text-slate-600">{l.details || '—'}</td>
                      <td className="px-4 py-3.5 text-slate-500">{l.actorEmail}</td>
                      <td className="px-6 py-3.5 whitespace-nowrap text-slate-500">
                        {formatDate(l.createdAt)}
                        <span className="block text-xs text-slate-400">{formatTime(l.createdAt)}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Phone cards */}
            <ul className="divide-y divide-line md:hidden">
              {rows.map((l) => (
                <li key={l.id} className="flex items-start gap-3 p-4">
                  <ActionIcon action={l.action} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-navy-900">
                      {actionLabel(l.action)}
                      {l.targetName && <span className="font-normal text-slate-600"> · {l.targetName}</span>}
                    </p>
                    {l.details && <p className="mt-0.5 text-sm text-slate-600">{l.details}</p>}
                    <p className="mt-1 truncate text-xs text-slate-400">
                      {formatDate(l.createdAt)} {formatTime(l.createdAt)} · {l.actorEmail}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
            <Pagination page={current} pageCount={pageCount} total={filtered.length} pageSize={PAGE_SIZE} onChange={setPage} />
          </>
        )}
      </div>
      {!loading && logs.length >= 500 && (
        <p className="mt-3 text-xs text-slate-400">Showing the latest 500 entries.</p>
      )}
    </>
  )
}
