// Compact list of audit-log entries (used on the overview dashboard).
import { Activity, Car, KeyRound, Pencil, Plus, Trash2 } from 'lucide-react'
import { actionLabel } from '../services/auditService'
import { formatDate, formatTime } from '../utils/helpers'

const ACTION_STYLES = {
  'shop.create': { icon: Plus, tone: 'bg-emerald-50 text-emerald-600' },
  'shop.update': { icon: Pencil, tone: 'bg-brand-50 text-brand-600' },
  'shop.delete': { icon: Trash2, tone: 'bg-red-50 text-red-600' },
  'admin.passwordReset': { icon: KeyRound, tone: 'bg-amber-50 text-amber-600' },
  'customer.update': { icon: Pencil, tone: 'bg-brand-50 text-brand-600' },
  'customer.delete': { icon: Trash2, tone: 'bg-red-50 text-red-600' },
  'customer.vehicleUpdate': { icon: Car, tone: 'bg-sky-50 text-sky-600' },
}

export function ActionIcon({ action }) {
  const style = ACTION_STYLES[action] || { icon: Activity, tone: 'bg-slate-100 text-slate-500' }
  const Icon = style.icon
  return (
    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${style.tone}`}>
      <Icon className="h-4 w-4" />
    </span>
  )
}

export default function ActivityFeed({ logs }) {
  return (
    <ul className="divide-y divide-line">
      {logs.map((log) => (
        <li key={log.id} className="flex items-start gap-3 px-5 py-3.5 sm:px-6">
          <ActionIcon action={log.action} />
          <div className="min-w-0 flex-1">
            <p className="text-sm text-navy-900">
              <span className="font-semibold">{actionLabel(log.action)}</span>
              {log.targetName && <span className="text-slate-600"> · {log.targetName}</span>}
            </p>
            <p className="truncate text-xs text-slate-400">
              {formatDate(log.createdAt)} {formatTime(log.createdAt)} · {log.actorEmail}
            </p>
          </div>
        </li>
      ))}
    </ul>
  )
}
