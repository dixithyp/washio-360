import { useEffect, useState } from 'react'
import { listenToAuditLogs } from '../services/auditService'
import { friendlyError } from '../utils/helpers'

// Live audit trail (Main Admin only).
export function useAuditLogs(max) {
  const [state, setState] = useState({ logs: [], loading: true, error: '' })

  useEffect(() => {
    return listenToAuditLogs(
      (logs) => setState({ logs, loading: false, error: '' }),
      (err) => setState({ logs: [], loading: false, error: friendlyError(err) }),
      max,
    )
  }, [max])

  return state
}
