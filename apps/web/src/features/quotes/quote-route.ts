type Coordinates = { longitude: number; latitude: number }
export type RouteAddress = { street: string; streetNumber: string; city: string; stateCode: string }
export type QuoteRoute = { oneWayKm: number; roundTripKm: number }

const routeService = (import.meta.env.VITE_OSRM_BASE_URL?.trim()
  || (import.meta.env.DEV ? 'https://router.project-osrm.org' : '')).replace(/\/+$/, '')

const addressService = (import.meta.env.VITE_PHOTON_BASE_URL?.trim()
  || (import.meta.env.DEV ? 'https://photon.komoot.io' : '')).replace(/\/+$/, '')

const coordinateCache = new Map<string, { coordinates: Coordinates; expiresAt: number }>()
const coordinateTtl = 30 * 60 * 1000
const maxCachedCeps = 64

export function normalizeCep(value: string) {
  return /^\d{5}-?\d{3}$/.test(value.trim()) ? value.trim().replace('-', '') : ''
}

export async function measureQuoteRoute(origin: string, destination: string, signal: AbortSignal,
  addresses?: { origin: RouteAddress; destination: RouteAddress },
): Promise<QuoteRoute> {
  if (!routeService) {
    throw new Error('O serviço de rotas ainda não foi configurado para este ambiente.')
  }

  const fromCep = normalizeCep(origin)
  const toCep = normalizeCep(destination)
  if (!fromCep || !toCep) throw new Error('Informe CEPs válidos para calcular o frete.')

  const points = fromCep === toCep
    ? undefined
    : await Promise.all([locateCep(fromCep, 'do negócio', signal), locateCep(toCep, 'de entrega', signal)])
  let start = points ? coordinatePair(points[0]) : ''
  let end = points ? coordinatePair(points[1]) : ''

  if (start === end) {
    if (!addresses) throw new Error('Preencha a rua e o número dos dois endereços para distinguir as localizações.')
    if (!addressService) throw new Error('A localização por rua e número ainda não está configurada.')
    const [from, to] = await Promise.all([
      locateAddress(addresses.origin, 'do negócio', signal),
      locateAddress(addresses.destination, 'de entrega', signal),
    ])
    start = coordinatePair(from)
    end = coordinatePair(to)
    if (start === end) throw new Error('Os endereços apontam para o mesmo local.')
  }
  const response = await fetch(`${routeService}/route/v1/driving/${start};${end};${start}?overview=false&steps=false`, { signal })
  if (!response.ok) throw new Error('Não foi possível calcular a rota de entrega.')

  const result = await response.json()
  const route = result.routes?.[0]
  const outbound = route?.legs?.[0]?.distance
  const inbound = route?.legs?.[1]?.distance
  if (result.code !== 'Ok' || !Number.isFinite(outbound) || !Number.isFinite(inbound) || outbound <= 0 || inbound <= 0) {
    throw new Error('Não encontramos uma rota de carro entre essas localizações.')
  }

  return { oneWayKm: outbound / 1000, roundTripKm: (outbound + inbound) / 1000 }
}

type AddressMatch = {
  geometry?: { coordinates?: [number, number] }
  properties?: { street?: string; housenumber?: string; city?: string }
}

function coordinatePair({ longitude, latitude }: Coordinates) {
  return `${longitude},${latitude}`
}

function normalizePlace(value: string) {
  return value.trim().normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/^av\.?\s+/, 'avenida ').replace(/^r\.?\s+/, 'rua ')
    .replace(/\s+/g, ' ')
}

async function locateAddress(address: RouteAddress, label: string, signal: AbortSignal): Promise<Coordinates> {
  const query = new URLSearchParams({
    q: `${address.street} ${address.streetNumber}, ${address.city}, ${address.stateCode}, Brasil`,
    countrycode: 'BR', limit: '5',
  })
  const response = await fetch(`${addressService}/api/?${query}`, { signal, referrerPolicy: 'no-referrer' })
  if (!response.ok) throw new Error('O serviço de localização por endereço não respondeu.')
  const { features } = await response.json() as { features?: AddressMatch[] }
  const match = features?.find(({ properties }) => properties?.housenumber === address.streetNumber.trim()
    && normalizePlace(properties.street ?? '') === normalizePlace(address.street)
    && normalizePlace(properties.city ?? '') === normalizePlace(address.city))
  const longitude = readCoordinate(match?.geometry?.coordinates?.[0], 180)
  const latitude = readCoordinate(match?.geometry?.coordinates?.[1], 90)
  if (longitude === undefined || latitude === undefined) {
    throw new Error(`Não foi possível localizar a rua e o número do endereço ${label}.`)
  }
  return { longitude, latitude }
}

async function locateCep(cep: string, label: string, signal: AbortSignal): Promise<Coordinates> {
  signal.throwIfAborted()
  const cached = coordinateCache.get(cep)
  if (cached && cached.expiresAt > Date.now()) return cached.coordinates
  coordinateCache.delete(cep)

  let longitude: number | undefined
  let latitude: number | undefined
  try {
    const response = await fetch(`https://cep.awesomeapi.com.br/json/${cep}`, { signal })
    if (response.ok) {
      const point = await response.json()
      longitude = readCoordinate(point.lng, 180)
      latitude = readCoordinate(point.lat, 90)
    }
  } catch {
    signal.throwIfAborted()
  }
  if (longitude === undefined || latitude === undefined) {
    const response = await fetch(`https://brasilapi.com.br/api/cep/v2/${cep}`, { signal })
    if (!response.ok) throw new Error(`Não foi possível consultar o CEP ${label}.`)
    const { location } = await response.json()
    longitude = readCoordinate(location?.coordinates?.longitude, 180)
    latitude = readCoordinate(location?.coordinates?.latitude, 90)
  }
  if (longitude === undefined || latitude === undefined) {
    throw new Error(`O CEP ${label} não retornou coordenadas para calcular a rota.`)
  }
  const coordinates = { longitude, latitude }
  if (coordinateCache.size >= maxCachedCeps) {
    const oldest = coordinateCache.keys().next()
    if (!oldest.done) coordinateCache.delete(oldest.value)
  }
  coordinateCache.set(cep, { coordinates, expiresAt: Date.now() + coordinateTtl })
  return coordinates
}

function readCoordinate(value: unknown, limit: number) {
  if (typeof value !== 'number' && (typeof value !== 'string' || !value.trim())) return undefined
  const coordinate = Number(value)
  return Number.isFinite(coordinate) && Math.abs(coordinate) <= limit ? coordinate : undefined
}
