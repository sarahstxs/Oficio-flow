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
  feeMode?: 'automatic' | 'manual' | 'waived'
}

export function calculateFreight(roundTripKm: number, rateCents: number) {
  return Math.round(roundTripKm * rateCents)
}

export function formatQuoteAddress(address: QuoteAddress) {
  const street = [address.street, address.number, address.complement].filter(Boolean).join(', ')
  return `${street} - ${address.district}, ${address.city} - ${address.state}, ${address.zip}`
}
