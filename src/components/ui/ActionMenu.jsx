// Small menus of actions for list entries.
//   <ActionMenu items={…} />   – the "⋮" button that opens the menu
//   useContextMenu()           – the same menu, opened by right-clicking an entry
//                                (or long-pressing on a phone, or the keyboard's Menu key)
// The menu floats above the page (not inside the table), so a scrolling table can't cut it off.
// items: [{ label, icon, onClick, danger }]
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { MoreVertical } from 'lucide-react'

const MENU_WIDTH = 176

// The floating list of actions. `anchor` = { x, y } where it should appear.
// toggleRef: the ⋮ button (clicking it toggles the menu, so it isn't an "outside" click).
function MenuPanel({ items, anchor, onClose, returnFocusTo, toggleRef }) {
  const menuRef = useRef(null)
  const [pos, setPos] = useState({ top: anchor.y, left: anchor.x })

  // Keep the whole menu on screen (flip up / left near the edges)
  useLayoutEffect(() => {
    const el = menuRef.current
    if (!el) return
    const { width, height } = el.getBoundingClientRect()
    const left = Math.min(Math.max(8, anchor.x), window.innerWidth - width - 8)
    const top = anchor.y + height > window.innerHeight - 8 ? Math.max(8, anchor.y - height) : anchor.y
    setPos({ top, left })
  }, [anchor.x, anchor.y])

  useEffect(() => {
    const close = (e) => {
      if (menuRef.current?.contains(e.target) || toggleRef?.current?.contains(e.target)) return
      onClose()
    }
    const onKey = (e) => {
      if (e.key === 'Escape') {
        onClose()
        returnFocusTo?.current?.focus()
      }
      // Arrow keys move between the actions
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        const buttons = [...(menuRef.current?.querySelectorAll('button') || [])]
        const i = buttons.indexOf(document.activeElement)
        const next = e.key === 'ArrowDown' ? (i + 1) % buttons.length : (i - 1 + buttons.length) % buttons.length
        buttons[next]?.focus()
        e.preventDefault()
      }
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('touchstart', close)
    document.addEventListener('keydown', onKey)
    window.addEventListener('scroll', onClose, true)
    window.addEventListener('resize', onClose)
    menuRef.current?.querySelector('button')?.focus()
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('touchstart', close)
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', onClose, true)
      window.removeEventListener('resize', onClose)
    }
  }, [onClose, returnFocusTo, toggleRef])

  return createPortal(
    <div
      ref={menuRef}
      role="menu"
      className="fixed z-50 rounded-xl border border-line bg-white p-1.5 shadow-lift"
      style={{ top: pos.top, left: pos.left, width: MENU_WIDTH }}
      onClick={(e) => e.stopPropagation()}
      onContextMenu={(e) => e.preventDefault()}
    >
      {items.map(({ label, icon: Icon, onClick, danger }) => (
        <button
          key={label}
          type="button"
          role="menuitem"
          onClick={() => {
            onClose()
            onClick()
          }}
          className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition ${
            danger ? 'text-red-600 hover:bg-red-50 focus:bg-red-50' : 'text-navy-800 hover:bg-brand-50 focus:bg-brand-50'
          } outline-none`}
        >
          {Icon && <Icon className="h-4 w-4" />}
          {label}
        </button>
      ))}
    </div>,
    document.body,
  )
}

// "⋮" button
export default function ActionMenu({ items, label = 'Actions' }) {
  const [anchor, setAnchor] = useState(null)
  const buttonRef = useRef(null)
  const close = useCallback(() => setAnchor(null), [])

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className="icon-btn"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={!!anchor}
        onClick={(e) => {
          e.stopPropagation() // don't also trigger the row
          if (anchor) return close()
          const r = buttonRef.current.getBoundingClientRect()
          setAnchor({ x: r.right - MENU_WIDTH, y: r.bottom + 4 })
        }}
        onDoubleClick={(e) => e.stopPropagation()} // double-clicking ⋮ shouldn't open the entry
      >
        <MoreVertical className="h-4 w-4" />
      </button>
      {anchor && <MenuPanel items={items} anchor={anchor} onClose={close} returnFocusTo={buttonRef} toggleRef={buttonRef} />}
    </>
  )
}

// Right-click menu for list entries:
//   const { openMenu, menu } = useContextMenu()
//   <tr onContextMenu={(e) => openMenu(e, itemsFor(row))}> … </tr>
//   {menu}   ← render once, anywhere in the list
// eslint-disable-next-line react-refresh/only-export-components
export function useContextMenu() {
  const [state, setState] = useState(null) // { anchor, items }
  const returnFocusTo = useRef(null)
  const close = useCallback(() => setState(null), [])

  const openMenu = useCallback((e, items) => {
    e.preventDefault() // hide the browser's own right-click menu
    e.stopPropagation()
    returnFocusTo.current = e.currentTarget
    // Opened from the keyboard (Menu key / Shift+F10): show it at the entry instead of the pointer
    let { clientX: x, clientY: y } = e
    if (!x && !y) {
      const r = e.currentTarget.getBoundingClientRect()
      x = r.left + 24
      y = r.top + r.height / 2
    }
    setState({ anchor: { x, y }, items })
  }, [])

  const menu = state ? <MenuPanel items={state.items} anchor={state.anchor} onClose={close} returnFocusTo={returnFocusTo} /> : null
  return { openMenu, menu }
}
