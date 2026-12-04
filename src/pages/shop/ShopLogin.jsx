import LoginCard from '../../components/LoginCard'

export default function ShopLogin() {
  return (
    <LoginCard
      title="Login"
      subtitle="View the customers registered at your shop."
      role="shop_admin"
      redirectTo="/shop"
    />
  )
}
