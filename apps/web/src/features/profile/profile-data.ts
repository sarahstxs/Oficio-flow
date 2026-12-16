import { readCatalogValue } from '../catalog/components/catalog-storage'

export const profileKey = 'oficio:profile'
export const sampleProfile = { name: 'Marina Silva', email: 'Marinasilva@gmail.com' }

export function readProfile() {
  return readCatalogValue(profileKey, sampleProfile)
}

export function profileBackPath(from: unknown) {
  return from === '/clients' || from === '/orders' ? from : '/dashboard'
}

export function countSavedQuotes() {
  try {
    return Object.keys(localStorage).filter((key) => key.startsWith('oficio:saved-quote:')).length
  } catch {
    return 0
  }
}
