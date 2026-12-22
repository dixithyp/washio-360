// SHOP ADMIN portal, mounted at /shop/* (see Portals.jsx; login is the shared /login page).
// Loaded as its own download, so customers scanning a QR code never fetch this code.
import { Route, Routes } from 'react-router-dom'
import { LayoutDashboard, QrCode, Users } from 'lucide-react'
import ProtectedRoute from '../components/ProtectedRoute'
import DashboardLayout from '../components/layout/DashboardLayout'
import NotFound from '../pages/NotFound'
import ShopDashboard from '../pages/shop/ShopDashboard'
import ShopCustomers from '../pages/shop/ShopCustomers'
import ShopCustomerDetails from '../pages/shop/ShopCustomerDetails'
import ShopAddCustomer from '../pages/shop/ShopAddCustomer'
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
    <Routes>
      <Route element={<ProtectedRoute role="shop_admin" loginPath="/login" />}>
        <Route element={<DashboardLayout navItems={shopNav} portalName="Shop Admin" />}>
          <Route index element={<ShopDashboard />} />
          <Route path="customers" element={<ShopCustomers />} />
          <Route path="customers/new" element={<ShopAddCustomer />} />
          <Route path="customers/:customerId" element={<ShopCustomerDetails />} />
          <Route path="qr" element={<ShopQR />} />
          <Route path="profile" element={<ShopProfile />} />
        </Route>
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
