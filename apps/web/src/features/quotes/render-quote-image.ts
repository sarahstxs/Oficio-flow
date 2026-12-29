export type QuoteImageData = {
  business: string
  contact?: string
  client: string
  scheduling: string
  delivery: string
  address: string
  items: { name: string; quantity: string; detail: string; amount: string }[]
  subtotal: string
  extras: string
  discount: string
  freight: string
  total: string
  deposit: string
  payment: string
  validUntil?: string
  notes?: string
}

export function renderQuoteImage(canvas: HTMLCanvasElement | OffscreenCanvas, data: QuoteImageData, logo?: ImageBitmap) {
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas indisponível.')

  const width = 720
  const pad = 38
  const inner = width - pad * 2
  const brown = '#43250f'
  const purple = '#69449a'
  const muted = '#665c6b'
  const paint: (() => void)[] = []
  const box = (x: number, y: number, w: number, h: number, color: string, radius = 0) => {
    paint.push(() => {
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.roundRect(x, y, w, h, radius)
      ctx.fill()
    })
  }
  const font = (size: number, bold = false) => `${bold ? 'bold ' : ''}${size}px Arial, sans-serif`
  const wrap = (value: string, size: number, bold: boolean, max: number) => {
    ctx.font = font(size, bold)
    const lines: string[] = []
    for (const paragraph of value.split('\n')) {
      let line = ''
      for (const word of paragraph.split(/\s+/)) {
        const next = line ? `${line} ${word}` : word
        if (line && ctx.measureText(next).width > max) {
          lines.push(line)
          line = ''
        }
        for (const char of (line ? ` ${word}` : word)) {
          if (line && ctx.measureText(line + char).width > max) {
            lines.push(line)
            line = ''
          }
          line += char
        }
      }
      lines.push(line)
    }
    return lines
  }
  const label = (value: string, x: number, y: number, max: number, size: number, color: string, bold = false) => {
    const lines = wrap(value, size, bold, max)
    const step = Math.ceil(size * 1.32)
    lines.forEach((line, index) => paint.push(() => {
      ctx.font = font(size, bold)
      ctx.fillStyle = color
      ctx.textBaseline = 'top'
      ctx.fillText(line, x, y + index * step)
    }))
    return lines.length * step
  }
  const right = (value: string, x: number, y: number, size: number, color: string, bold = false) => {
    paint.push(() => {
      ctx.font = font(size, bold)
      ctx.fillStyle = color
      ctx.textBaseline = 'top'
      ctx.textAlign = 'right'
      ctx.fillText(value, x, y)
      ctx.textAlign = 'left'
    })
  }
  box(0, 0, width, 8, purple)
  let y = 30
  const logoWidth = logo ? 76 : 0
  if (logo) {
    box(pad, y, 76, 76, '#ffffff', 18)
    const scale = Math.min(64 / logo.width, 64 / logo.height)
    paint.push(() => ctx.drawImage(logo, pad + (76 - logo.width * scale) / 2, 30 + (76 - logo.height * scale) / 2, logo.width * scale, logo.height * scale))
  }
  const brandHeight = label(data.business, pad + (logo ? logoWidth + 15 : 0), y, inner - (logo ? logoWidth + 15 : 0), 26, brown, true)
  y += Math.max(logo ? 76 : 0, brandHeight) + 18
  if (data.contact) y += label(data.contact, pad, y, inner, 17, muted) + 10
  y += 8
  box(pad, y, inner, 2, '#e4dbe9')
  y += 22
  y += label('ORÇAMENTO', pad, y, inner, 16, purple, true) + 6
  y += label(data.client, pad, y, inner, 34, brown, true) + 18

  const heroY = y
  box(pad, heroY, inner, 100, brown, 20)
  label('Valor total', pad + 22, heroY + 15, inner - 44, 18, '#e9d8ef')
  label(data.total, pad + 22, heroY + 40, inner - 44, 34, '#ffffff', true)
  y += 122

  y += label('Itens do orçamento', pad, y, inner, 24, brown, true) + 10
  for (const item of data.items) {
    const start = y
    const insertion = paint.length
    y += 14
    y += label(item.name, pad + 16, y, inner - 195, 21, brown, true)
    right(item.amount, width - pad - 16, start + 14, 20, purple, true)
    y += label(item.quantity, pad + 16, y + 3, inner - 32, 17, muted) + 3
    if (item.detail) y += label(item.detail, pad + 16, y + 3, inner - 32, 17, muted) + 3
    y += 12
    const card: (() => void)[] = []
    const end = paint.length
    box(pad, start, inner, y - start, '#ffffff', 14)
    card.push(paint.pop()!)
    paint.splice(insertion, 0, ...card)
    if (paint.length !== end + 1) throw new Error('Falha ao montar item.')
    y += 8
  }
  y += 12
  y += label('Resumo de valores', pad, y, inner, 24, brown, true) + 10
  const rows = [
    ['Itens', data.subtotal], ['Extras', data.extras], ['Desconto', data.discount],
    ['Taxa de entrega', data.freight], ['Entrada combinada', data.deposit],
  ]
  const summaryY = y
  const summaryIndex = paint.length
  y += 12
  for (const [name, value] of rows) {
    label(name, pad + 16, y, inner - 200, 18, muted)
    right(value, width - pad - 16, y, 18, brown, true)
    y += 30
  }
  y += 8
  box(pad, summaryY, inner, y - summaryY, '#ffffff', 14)
  paint.splice(summaryIndex, 0, paint.pop()!)
  y += 22
  y += label('Entrega e pagamento', pad, y, inner, 24, brown, true) + 8
  y += label(`${data.delivery} · ${data.scheduling}`, pad, y, inner, 20, brown, true) + 4
  y += label(data.address, pad, y, inner, 18, muted) + 4
  y += label(`Pagamento: ${data.payment}`, pad, y, inner, 18, muted) + 4
  if (data.validUntil) y += label(`Válido até: ${data.validUntil}`, pad, y, inner, 18, muted) + 4
  if (data.notes) {
    y += 14
    y += label('Observações', pad, y, inner, 21, brown, true) + 4
    y += label(data.notes, pad, y, inner, 18, muted) + 4
  }
  y += 20
  box(pad, y, inner, 2, '#e4dbe9')
  y += 12
  y += label('Ofício · Seu negócio com mais leveza', pad, y, inner, 16, purple, true) + 24
  const height = Math.ceil(y)
  if (height * 2 > 30000) throw new Error('Orçamento muito longo para uma imagem.')
  canvas.width = width * 2
  canvas.height = height * 2
  ctx.scale(2, 2)
  ctx.fillStyle = '#f5eff8'
  ctx.fillRect(0, 0, width, height)
  paint.forEach((draw) => draw())
}
