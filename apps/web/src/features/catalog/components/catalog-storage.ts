export function readCatalogValue<T>(key: string, fallback: T): T {
  try {
    const stored = localStorage.getItem(key)
    return stored ? JSON.parse(stored) ?? fallback : fallback
  } catch {
    return fallback
  }
}

export function saveCatalogValue(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value))
}
