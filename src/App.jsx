// All the pages (routes) of Washio 360 — everything lives on ONE web address:
//   /                  home
//   /register/:shopId  customer QR registration (public, no login)
//   /login             the single login page; the account's role decides where it goes
//   /admin/*           Main Admin portal      /shop/*  Shop Admin portal
// Each part is a separate download (React.lazy), so a customer scanning a QR code
// only downloads the registration page — not the admin or shop dashboards.
import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { getMainSiteUrl, isAdminSite } from './utils/site'
import { FullPageLoader } from './components/ui/Loader'
import ErrorBoundary from './components/ErrorBoundary'

const Home = lazy(() => import('./pages/Home'))
// Customer portal (QR registration): public, no login
const CustomerRegister = lazy(() => import('./pages/customer/CustomerRegister'))
// /login, /admin/*, /shop/* (and "page not found")
const Portals = lazy(() => import('./portals/Portals'))

// The old separate admin address now forwards to the shared login on the main address
function ForwardToMainSite() {
  useEffect(() => {
    window.location.replace(`${getMainSiteUrl()}/login`)
  }, [])
  return <FullPageLoader />
}

export default function App() {
  if (isAdminSite) return <ForwardToMainSite />

  return (
    <BrowserRouter>
      {/* Shows a message + Reload button instead of a blank screen if anything crashes */}
      <ErrorBoundary>
        <Suspense fallback={<FullPageLoader />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/register/:shopId" element={<CustomerRegister />} />
            <Route path="/*" element={<Portals />} />
          </Routes>
        </Suspense>
      </ErrorBoundary>
    </BrowserRouter>
  )
}
