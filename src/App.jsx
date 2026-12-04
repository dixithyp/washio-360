// All the pages (routes) of Washio 360.
// Each part is a separate download (React.lazy), so a customer scanning a QR code
// only downloads the registration page — not the admin or shop dashboards.
import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { isAdminSite } from './utils/site'
import { FullPageLoader } from './components/ui/Loader'
import ErrorBoundary from './components/ErrorBoundary'

const Home = lazy(() => import('./pages/Home'))
const NotFound = lazy(() => import('./pages/NotFound'))
// 3. Customer portal (QR registration): public, no login
const CustomerRegister = lazy(() => import('./pages/customer/CustomerRegister'))
// 2. Shop Admin portal: /shop/*
const ShopPortal = lazy(() => import('./portals/ShopPortal'))
// 1. Main Admin portal: the whole admin site
const AdminPortal = lazy(() => import('./portals/AdminPortal'))

export default function App() {
  return (
    <BrowserRouter>
      {/* Shows a message + Reload button instead of a blank screen if anything crashes */}
      <ErrorBoundary>
      <Suspense fallback={<FullPageLoader />}>
        {isAdminSite ? (
          <AdminPortal />
        ) : (
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/register/:shopId" element={<CustomerRegister />} />
            <Route path="/shop/*" element={<ShopPortal />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        )}
      </Suspense>
      </ErrorBoundary>
    </BrowserRouter>
  )
}
