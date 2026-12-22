import { useNavigate, useParams } from 'react-router-dom'
import PageHeader from '../../components/ui/PageHeader'
import ShopForm from '../../components/ShopForm'
import Alert from '../../components/ui/Alert'
import { Spinner } from '../../components/ui/Loader'
import { useShop } from '../../hooks/useShops'
import { updateShop } from '../../services/shopService'

export default function EditShop() {
  const { shopId } = useParams()
  const navigate = useNavigate()
  const { shop, loading, error } = useShop(shopId)

  async function handleUpdate(values) {
    await updateShop(shopId, values)
    navigate(`/admin/shops/${shopId}/details`) // back to the details just edited
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader breadcrumbs={[{ label: 'Overview', to: '/admin' }, { label: 'Shops', to: '/admin/shops' }, { label: shop?.name || 'Shop', to: `/admin/shops/${shopId}` }, { label: 'Edit' }]} eyebrow="Edit shop" title={shop?.name || 'Edit shop'} subtitle="Update the shop's details or pause QR registrations." />
      <Alert>{error}</Alert>
      {loading ? (
        <div className="flex justify-center p-12"><Spinner className="h-7 w-7" /></div>
      ) : !shop ? (
        <Alert>Shop not found.</Alert>
      ) : (
        // key makes the form reset if a different shop is opened
        <ShopForm key={shop.id} mode="edit" initialValues={shop} onSubmit={handleUpdate} submitLabel="Save changes" />
      )}
    </div>
  )
}
