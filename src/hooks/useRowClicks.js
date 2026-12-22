// Mouse and keyboard behaviour shared by every list entry:
//   • single click (or tap, or Enter) → View
//   • double click                    → Edit
//   • right click                     → actions menu (set up separately with useContextMenu)
//
// A single click waits a moment before opening View, so that a double click can still
// become Edit instead (otherwise the first click would already have left the page).
//
// Usage:
//   const rowClicks = useRowClicks()
//   <tr {...rowClicks({ onView: () => view(c), onEdit: () => edit(c) })}>
import { useCallback, useEffect, useRef } from 'react'

// How long to wait for a second click (ms)
export const DOUBLE_CLICK_WAIT = 250

// Clicks on these inside an entry keep doing their own job (links, ⋮ menu, WhatsApp …)
const INTERACTIVE = 'a, button, input, select, textarea, label, [role="menuitem"]'

// True when the click landed on a link/button INSIDE the entry (not on the entry itself)
function onInnerControl(e) {
  const hit = e.target.closest(INTERACTIVE)
  return Boolean(hit && hit !== e.currentTarget && e.currentTarget.contains(hit))
}

export function useRowClicks() {
  const timer = useRef(null)

  // Don't open anything after the list has been left
  useEffect(() => () => clearTimeout(timer.current), [])

  return useCallback(
    ({ onView, onEdit }) => ({
      onClick: (e) => {
        if (onInnerControl(e)) return
        clearTimeout(timer.current)
        if (e.detail > 1) return // second click of a double click: onDoubleClick handles it
        timer.current = setTimeout(onView, DOUBLE_CLICK_WAIT)
      },
      onDoubleClick: (e) => {
        if (onInnerControl(e)) return
        clearTimeout(timer.current)
        onEdit()
      },
      // Stop the browser selecting a word on double click
      onMouseDown: (e) => {
        if (e.detail > 1 && !onInnerControl(e)) e.preventDefault()
      },
      onKeyDown: (e) => {
        if (e.target !== e.currentTarget) return
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onView()
        }
      },
    }),
    [],
  )
}
