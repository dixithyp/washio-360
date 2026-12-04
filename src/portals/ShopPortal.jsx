// SHOP ADMIN portal, mounted at /shop/* on the main site.
// Loaded as its own download, so customers scanning a QR code never fetch this code.
import { Route, Routes } from 'react-router-dom'
import { LayoutDashboard, QrCode, Users } from 'lucide-react'
import { AuthProvider } from '../context/AuthContext'
import ProtectedRoute from '../components/ProtectedRoute'
import DashboardLayout from '../components/layout/DashboardLayout'
import NotFound from '../pages/NotFound'
import ShopLogin from '../pages/shop/ShopLogin'
import ShopDashboard from '../pages/shop/ShopDashboard'
import ShopCustomers from '../pages/shop/ShopCustomers'
import ShopQR from '../pages/shop/ShopQR'
import ShopProfile from '../pages/shop/ShopProfile'

const shopNav = [
  { to: '/shop', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/shop/customers', label: 'Customers', icon: Users },
  { to: '/shop/qr', label: 'My QR code', icon: QrCode },
]

// Paths here are relative to /shop (e.g. "customers" = /shop/customers)
export default function ShopPortal() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="login" element={<ShopLogin />} />
        <Route element={<ProtectedRoute role="shop_admin" loginPath="/shop/login" />}>
          <Route element={<DashboardLayout navItems={shopNav} portalName="Shop Admin" />}>
            <Route index element={<ShopDashboard />} />
            <Route path="customers" element={<ShopCustomers />} />
            <Route path="qr" element={<ShopQR />} />
            <Route path="profile" element={<ShopProfile />} />
          </Route>
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </AuthProvider>
  )
}
