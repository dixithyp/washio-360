import { WifiOff } from 'lucide-react'
import { useOnlineStatus } from '../../hooks/useOnlineStatus'

// Shown only while the device has no internet connection.
export default function OfflineBanner({ className = '' }) {
  const online = useOnlineStatus()
  if (online) return null
  return (
    <div
      role="status"
      className={`flex items-center gap-2 rounded-xl bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800 ring-1 ring-amber-200 ${className}`}
    >
      <WifiOff className="h-4 w-4 shrink-0" />
      You're offline. Changes can't be saved until the connection is back.
    </div>
  )
}
