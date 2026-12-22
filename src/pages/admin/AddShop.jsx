import { useNavigate } from 'react-router-dom'
import PageHeader from '../../components/ui/PageHeader'
import ShopForm from '../../components/ShopForm'
import { createShop } from '../../services/shopService'

export default function AddShop() {
  const navigate = useNavigate()

  async function handleCreate(values) {
    const shopId = await createShop(values)
    navigate(`/admin/shops/${shopId}/qr`, { replace: true }) // go to the new shop's QR code, ready to print
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader breadcrumbs={[{ label: 'Overview', to: '/admin' }, { label: 'Shops', to: '/admin/shops' }, { label: 'Add shop' }]} eyebrow="New shop" title="Add a washing shop" subtitle="Creates the shop, its admin login and its unique QR code in one step." />
      <ShopForm mode="create" onSubmit={handleCreate} submitLabel="Create shop" />
    </div>
  )
}
