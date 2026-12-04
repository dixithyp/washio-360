import { useEffect } from 'react'

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

// Keyboard accessibility for pop-ups and menus while `active` is true:
//   • moves focus inside (to the element with data-autofocus, else the first control)
//   • keeps Tab / Shift+Tab inside the pop-up
//   • when it closes, returns focus to whatever was focused before
export function useFocusTrap(ref, active) {
  useEffect(() => {
    const node = ref.current
    if (!active || !node) return
    const previouslyFocused = document.activeElement

    // Skip hidden controls (checkVisibility: modern browsers; older ones keep every control)
    const items = () =>
      [...node.querySelectorAll(FOCUSABLE)].filter((el) => !el.closest('[hidden]') && (el.checkVisibility ? el.checkVisibility() : true))
    const first = node.querySelector('[data-autofocus]') || items()[0]
    first?.focus()

    function onKeyDown(e) {
      if (e.key !== 'Tab') return
      const list = items()
      if (list.length === 0) {
        e.preventDefault()
        return
      }
      const firstEl = list[0]
      const lastEl = list[list.length - 1]
      if (e.shiftKey && document.activeElement === firstEl) {
        e.preventDefault()
        lastEl.focus()
      } else if (!e.shiftKey && document.activeElement === lastEl) {
        e.preventDefault()
        firstEl.focus()
      }
    }

    node.addEventListener('keydown', onKeyDown)
    return () => {
      node.removeEventListener('keydown', onKeyDown)
      if (previouslyFocused && typeof previouslyFocused.focus === 'function') previouslyFocused.focus()
    }
  }, [ref, active])
}
