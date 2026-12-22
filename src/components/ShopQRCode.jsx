// A shop's unique QR code inside a scanner frame, with Download poster / Copy link / Open.
// variant="card" (default) renders its own card and title; variant="plain" renders just the content.
import { useEffect, useRef, useState } from 'react'
import { QRCodeCanvas } from 'qrcode.react'
import { Check, Copy, Download, ExternalLink, Printer, QrCode } from 'lucide-react'
import { getRegistrationUrl } from '../utils/helpers'
import { copyText } from '../utils/clipboard'
import { PRINT_LAYOUTS, drawPoster, posterFileName, printPoster } from '../utils/poster'
import { useEscapeKey } from '../hooks/useEscapeKey'
import { mainSiteUrlMissing } from '../utils/site'
import Alert from './ui/Alert'
import DropIcon from './ui/DropIcon'

const NAVY = '#10243B'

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

export default function ShopQRCode({ shopId, shopName, variant = 'card', size = 196 }) {
  const qrWrapper = useRef(null)
  const [copyState, setCopyState] = useState('idle') // idle | copied | failed
  const url = getRegistrationUrl(shopId)

  // Builds a printable poster (brand header + shop name + QR) and downloads it as PNG
  function downloadPoster() {
    const poster = drawPoster(qrWrapper.current.querySelector('canvas'), shopName)
    const link = document.createElement('a')
    link.download = posterFileName(shopName)
    link.href = poster.toDataURL('image/png')
    link.click()
  }

  // ----- Print menu -----
  const [printOpen, setPrintOpen] = useState(false)
  const printBox = useRef(null)
  useEscapeKey(printOpen, () => setPrintOpen(false))
  useEffect(() => {
    if (!printOpen) return
    const onDown = (e) => {
      if (!printBox.current?.contains(e.target)) setPrintOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('touchstart', onDown)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('touchstart', onDown)
    }
  }, [printOpen])

  function printAs(layout) {
    setPrintOpen(false)
    printPoster(drawPoster(qrWrapper.current.querySelector('canvas'), shopName), layout)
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

      {/* Download on top; Copy link, Open and Print below in three equal buttons */}
      <div className="mt-4 grid grid-cols-3 gap-2">
        <button className="btn btn-primary col-span-3" onClick={downloadPoster}>
          <Download className="h-4 w-4" /> Download poster
        </button>
        <button className="btn btn-secondary min-w-0 px-2" onClick={copyLink}>
          {copyState === 'copied' ? <Check className="h-4 w-4 text-emerald-600 max-sm:hidden" /> : <Copy className="h-4 w-4 max-sm:hidden" />}
          {copyState === 'copied' ? 'Copied' : copyState === 'failed' ? 'Copy failed' : 'Copy link'}
        </button>
        <a className="btn btn-secondary min-w-0 px-2" href={url} target="_blank" rel="noreferrer">
          <ExternalLink className="h-4 w-4 max-sm:hidden" /> Open
        </a>
        {/* Print: small button with a choice of paper layout */}
        <div ref={printBox} className="relative min-w-0">
          <button
            type="button"
            className="btn btn-secondary w-full px-2"
            onClick={() => setPrintOpen((o) => !o)}
            aria-haspopup="menu"
            aria-expanded={printOpen}
          >
            <Printer className="h-4 w-4 max-sm:hidden" /> Print
          </button>
          {printOpen && (
            <div role="menu" className="absolute right-0 bottom-full z-30 mb-2 w-48 rounded-xl border border-line bg-white p-1.5 shadow-lift">
              {PRINT_LAYOUTS.map((l) => (
                <button
                  key={l.value}
                  type="button"
                  role="menuitem"
                  onClick={() => printAs(l.value)}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-navy-800 hover:bg-brand-50"
                >
                  <Printer className="h-4 w-4 text-slate-400" /> {l.label}
                </button>
              ))}
            </div>
          )}
        </div>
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
