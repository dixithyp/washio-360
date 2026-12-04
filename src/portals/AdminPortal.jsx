// ADMIN SITE (e.g. washio-360-admin.web.app): only the Main Admin portal.
// Loaded as its own download, so shop owners and customers never fetch this code.
// Every page here is behind ProtectedRoute (browser check) AND Firestore security rules
// (server check), so data stays protected even if someone opens a URL directly.
import { Navigate, Route, Routes } from 'react-router-dom'
import { Activity, BarChart3, LayoutDashboard, Store, UserCircle, UserCog } from 'lucide-react'
import { AuthProvider } from '../context/AuthContext'
import ProtectedRoute from '../components/ProtectedRoute'
import DashboardLayout from '../components/layout/DashboardLayout'
import NotFound from '../pages/NotFound'
import AdminLogin from '../pages/admin/AdminLogin'
import AdminDashboard from '../pages/admin/AdminDashboard'
import ShopsList from '../pages/admin/ShopsList'
import AddShop from '../pages/admin/AddShop'
import EditShop from '../pages/admin/EditShop'
import ShopSection from '../pages/admin/ShopSection'
import ShopDetails from '../pages/admin/ShopDetails'
import ShopCustomersTab from '../pages/admin/ShopCustomersTab'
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
    <AuthProvider>
      <Routes>
        <Route path="/" element={<Navigate to="/admin" replace />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route element={<ProtectedRoute role="super_admin" loginPath="/admin/login" />}>
          <Route element={<DashboardLayout navGroups={adminNavGroups} portalName="Main Admin" />}>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/shops" element={<ShopsList />} />
            <Route path="/admin/shops/new" element={<AddShop />} />
            {/* One shop: tabs, each its own page */}
            <Route path="/admin/shops/:shopId" element={<ShopSection />}>
              <Route index element={<ShopDetails />} />
              <Route path="customers" element={<ShopCustomersTab />} />
              <Route path="qr" element={<ShopQRTab />} />
              <Route path="analytics" element={<ShopAnalyticsTab />} />
            </Route>
            <Route path="/admin/shops/:shopId/edit" element={<EditShop />} />
            <Route path="/admin/shop-admins" element={<AdminShopAdmins />} />
            <Route path="/admin/analytics" element={<AdminAnalytics />} />
            <Route path="/admin/activity" element={<AdminActivity />} />
            <Route path="/admin/profile" element={<AdminProfile />} />
          </Route>
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </AuthProvider>
  )
}
