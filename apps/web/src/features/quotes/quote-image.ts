import { currency } from '../orders/pages/order-demo'
import { lineTotal, productExtras, type QuoteDraft } from './quote-draft'

export async function downloadQuoteImage(draft: QuoteDraft, facts: string[][], scheduling: string) {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas indisponível.')

  const width = 720
  const padding = 40
  const contentWidth = width - padding * 2
  const entries = [
    { text: 'Ofício · Orçamento', heading: true },
    { text: draft.client?.name ?? '', heading: true },
    { text: scheduling },
    ...draft.lines.flatMap((line) => {
      const extras = productExtras.filter(({ id }) => line.extras.includes(id)).map(({ label }) => label)
      const options = [line.flavor, ...extras, line.description].filter(Boolean).join(' · ')
      return [
        { text: `${line.product.name} × ${line.quantity} — ${currency.format(lineTotal(line) / 100)}`, heading: true },
        ...(options ? [{ text: options }] : []),
      ]
    }),
    ...facts.map(([label, value]) => ({ text: `${label} ${value}` })),
    ...(draft.notes ? [{ text: `Observações: ${draft.notes}` }] : []),
  ]
  const lines = entries.flatMap(({ text, heading }) => {
    const font = heading ? 'bold 25px Arial' : '21px Arial'
    ctx.font = font
    const wrapped: string[] = []
    let line = ''
    for (const word of text.split(/\s+/)) {
      const next = line ? `${line} ${word}` : word
      if (line && ctx.measureText(next).width > contentWidth) {
        wrapped.push(line)
        line = word
      } else {
        line = next
      }
    }
    wrapped.push(line)
    return wrapped.map((text) => ({ text, font, heading }))
  })

  const height = padding * 2 + lines.length * 36 + 12
  canvas.width = width * 2
  canvas.height = height * 2
  ctx.scale(2, 2)
  ctx.fillStyle = '#f2eef6'
  ctx.fillRect(0, 0, width, height)
  ctx.textBaseline = 'top'
  lines.forEach(({ text, font, heading }, index) => {
    ctx.font = font
    ctx.fillStyle = heading ? '#503013' : '#393838'
    ctx.fillText(text, padding, padding + index * 36, contentWidth)
  })

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((image) => image ? resolve(image) : reject(new Error('PNG indisponível.')), 'image/png')
  })
  const url = URL.createObjectURL(blob)
  try {
    const link = document.createElement('a')
    link.href = url
    link.download = 'orcamento-oficio.png'
    link.click()
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
}
