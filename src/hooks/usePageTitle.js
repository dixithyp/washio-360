import { useEffect } from 'react'

// Sets the browser tab title, e.g. "Shops · Washio 360". Restores the old title when the page closes.
export function usePageTitle(title) {
  useEffect(() => {
    if (!title) return
    const previous = document.title
    document.title = `${title} · Washio 360`
    return () => {
      document.title = previous
    }
  }, [title])
}
