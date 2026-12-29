type Snapshot = { data?: unknown; error?: string; updatedAt: number; revision: number }
type Pending = { controller: AbortController }

const empty: Snapshot = { updatedAt: 0, revision: 0 }
const snapshots = new Map<string, Snapshot>()
const pending = new Map<string, Pending>()
const listeners = new Map<string, Set<() => void>>()
const freshForMs = 15_000
const maxEntries = 100

function update(key: string, snapshot: Snapshot) {
  snapshots.delete(key)
  snapshots.set(key, snapshot)
  if (snapshots.size > maxEntries) {
    for (const oldest of snapshots.keys()) {
      if (!listeners.has(oldest) && !pending.has(oldest)) {
        snapshots.delete(oldest)
        break
      }
    }
  }
  listeners.get(key)?.forEach((listener) => listener())
}

export function readQuery(key: string) {
  return snapshots.get(key) ?? empty
}

export function subscribeQuery(key: string, listener: () => void) {
  const subscriptions = listeners.get(key) ?? new Set()
  subscriptions.add(listener)
  listeners.set(key, subscriptions)
  return () => {
    subscriptions.delete(listener)
    if (!subscriptions.size) listeners.delete(key)
  }
}

export async function refreshQuery<T>(
  key: string,
  load: (signal: AbortSignal) => Promise<T>,
  errorMessage: (error: unknown) => string,
) {
  const previous = readQuery(key)
  if (pending.has(key) || Date.now() - previous.updatedAt < freshForMs) return

  const request = { controller: new AbortController() }
  pending.set(key, request)
  const signal = AbortSignal.any([request.controller.signal, AbortSignal.timeout(20_000)])
  try {
    const data = await load(signal)
    if (pending.get(key) === request) {
      update(key, { data, updatedAt: Date.now(), revision: previous.revision })
    }
  } catch (error) {
    if (pending.get(key) === request) {
      update(key, { ...previous, error: errorMessage(error) })
    }
  } finally {
    if (pending.get(key) === request) pending.delete(key)
  }
}

function stop(key: string) {
  const request = pending.get(key)
  pending.delete(key)
  request?.controller.abort()
}

export function setQueryData<T>(key: string, data: T) {
  stop(key)
  update(key, { data, updatedAt: Date.now(), revision: readQuery(key).revision })
}

export function invalidateQueries(matches: (key: string) => boolean) {
  for (const key of new Set([...snapshots.keys(), ...pending.keys(), ...listeners.keys()])) {
    if (!matches(key)) continue
    stop(key)
    const previous = readQuery(key)
    update(key, { data: previous.data, updatedAt: 0, revision: previous.revision + 1 })
  }
}

export function clearQueries() {
  for (const key of pending.keys()) stop(key)
  snapshots.clear()
  for (const subscriptions of listeners.values()) subscriptions.forEach((listener) => listener())
}

export function invalidateAfterWrite(path: string) {
  const resource = path.split('?')[0]
  if (resource.startsWith('/auth/')) {
    if (['/auth/login', '/auth/register', '/auth/logout'].includes(resource)) clearQueries()
    return
  }
  if (resource === '/orders/preview' || resource === '/delivery/estimates') return

  const root = '/' + resource.split('/')[1]
  const prefixes = root === '/orders' ? ['/orders', '/customers', '/dashboard', '/calendar', '/reminders', '/me/stats']
    : root === '/customers' ? ['/customers', '/orders', '/dashboard', '/calendar']
    : root === '/me' || root === '/business' ? ['/me', '/business', '/dashboard', '/calendar', '/reminders']
    : [root]
  invalidateQueries((key) => prefixes.some((prefix) =>
    key === prefix || key.startsWith(prefix + '/') || key.startsWith(prefix + '?'),
  ))
}
