import { readCatalogValue } from '../catalog/components/catalog-storage'

export type QuoteAddress = {
  zip: string
  street: string
  district: string
  city: string
  state: string
  number: string
}

export type QuoteFreight = {
  address: QuoteAddress
  oneWayKm: number
  rateCents: number
  totalCents: number
}

export function readFreightRate() {
  const settings = readCatalogValue<{ rate?: string }>('oficio:business:information', {})
  const raw = (settings.rate ?? '2,50').trim().replace(/^R\$\s*/, '')
  const normalized = raw.includes(',') ? raw.replaceAll('.', '').replace(',', '.') : raw
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return undefined
  const cents = Math.round(Number(normalized) * 100)
  return Number.isSafeInteger(cents) ? cents : undefined
}

export function calculateFreight(oneWayKm: number, rateCents: number) {
  return Math.round(oneWayKm * 2 * rateCents)
}

export function formatQuoteAddress(address: QuoteAddress) {
  return `${address.street}, ${address.number} - ${address.district}, ${address.city} - ${address.state}, ${address.zip}`
}
