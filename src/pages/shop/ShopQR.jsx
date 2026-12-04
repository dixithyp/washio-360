import PageHeader from '../../components/ui/PageHeader'
import ShopQRCode from '../../components/ShopQRCode'
import Alert from '../../components/ui/Alert'
import { Spinner } from '../../components/ui/Loader'
import { useAuth } from '../../context/AuthContext'
import { useShop } from '../../hooks/useShops'

export default function ShopQR() {
  const { profile } = useAuth()
  const { shop, loading, error } = useShop(profile.shopId)

  return (
    <div className="mx-auto max-w-xl">
      <PageHeader title="My QR code" subtitle="Download, print and display this QR code at your shop." />
      {loading ? (
        <div className="flex justify-center p-12"><Spinner className="h-7 w-7" /></div>
      ) : !shop ? (
        <Alert>{error || 'Shop not found.'}</Alert>
      ) : (
        <>
          {!shop.active && (
            <div className="mb-4">
              <Alert>Your shop is currently inactive, so this QR code is not accepting registrations. Contact the Washio 360 admin.</Alert>
            </div>
          )}
          <ShopQRCode shopId={shop.id} shopName={shop.name} />
        </>
      )}
    </div>
  )
}
