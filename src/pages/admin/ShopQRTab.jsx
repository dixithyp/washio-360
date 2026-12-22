// Shop → QR code tab: this shop's registration QR code, poster download and printing.
import { useOutletContext } from 'react-router-dom'
import ShopQRCode from '../../components/ShopQRCode'
import Alert from '../../components/ui/Alert'

export default function ShopQRTab() {
  const { shop } = useOutletContext()
  return (
    <div className="mx-auto max-w-xl">
      {!shop.active && (
        <div className="mb-4">
          <Alert>This shop is inactive, so its QR code is not accepting registrations right now.</Alert>
        </div>
      )}
      <ShopQRCode shopId={shop.id} shopName={shop.name} />
    </div>
  )
}
