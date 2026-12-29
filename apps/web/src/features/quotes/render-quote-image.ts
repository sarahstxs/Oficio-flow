export type QuoteImageEntry = { text: string; heading?: boolean }

export function renderQuoteImage(canvas: HTMLCanvasElement | OffscreenCanvas, entries: QuoteImageEntry[], logo?: ImageBitmap) {
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas indisponível.')

  const width = 720
  const padding = 40
  const contentWidth = width - padding * 2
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

  const logoSpace = logo ? 110 : 0
  const height = logoSpace + padding * 2 + lines.length * 36 + 12
  canvas.width = width * 2
  canvas.height = height * 2
  ctx.scale(2, 2)
  ctx.fillStyle = '#f2eef6'
  ctx.fillRect(0, 0, width, height)
  if (logo) {
    const scale = Math.min(220 / logo.width, 90 / logo.height, 1)
    ctx.drawImage(logo, padding, padding, logo.width * scale, logo.height * scale)
  }
  ctx.textBaseline = 'top'
  lines.forEach(({ text, font, heading }, index) => {
    ctx.font = font
    ctx.fillStyle = heading ? '#503013' : '#393838'
    ctx.fillText(text, padding, padding + logoSpace + index * 36, contentWidth)
  })
}
