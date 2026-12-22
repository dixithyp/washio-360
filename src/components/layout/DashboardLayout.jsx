// Sidebar + top bar used by both the Main Admin and Shop Admin portals.
//
// Navigation can be given two ways:
//   navItems  – a flat list (Shop Admin portal)
//   navGroups – labelled sections [{ label, items: [...] }] (Main Admin portal)
// `sidebarExtra` lets a portal add its own block above the user card (e.g. shop branding).
// On desktop the sidebar can be collapsed to an icon rail; the choice is remembered.
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { ChevronsLeft, ChevronsRight, LogOut, Menu, Power, X } from 'lucide-react'
import Logo, { LogoMark } from '../ui/Logo'
import Alert from '../ui/Alert'
import OfflineBanner from '../ui/OfflineBanner'
import ConfirmDialog from '../ui/ConfirmDialog'
import { useAuth } from '../../context/AuthContext'
import { friendlyError } from '../../utils/helpers'
import { useEscapeKey } from '../../hooks/useEscapeKey'
import { useFocusTrap } from '../../hooks/useFocusTrap'
import { HeaderSlotsContext } from './headerSlots'

const COLLAPSE_KEY = 'washio-sidebar-collapsed'

// Top-right "Shop Admin" / "Main Admin" button. Tapping it shows only a red power button,
// which asks for confirmation before logging out.
function AccountButton({ initial, portalName, onLogout }) {
  const [open, setOpen] = useState(false)
  const boxRef = useRef(null)
  useEscapeKey(open, () => setOpen(false))

  // Close when tapping anywhere else
  useEffect(() => {
    if (!open) return
    const onDown = (e) => {
      if (!boxRef.current?.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('touchstart', onDown)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('touchstart', onDown)
    }
  }, [open])

  return (
    <div ref={boxRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={`${portalName}: show log out button`}
        className="flex items-center gap-2 rounded-full bg-brand-50 py-1 pr-1 pl-1 text-xs font-semibold text-brand-700 ring-1 ring-brand-100 transition hover:bg-brand-100 focus-visible:ring-4 focus-visible:ring-brand-500/25 focus-visible:outline-none sm:pr-3"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-500 font-display text-xs font-bold text-white">
          {initial}
        </span>
        <span className="hidden sm:inline">{portalName}</span>
      </button>

      {open && (
        <div className="absolute top-full right-0 z-40 mt-2 rounded-full bg-white p-1.5 shadow-lift ring-1 ring-line">
          <button
            type="button"
            onClick={() => {
              setOpen(false)
              onLogout()
            }}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-red-600 text-white transition hover:bg-red-700 focus-visible:ring-4 focus-visible:ring-red-500/30 focus-visible:outline-none"
            title="Log out"
            aria-label="Log out"
          >
            <Power className="h-5 w-5" strokeWidth={2.5} />
          </button>
        </div>
      )}
    </div>
  )
}

function readCollapsed() {
  try {
    return localStorage.getItem(COLLAPSE_KEY) === '1'
  } catch {
    return false
  }
}

export default function DashboardLayout({ navItems, navGroups, portalName, sidebarExtra }) {
  const { user, profile, logout } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(readCollapsed)
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false)
  const [logoutBusy, setLogoutBusy] = useState(false)
  const [logoutError, setLogoutError] = useState('')
  const initial = (user?.email || '?').charAt(0).toUpperCase()
  const groups = navGroups || [{ label: 'Menu', items: navItems || [] }]
  useEscapeKey(menuOpen, () => setMenuOpen(false))
  const drawerRef = useRef(null)
  useFocusTrap(drawerRef, menuOpen)
  // Top-bar slots that PageHeader fills (see headerSlots.js)
  const [titleSlot, setTitleSlot] = useState(null)
  const [actionsSlot, setActionsSlot] = useState(null)

  // Desktop sidebar width, shared with fixed elements (e.g. the pagination bar) via a CSS variable.
  useEffect(() => {
    document.documentElement.style.setProperty('--sidebar-w', collapsed ? '5rem' : '17rem')
    try {
      localStorage.setItem(COLLAPSE_KEY, collapsed ? '1' : '0')
    } catch {
      /* storage unavailable: keep the choice for this visit only */
    }
  }, [collapsed])

  async function confirmLogout() {
    setLogoutBusy(true)
    setLogoutError('')
    try {
      await logout()
    } catch (error) {
      setLogoutError(friendlyError(error))
      setLogoutDialogOpen(false)
    } finally {
      setLogoutBusy(false)
    }
  }

  // `rail` = collapsed desktop sidebar showing icons only (never used in the mobile drawer)
  const renderSidebar = (rail) => (
    <div className="tread relative flex h-full flex-col overflow-x-hidden overflow-y-auto bg-navy-900 text-slate-300">
      {/* soft electric glow, top-left */}
      <div className="pointer-events-none absolute -top-24 -left-24 h-64 w-64 rounded-full bg-brand-500/15 blur-3xl" />

      <div className={`relative flex h-20 shrink-0 items-center ${rail ? 'justify-center' : 'justify-between px-6'}`}>
        {rail ? <LogoMark size={36} dark /> : <Logo dark showTagline />}
        <button className="icon-btn text-slate-300 hover:bg-white/10 hover:text-white lg:hidden" onClick={() => setMenuOpen(false)} aria-label="Close menu">
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className={`relative flex-1 pb-4 ${rail ? 'px-3 pt-4' : 'px-3 pt-4'}`} aria-label={`${portalName} navigation`}>
        {groups.map((group) => (
          <div key={group.label} className="mt-4 first:mt-2">
            {rail ? (
              <div className="mx-auto mb-2 h-px w-8 bg-white/10" aria-hidden="true" />
            ) : (
              <p className="px-3.5 pb-2 text-[11px] font-semibold tracking-[0.14em] text-slate-500 uppercase">{group.label}</p>
            )}
            <div className="space-y-1">
              {group.items.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  title={rail ? label : undefined}
                  aria-label={rail ? label : undefined}
                  onClick={() => setMenuOpen(false)}
                  className={({ isActive }) =>
                    `group relative flex items-center gap-3 rounded-xl py-2.5 text-sm font-medium transition duration-200 ${
                      rail ? 'justify-center px-0' : 'px-3.5'
                    } ${isActive ? 'bg-white/[0.08] text-white' : 'text-slate-400 hover:bg-white/[0.04] hover:text-white'}`
                  }
                >
                  {({ isActive }) => (
                    <>
                      {/* headlight bar on the active item */}
                      <span
                        className={`absolute top-1/2 left-0 h-6 w-1 -translate-y-1/2 rounded-r-full bg-brand-500 transition-opacity duration-200 ${
                          isActive ? 'opacity-100 shadow-[0_0_12px_2px_rgb(22_139_223/0.6)]' : 'opacity-0'
                        }`}
                      />
                      <Icon className={`h-5 w-5 shrink-0 ${isActive ? 'text-brand-400' : 'text-slate-500 group-hover:text-slate-300'}`} />
                      {!rail && <span className="truncate">{label}</span>}
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      {sidebarExtra && !rail && <div className="relative px-4 pb-4">{sidebarExtra}</div>}

      {/* Collapse toggle (desktop only) */}
      <div className="relative hidden px-3 pb-2 lg:block">
        <button
          onClick={() => setCollapsed((c) => !c)}
          className={`flex w-full items-center gap-3 rounded-xl py-2 text-xs font-medium text-slate-500 transition hover:bg-white/[0.04] hover:text-white ${
            rail ? 'justify-center' : 'px-3.5'
          }`}
          aria-label={rail ? 'Expand sidebar' : 'Collapse sidebar'}
          title={rail ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {rail ? <ChevronsRight className="h-4 w-4" /> : <ChevronsLeft className="h-4 w-4" />}
          {!rail && 'Collapse'}
        </button>
      </div>

      <div className="relative border-t border-white/[0.08] p-3">
        <div className={`flex items-center gap-2 rounded-xl ${rail ? 'flex-col' : 'px-1 py-1'}`}>
          {profile?.role === 'shop_admin' || profile?.role === 'super_admin' ? (
            <Link
              to={profile.role === 'shop_admin' ? '/shop/profile' : '/admin/profile'}
              onClick={() => setMenuOpen(false)}
              className="flex min-w-0 flex-1 items-center gap-3 rounded-lg px-1 py-1 text-left transition hover:bg-white/[0.06] focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:outline-none"
              title={profile.role === 'shop_admin' ? 'View shop details' : 'My profile'}
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-500 font-display text-sm font-bold text-white">
                {initial}
              </span>
              {!rail && (
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-white" title={user?.email}>{user?.email}</span>
                  <span className="block text-xs text-slate-500">
                    {profile.role === 'shop_admin' ? 'View shop details' : 'My profile'}
                  </span>
                </span>
              )}
            </Link>
          ) : (
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-500 font-display text-sm font-bold text-white">
              {initial}
            </span>
          )}
          <button
            onClick={() => setLogoutDialogOpen(true)}
            className="icon-btn shrink-0 bg-red-600 text-white hover:bg-red-700 hover:text-white"
            title="Log out"
            aria-label="Log out"
          >
            <LogOut className="h-[18px] w-[18px]" />
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <HeaderSlotsContext.Provider value={{ title: titleSlot, actions: actionsSlot }}>
    <div className="min-h-screen bg-surface">
      {/* Desktop sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-30 hidden transition-[width] duration-200 lg:block ${collapsed ? 'w-20' : 'w-[17rem]'}`}
      >
        {renderSidebar(collapsed)}
      </aside>

      {/* Mobile sidebar (slides in) */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div className="absolute inset-0 bg-navy-950/60 backdrop-blur-sm" onClick={() => setMenuOpen(false)} />
          <aside ref={drawerRef} className="relative h-full w-[17rem] max-w-[85vw] shadow-2xl">{renderSidebar(false)}</aside>
        </div>
      )}

      <div className={`transition-[padding] duration-200 ${collapsed ? 'lg:pl-20' : 'lg:pl-[17rem]'}`}>
        {/* Top bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-white/85 px-4 backdrop-blur-md sm:px-6 lg:px-10">
          <button onClick={() => setMenuOpen(true)} aria-label="Open menu" className="icon-btn text-navy-900 lg:hidden">
            <Menu className="h-5 w-5" />
          </button>
          <div className="lg:hidden">
            <Logo size={30} />
          </div>
          {/* Desktop: the page title and its main buttons are placed here by PageHeader */}
          <div ref={setTitleSlot} className="hidden min-w-0 flex-1 lg:block" />
          <div className="ml-auto flex shrink-0 items-center gap-3">
            <div ref={setActionsSlot} className="hidden items-center gap-2 lg:flex" />
            <AccountButton initial={initial} portalName={portalName} onLogout={() => setLogoutDialogOpen(true)} />
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-10 lg:py-10">
          {logoutError && <div className="mb-5"><Alert>{logoutError}</Alert></div>}
          <OfflineBanner className="mb-5" />
          <Outlet context={{ openLogoutDialog: () => setLogoutDialogOpen(true) }} />
        </main>
      </div>

      <ConfirmDialog
        open={logoutDialogOpen}
        title="Confirm logout"
        message="Are you sure you want to log out?"
        confirmLabel="Log out"
        tone="danger"
        busy={logoutBusy}
        onConfirm={confirmLogout}
        onCancel={() => setLogoutDialogOpen(false)}
      />
    </div>
    </HeaderSlotsContext.Provider>
  )
}
