// MAIN ADMIN portal, mounted at /admin/* (see Portals.jsx; login is the shared /login page).
// Loaded as its own download, so shop owners and customers never fetch this code.
// Every page here is behind ProtectedRoute (browser check) AND Firestore security rules
// (server check), so data stays protected even if someone opens a URL directly.
import { Navigate, Route, Routes } from 'react-router-dom'
import { Activity, BarChart3, LayoutDashboard, Store, UserCircle, UserCog } from 'lucide-react'
import ProtectedRoute from '../components/ProtectedRoute'
import DashboardLayout from '../components/layout/DashboardLayout'
import NotFound from '../pages/NotFound'
import AdminDashboard from '../pages/admin/AdminDashboard'
import ShopsList from '../pages/admin/ShopsList'
import AddShop from '../pages/admin/AddShop'
import EditShop from '../pages/admin/EditShop'
import ShopSection from '../pages/admin/ShopSection'
import ShopDetails from '../pages/admin/ShopDetails'
import ShopCustomersTab from '../pages/admin/ShopCustomersTab'
import ShopCustomerDetailsTab from '../pages/admin/ShopCustomerDetailsTab'
import ShopQRTab from '../pages/admin/ShopQRTab'
import ShopAnalyticsTab from '../pages/admin/ShopAnalyticsTab'
import AdminShopAdmins from '../pages/admin/AdminShopAdmins'
import AdminAnalytics from '../pages/admin/AdminAnalytics'
import AdminActivity from '../pages/admin/AdminActivity'
import AdminProfile from '../pages/admin/AdminProfile'

// Sidebar, grouped by purpose
const adminNavGroups = [
  {
    label: 'Overview',
    items: [{ to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true }],
  },
  {
    label: 'Management',
    items: [
      { to: '/admin/shops', label: 'Shops', icon: Store },
      { to: '/admin/shop-admins', label: 'Shop admins', icon: UserCog },
    ],
  },
  {
    label: 'Insights',
    items: [
      { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
      { to: '/admin/activity', label: 'Activity log', icon: Activity },
    ],
  },
  {
    label: 'Account',
    items: [{ to: '/admin/profile', label: 'My profile', icon: UserCircle }],
  },
]

export default function AdminPortal() {
  return (
    // Paths here are relative to /admin (e.g. "shops" = /admin/shops)
    <Routes>
      <Route element={<ProtectedRoute role="super_admin" loginPath="/login" />}>
        <Route element={<DashboardLayout navGroups={adminNavGroups} portalName="Main Admin" />}>
          <Route index element={<AdminDashboard />} />
          <Route path="shops" element={<ShopsList />} />
          <Route path="shops/new" element={<AddShop />} />
          {/* One shop: tabs, each its own page. Opening a shop shows its analytics first. */}
          <Route path="shops/:shopId" element={<ShopSection />}>
            <Route index element={<ShopAnalyticsTab />} />
            <Route path="details" element={<ShopDetails />} />
            <Route path="customers" element={<ShopCustomersTab />} />
            <Route path="customers/:customerId" element={<ShopCustomerDetailsTab />} />
            <Route path="qr" element={<ShopQRTab />} />
            {/* Old address of the Analytics tab */}
            <Route path="analytics" element={<Navigate to=".." relative="path" replace />} />
          </Route>
          <Route path="shops/:shopId/edit" element={<EditShop />} />
          <Route path="shop-admins" element={<AdminShopAdmins />} />
          <Route path="analytics" element={<AdminAnalytics />} />
          <Route path="activity" element={<AdminActivity />} />
          <Route path="profile" element={<AdminProfile />} />
        </Route>
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
