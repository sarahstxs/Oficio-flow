import { renderQuoteImage, type QuoteImageData } from './render-quote-image'

self.onmessage = async ({ data }: MessageEvent<{ data: QuoteImageData; logo?: ImageBitmap }>) => {
  try {
    const canvas = new OffscreenCanvas(1, 1)
    renderQuoteImage(canvas, data.data, data.logo)
    self.postMessage(await canvas.convertToBlob({ type: 'image/png' }))
  } catch {
    self.postMessage(null)
  }
}
