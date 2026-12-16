import type { Client } from './client-pages'

export const sampleClients: Client[] = [1, 2, 3, 4].map((id) => ({
  id: String(id),
  name: 'Marina Silva',
  phone: '(11) 95677-6155',
  email: 'Marina.silva@gmail.com.br',
  orders: 12,
  active: id !== 4,
}))

export const clientsStorageKey = 'oficio:created-clients'

export function readCreatedClients(): Client[] {
  try {
    const stored: unknown = JSON.parse(window.localStorage.getItem(clientsStorageKey) ?? '[]')
    if (!Array.isArray(stored)) return []
    return stored.filter((client) => (
      typeof client?.id === 'string' && typeof client.name === 'string' && typeof client.phone === 'string'
      && typeof client.orders === 'number' && typeof client.active === 'boolean'
      && (client.email === undefined || typeof client.email === 'string')
      && (client.initialNotes === undefined || typeof client.initialNotes === 'string')
    ))
  } catch {
    return []
  }
}

export function matchesClientSearch(client: Client, search: string) {
  const query = normalizeSearch(search)
  return normalizeSearch(client.name).includes(query)
    || client.phone.includes(query)
    || (/^\d+$/.test(query) && client.phone.replace(/\D/g, '').includes(query))
}

function normalizeSearch(value: string) {
  return value.trim().toLocaleLowerCase('pt-BR').normalize('NFD').replace(/\p{Diacritic}/gu, '')
}
