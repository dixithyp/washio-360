import { useId, useRef } from 'react'
import { AlertTriangle, Info } from 'lucide-react'
import { Spinner } from './Loader'
import { useEscapeKey } from '../../hooks/useEscapeKey'
import { useFocusTrap } from '../../hooks/useFocusTrap'

// Pop-up asking "Are you sure?" before an action.
// tone="danger" (default) for destructive actions, tone="primary" for safe ones.
// Keyboard: focus starts on Cancel for dangerous actions (safe default), Tab stays inside,
// Esc closes, and focus returns to the button that opened it.
export default function ConfirmDialog({ open, title, message, confirmLabel = 'Delete', busy, onConfirm, onCancel, tone = 'danger' }) {
  const panelRef = useRef(null)
  const titleId = useId()
  const messageId = useId()
  useEscapeKey(open && !busy, onCancel)
  useFocusTrap(panelRef, open)
  if (!open) return null
  const danger = tone === 'danger'
  const Icon = danger ? AlertTriangle : Info
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={messageId}
    >
      <div ref={panelRef} className="card max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto p-5 shadow-lift sm:p-7">
        <div className="flex items-start gap-4">
          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${danger ? 'bg-red-50' : 'bg-brand-50'}`}>
            <Icon className={`h-5 w-5 ${danger ? 'text-red-600' : 'text-brand-600'}`} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 id={titleId} className="text-lg font-semibold text-navy-900">{title}</h2>
            <p id={messageId} className="mt-1 text-sm break-words text-slate-600">{message}</p>
          </div>
        </div>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button className="btn btn-secondary" onClick={onCancel} disabled={busy} data-autofocus={danger ? true : undefined}>
            Cancel
          </button>
          <button
            className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`}
            onClick={onConfirm}
            disabled={busy}
            data-autofocus={danger ? undefined : true}
            aria-busy={busy || undefined}
          >
            {busy && <Spinner className="h-4 w-4 text-white" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
