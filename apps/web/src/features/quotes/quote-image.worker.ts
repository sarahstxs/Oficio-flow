import { renderQuoteImage, type QuoteImageEntry } from './render-quote-image'

self.onmessage = async ({ data }: MessageEvent<{ entries: QuoteImageEntry[]; logo?: ImageBitmap }>) => {
  try {
    const canvas = new OffscreenCanvas(1, 1)
    renderQuoteImage(canvas, data.entries, data.logo)
    self.postMessage(await canvas.convertToBlob({ type: 'image/png' }))
  } catch {
    self.postMessage(null)
  }
}
