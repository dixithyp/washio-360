import LoginCard from '../../components/LoginCard'

export default function AdminLogin() {
  return (
    <LoginCard
      title="Main Admin login"
      subtitle="Manage all washing shops on Washio 360."
      role="super_admin"
      redirectTo="/admin"
    />
  )
}
