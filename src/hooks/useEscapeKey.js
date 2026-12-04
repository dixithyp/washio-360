import { useEffect } from 'react'

// Calls onEscape when the Esc key is pressed, while `active` is true (e.g. a pop-up is open).
export function useEscapeKey(active, onEscape) {
  useEffect(() => {
    if (!active) return
    const handle = (e) => {
      if (e.key === 'Escape') onEscape()
    }
    window.addEventListener('keydown', handle)
    return () => window.removeEventListener('keydown', handle)
  }, [active, onEscape])
}
