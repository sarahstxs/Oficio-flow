import { readCatalogValue } from '../catalog/components/catalog-storage'

export type QuoteAddress = {
  zip: string
  street: string
  district: string
  city: string
  state: string
  number: string
  complement?: string
}

export type QuoteFreight = {
  address: QuoteAddress
  distanceKnown?: boolean
  oneWayKm: number
  roundTripKm?: number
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

export function calculateFreight(roundTripKm: number, rateCents: number) {
  return Math.round(roundTripKm * rateCents)
}

export function formatQuoteAddress(address: QuoteAddress) {
  const street = [address.street, address.number, address.complement].filter(Boolean).join(', ')
  return `${street} - ${address.district}, ${address.city} - ${address.state}, ${address.zip}`
}
