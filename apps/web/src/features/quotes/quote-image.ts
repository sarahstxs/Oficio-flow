import { lineTotal, selectedExtras, type QuoteDraft } from './quote-draft'
import { currency } from '../orders/pages/order-demo'
import { renderQuoteImage, type QuoteImageData } from './render-quote-image'
import type { QuotePreview } from '../orders/orders-api'
import type { Business } from '../auth/auth-api'

export async function generateQuoteImage(draft: QuoteDraft, preview: QuotePreview, scheduling: string, address: string, business: Business) {
  const money = (value: string) => currency.format(Number(value))
  const totals = preview.totals
  const data: QuoteImageData = {
    business: business.businessName,
    contact: [business.phone, business.instagramHandle, business.contactEmail].filter(Boolean).join(' · '),
    client: draft.client?.name ?? '',
    scheduling,
    delivery: draft.delivery,
    address,
    items: draft.lines.map((line) => ({
      name: line.product.name,
      quantity: `Quantidade: ${line.quantity.toLocaleString('pt-BR')} · ${line.product.unit}`,
      detail: [line.flavor, ...selectedExtras(line).map(({ label }) => label), line.description].filter(Boolean).join(' · '),
      amount: currency.format(lineTotal(line) / 100),
    })),
    subtotal: money(totals.subtotalAmount),
    extras: money(totals.extrasAmount),
    discount: money(totals.discountAmount),
    freight: money(totals.deliveryFee),
    total: money(totals.totalAmount),
    deposit: money(totals.depositAmount),
    payment: draft.payment,
    validUntil: draft.quoteValidUntil?.split('-').reverse().join('/'),
    notes: draft.notes,
  }
  const logo = await loadLogo(business.logoUrl)
  try {
    return await renderInWorker(data, logo).catch(() => {
      const canvas = document.createElement('canvas')
      renderQuoteImage(canvas, data, logo)
      return new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((image) => image ? resolve(image) : reject(new Error('PNG indisponível.')), 'image/png')
      })
    })
  } finally {
    logo?.close()
  }
}

export function quoteImageFile(blob: Blob, id?: string) {
  return new File([blob], `orcamento-oficio${id ? `-${id.slice(0, 8)}` : ''}.png`, { type: 'image/png' })
}

async function loadLogo(url?: string | null) {
  if (!url || typeof createImageBitmap === 'undefined') return undefined
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(5000), referrerPolicy: 'no-referrer', credentials: 'omit' })
    if (response.ok) return await createImageBitmap(await response.blob())
  } catch {
    // O nome do negócio continua disponível se a logo não carregar.
  }
  return undefined
}

async function renderInWorker(data: QuoteImageData, logo?: ImageBitmap): Promise<Blob> {
  if (typeof OffscreenCanvas === 'undefined' || typeof Worker === 'undefined') throw new Error('Worker indisponível.')
  const worker = new Worker(new URL('./quote-image.worker.ts', import.meta.url), { type: 'module' })
  try {
    return await new Promise<Blob>((resolve, reject) => {
      const fail = () => reject(new Error('Falha ao renderizar o PNG.'))
      worker.onmessage = ({ data: result }) => result instanceof Blob ? resolve(result) : fail()
      worker.onerror = fail
      worker.onmessageerror = fail
      worker.postMessage({ data, logo })
    })
  } finally {
    worker.terminate()
  }
}
