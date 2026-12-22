// Everything behind a login, on ONE web address:
//   /login   – the single login page for Main Admins and shop owners
//   /admin/* – Main Admin portal  (only for role "super_admin")
//   /shop/*  – Shop Admin portal  (only for role "shop_admin")
// One AuthProvider is shared, so a login works for whichever portal the role allows.
// Each portal is still its own download (React.lazy), so shop owners never fetch the admin code.
import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from '../context/AuthContext'
import { FullPageLoader } from '../components/ui/Loader'
import LoginCard from '../components/LoginCard'
import NotFound from '../pages/NotFound'

const AdminPortal = lazy(() => import('./AdminPortal'))
const ShopPortal = lazy(() => import('./ShopPortal'))

export default function Portals() {
  return (
    <AuthProvider>
      <Suspense fallback={<FullPageLoader />}>
        <Routes>
          <Route path="login" element={<LoginCard />} />
          {/* Old login addresses still work */}
          <Route path="admin/login" element={<Navigate to="/login" replace />} />
          <Route path="shop/login" element={<Navigate to="/login" replace />} />
          <Route path="admin/*" element={<AdminPortal />} />
          <Route path="shop/*" element={<ShopPortal />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </AuthProvider>
  )
}
