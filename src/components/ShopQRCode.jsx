// A shop's unique QR code inside a scanner frame, with Download poster / Copy link / Open.
// variant="card" (default) renders its own card and title; variant="plain" renders just the content.
import { useRef, useState } from 'react'
import { QRCodeCanvas } from 'qrcode.react'
import { Check, Copy, Download, ExternalLink, QrCode } from 'lucide-react'
import { getRegistrationUrl } from '../utils/helpers'
import { copyText } from '../utils/clipboard'
import { mainSiteUrlMissing } from '../utils/site'
import Alert from './ui/Alert'
import DropIcon from './ui/DropIcon'

const NAVY = '#10243B'
const ELECTRIC = '#168BDF'
const ICE = '#EAF4FC'

// Four corner brackets, like a camera scanner
function ScanFrame({ children }) {
  const corner = 'absolute h-6 w-6 border-brand-500'
  return (
    <div className="relative min-w-0 p-2.5 sm:p-3">
      <span className={`${corner} top-0 left-0 rounded-tl-xl border-t-[3px] border-l-[3px]`} />
      <span className={`${corner} top-0 right-0 rounded-tr-xl border-t-[3px] border-r-[3px]`} />
      <span className={`${corner} bottom-0 left-0 rounded-bl-xl border-b-[3px] border-l-[3px]`} />
      <span className={`${corner} right-0 bottom-0 rounded-br-xl border-r-[3px] border-b-[3px]`} />
      <div className="rounded-xl bg-white p-2.5 shadow-soft sm:p-3">{children}</div>
    </div>
  )
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

export default function ShopQRCode({ shopId, shopName, variant = 'card', size = 196 }) {
  const qrWrapper = useRef(null)
  const [copyState, setCopyState] = useState('idle') // idle | copied | failed
  const url = getRegistrationUrl(shopId)

  // Builds a printable poster (brand header + shop name + QR) and downloads it as PNG
  function downloadPoster() {
    const qrCanvas = qrWrapper.current.querySelector('canvas')
    const W = 800
    const H = 1080
    const poster = document.createElement('canvas')
    poster.width = W
    poster.height = H
    const ctx = poster.getContext('2d')

    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(0, 0, W, H)

    // Navy header
    ctx.fillStyle = NAVY
    ctx.fillRect(0, 0, W, 220)
    // Water drop mark
    ctx.fillStyle = ELECTRIC
    ctx.beginPath()
    ctx.moveTo(W / 2, 46)
    ctx.bezierCurveTo(W / 2 - 28, 84, W / 2 - 30, 100, W / 2 - 30, 112)
    ctx.arc(W / 2, 112, 30, Math.PI, 0, true)
    ctx.bezierCurveTo(W / 2 + 30, 100, W / 2 + 28, 84, W / 2, 46)
    ctx.fill()

    ctx.textAlign = 'center'
    ctx.fillStyle = '#FFFFFF'
    ctx.font = '800 44px "Plus Jakarta Sans", Inter, sans-serif'
    ctx.fillText('Washio 360', W / 2, 182)

    // Shop name
    ctx.fillStyle = NAVY
    ctx.font = '700 46px "Plus Jakarta Sans", Inter, sans-serif'
    ctx.fillText(shopName.length > 26 ? shopName.slice(0, 25) + '…' : shopName, W / 2, 310)

    // QR on an ice-blue tile
    ctx.fillStyle = ICE
    roundRect(ctx, (W - 600) / 2, 350, 600, 600, 36)
    ctx.fill()
    ctx.drawImage(qrCanvas, (W - 520) / 2, 390, 520, 520)

    ctx.fillStyle = ELECTRIC
    ctx.font = '600 30px Inter, sans-serif'
    ctx.fillText('Scan to register your vehicle', W / 2, 1000)
    ctx.fillStyle = '#64748B'
    ctx.font = '500 22px Inter, sans-serif'
    ctx.fillText('Scan. Wash. Shine.', W / 2, 1040)

    const link = document.createElement('a')
    link.download = `washio360-qr-${shopName.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.png`
    link.href = poster.toDataURL('image/png')
    link.click()
  }

  async function copyLink() {
    setCopyState((await copyText(url)) ? 'copied' : 'failed')
    setTimeout(() => setCopyState('idle'), 2000)
  }

  const body = (
    <>
      {mainSiteUrlMissing && (
        <div className="mb-4">
          <Alert>
            VITE_PUBLIC_APP_URL is not set, so this QR code points to the admin site and will not work for customers.
            Set it in .env (e.g. https://washio-360.web.app), then rebuild and deploy.
          </Alert>
        </div>
      )}

      <div className="flex justify-center rounded-2xl bg-brand-50 px-3 py-5 sm:py-6">
        <ScanFrame>
          {/* Shrinks on very small screens, never grows past `size` */}
          <QRCodeCanvas
            value={url}
            size={size}
            level="M"
            fgColor={NAVY}
            marginSize={1}
            style={{ width: '100%', height: 'auto', maxWidth: size, display: 'block' }}
          />
        </ScanFrame>
      </div>

      {/* Hidden high-resolution copy used for the poster download */}
      <div ref={qrWrapper} className="hidden">
        <QRCodeCanvas value={url} size={1024} level="M" fgColor={NAVY} marginSize={2} />
      </div>

      <p className="mt-4 truncate rounded-xl bg-surface px-3 py-2 text-center font-mono text-xs text-slate-500 ring-1 ring-line" title={url}>
        {url}
      </p>

      {/* Buttons wrap onto new lines when the card is narrow */}
      <div className="mt-4 flex flex-wrap gap-2">
        <button className="btn btn-primary min-w-[11rem] flex-[2_1_auto]" onClick={downloadPoster}>
          <Download className="h-4 w-4" /> Download poster
        </button>
        <button className="btn btn-secondary flex-1" onClick={copyLink}>
          {copyState === 'copied' ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
          {copyState === 'copied' ? 'Copied' : copyState === 'failed' ? 'Copy failed' : 'Copy link'}
        </button>
        <a className="btn btn-secondary flex-1" href={url} target="_blank" rel="noreferrer">
          <ExternalLink className="h-4 w-4" /> Open
        </a>
      </div>
    </>
  )

  if (variant === 'plain') return body

  return (
    <div className="card p-4 sm:p-6">
      <div className="mb-5 flex items-center gap-3">
        <DropIcon icon={QrCode} size="sm" />
        <div>
          <h2 className="text-base font-bold">Registration QR code</h2>
          <p className="text-sm text-slate-500">Print it and display it at the shop counter.</p>
        </div>
      </div>
      {body}
    </div>
  )
}
