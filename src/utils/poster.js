// Draws the printable Washio 360 QR poster (brand header + shop name + QR) on a canvas.
// Used by "Download poster" and by the Print QR section.
const NAVY = '#10243B'
const ELECTRIC = '#168BDF'
const ICE = '#EAF4FC'

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

// qrCanvas: a <canvas> holding the shop's QR code (ideally ~1024px for sharp printing)
export function drawPoster(qrCanvas, shopName) {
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

  return poster
}

export function posterFileName(shopName) {
  return `washio360-qr-${shopName.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.png`
}

// ---------- Printing ----------
export const PRINT_LAYOUTS = [
  { value: 'a4', label: 'A4 poster' },
  { value: 'a5', label: 'A5 poster' },
  { value: 'stickers', label: '4 stickers per A4' },
]

function printHtml(imgUrl, layout) {
  const isSticker = layout === 'stickers'
  const pageSize = layout === 'a5' ? 'A5 portrait' : 'A4 portrait'
  const imgs = Array.from({ length: isSticker ? 4 : 1 }, () => `<div class="cell"><img src="${imgUrl}" alt=""></div>`).join('')
  return `<!doctype html><html><head><meta charset="utf-8"><title>Washio 360 QR</title><style>
    @page { size: ${pageSize}; margin: ${isSticker ? '8mm' : '10mm'}; }
    * { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; }
    .sheet { display: grid; ${isSticker ? 'grid-template-columns: 1fr 1fr; gap: 6mm;' : ''} }
    .cell { display: flex; align-items: center; justify-content: center; break-inside: avoid; page-break-inside: avoid;
      height: ${isSticker ? '137mm' : layout === 'a5' ? '188mm' : '275mm'}; }
    .cell img { max-width: 100%; max-height: 100%; object-fit: contain; ${isSticker ? 'outline: 1px dashed #cbd5e1;' : ''} }
  </style></head><body><div class="sheet">${imgs}</div></body></html>`
}

// Prints a poster canvas in a hidden frame (no new tab or pop-up). Copies are chosen in the print dialog.
export function printPoster(poster, layout = 'a4') {
  const frame = document.createElement('iframe')
  frame.setAttribute('aria-hidden', 'true')
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden'
  document.body.appendChild(frame)
  const doc = frame.contentDocument
  doc.open()
  doc.write(printHtml(poster.toDataURL('image/png'), layout))
  doc.close()
  const images = Array.from(doc.images)
  return Promise.all(images.map((img) => (img.complete ? null : new Promise((r) => (img.onload = img.onerror = r))))).then(() => {
    frame.contentWindow.focus()
    frame.contentWindow.print()
    setTimeout(() => frame.remove(), 1000) // after the print dialog closes
  })
}
