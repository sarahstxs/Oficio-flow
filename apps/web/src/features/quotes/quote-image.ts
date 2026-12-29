import { isTutorial } from '../tutorial/tutorial-mode'
import { currency } from '../orders/pages/order-demo'
import { lineTotal, selectedExtras, type QuoteDraft } from './quote-draft'
import { renderQuoteImage, type QuoteImageEntry } from './render-quote-image'

export async function downloadQuoteImage(draft: QuoteDraft, facts: string[][], scheduling: string, logoUrl?: string | null) {
  const entries: QuoteImageEntry[] = [
    { text: 'Ofício · Orçamento', heading: true },
    { text: draft.client?.name ?? '', heading: true },
    { text: scheduling },
    ...draft.lines.flatMap((line) => {
      const extras = selectedExtras(line).map(({ label }) => label)
      const options = [line.flavor, ...extras, line.description].filter(Boolean).join(' · ')
      return [
        { text: `${line.product.name} × ${line.quantity} — ${currency.format(lineTotal(line) / 100)}`, heading: true },
        ...(options ? [{ text: options }] : []),
      ]
    }),
    ...facts.map(([label, value]) => ({ text: `${label} ${value}` })),
    ...(draft.notes ? [{ text: `Observações: ${draft.notes}` }] : []),
  ]

  const logo = await loadLogo(logoUrl)
  const blob = await renderInWorker(entries, logo).catch(() => {
    const canvas = document.createElement('canvas')
    renderQuoteImage(canvas, entries, logo)
    return new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((image) => image ? resolve(image) : reject(new Error('PNG indisponível.')), 'image/png')
    })
  }).finally(() => logo?.close())
  if (isTutorial) return blob
  const url = URL.createObjectURL(blob)
  try {
    const link = document.createElement('a')
    link.href = url
    link.download = 'orcamento-oficio.png'
    link.click()
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return blob
}

async function loadLogo(url?: string | null) {
  if (!url || typeof createImageBitmap === 'undefined') return undefined
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(5000), referrerPolicy: 'no-referrer', credentials: 'omit' })
    if (response.ok) return await createImageBitmap(await response.blob())
  } catch {
    // Keep quote export available when the logo cannot be downloaded.
  }
  return undefined
}

async function renderInWorker(entries: QuoteImageEntry[], logo?: ImageBitmap): Promise<Blob> {
  if (typeof OffscreenCanvas === 'undefined' || typeof Worker === 'undefined') {
    throw new Error('Renderização em segundo plano indisponível.')
  }

  const worker = new Worker(new URL('./quote-image.worker.ts', import.meta.url), { type: 'module' })
  try {
    return await new Promise<Blob>((resolve, reject) => {
      const fail = () => reject(new Error('Falha ao renderizar o PNG em segundo plano.'))
      worker.onmessage = ({ data }) => data instanceof Blob ? resolve(data) : fail()
      worker.onerror = fail
      worker.onmessageerror = fail
      worker.postMessage({ entries, logo })
    })
  } finally {
    worker.terminate()
  }
}
