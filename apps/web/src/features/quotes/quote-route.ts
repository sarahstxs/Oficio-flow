type Coordinates = { longitude: number; latitude: number }
export type QuoteRoute = { oneWayKm: number; roundTripKm: number }

const routeService = (import.meta.env.VITE_OSRM_BASE_URL?.trim()
  || (import.meta.env.DEV ? 'https://router.project-osrm.org' : '')).replace(/\/+$/, '')

export function normalizeCep(value: string) {
  return /^\d{5}-?\d{3}$/.test(value.trim()) ? value.trim().replace('-', '') : ''
}

export async function measureQuoteRoute(origin: string, destination: string, signal: AbortSignal): Promise<QuoteRoute> {
  if (!routeService) {
    throw new Error('O serviço de rotas ainda não foi configurado para este ambiente.')
  }

  const fromCep = normalizeCep(origin)
  const toCep = normalizeCep(destination)
  if (!fromCep || !toCep) throw new Error('Informe CEPs válidos para calcular o frete.')

  const [from, to] = await Promise.all([
    locateCep(fromCep, 'do negócio', signal),
    locateCep(toCep, 'de entrega', signal),
  ])
  const start = `${from.longitude},${from.latitude}`
  const end = `${to.longitude},${to.latitude}`
  const response = await fetch(`${routeService}/route/v1/driving/${start};${end};${start}?overview=false&steps=false`, { signal })
  if (!response.ok) throw new Error('Não foi possível calcular a rota de entrega.')

  const result = await response.json()
  const route = result.routes?.[0]
  const outbound = route?.legs?.[0]?.distance
  const inbound = route?.legs?.[1]?.distance
  if (result.code !== 'Ok' || !Number.isFinite(outbound) || !Number.isFinite(inbound) || outbound < 0 || inbound < 0) {
    throw new Error('Não encontramos uma rota de carro entre esses CEPs.')
  }

  return { oneWayKm: outbound / 1000, roundTripKm: (outbound + inbound) / 1000 }
}

async function locateCep(cep: string, label: string, signal: AbortSignal): Promise<Coordinates> {
  const response = await fetch(`https://brasilapi.com.br/api/cep/v2/${cep}`, { signal })
  if (!response.ok) throw new Error(`Não foi possível consultar o CEP ${label}.`)

  const { location } = await response.json()
  const longitude = readCoordinate(location?.coordinates?.longitude, 180)
  const latitude = readCoordinate(location?.coordinates?.latitude, 90)
  if (longitude === undefined || latitude === undefined) {
    throw new Error(`O CEP ${label} não retornou coordenadas para calcular a rota.`)
  }
  return { longitude, latitude }
}

function readCoordinate(value: unknown, limit: number) {
  if (typeof value !== 'number' && (typeof value !== 'string' || !value.trim())) return undefined
  const coordinate = Number(value)
  return Number.isFinite(coordinate) && Math.abs(coordinate) <= limit ? coordinate : undefined
}
