import { authRequest } from '../auth/auth-api'

export type Category = { id: string; name: string; active: boolean }
export type CatalogUnit = Category & { abbreviation: string; allowsFraction: boolean }
export type CatalogVariant = Category & { priceOverride: string | null; description: string | null }
export type CatalogExtra = Category & { unitPrice: string; description: string | null; unitId: string | null }
export type CatalogProduct = Category & {
  categoryId: string | null
  unit: CatalogUnit
  unitPrice: string
  description: string | null
  precision: number
  maximumQuantity: string | null
  variants: CatalogVariant[]
  addOns: CatalogExtra[]
}

type Page<T> = { items: T[]; totalPages: number }

async function list<T>(path: string, signal?: AbortSignal) {
  const items: T[] = []
  let page = 0
  let totalPages = 1

  while (page < totalPages) {
    const result = await authRequest<Page<T>>(`/catalog/${path}?page=${page}&size=100`, 'GET', undefined, signal)
    items.push(...result.items)
    totalPages = result.totalPages
    page += 1
  }

  return items
}

export const catalogApi = {
  products: (signal?: AbortSignal) => list<CatalogProduct>('products', signal),
  units: (signal?: AbortSignal) => list<CatalogUnit>('units', signal),
  categories: (signal?: AbortSignal) => list<Category>('categories', signal),
  product: (id: string, signal?: AbortSignal) => authRequest<CatalogProduct>(`/catalog/products/${id}`, 'GET', undefined, signal),
  createProduct: (body: { name: string; unitId: string; unitPrice: string; categoryId: string | null; description?: string }) =>
    authRequest<CatalogProduct>('/catalog/products', 'POST', body),
  createUnit: (body: { name: string; abbreviation: string; allowsFraction: boolean }) =>
    authRequest<CatalogUnit>('/catalog/units', 'POST', body),
  createCategory: (name: string) => authRequest<Category>('/catalog/categories', 'POST', { name }),
  updateUnit: (id: string, body: { name: string; abbreviation: string; allowsFraction: boolean; active: boolean }) =>
    authRequest<CatalogUnit>(`/catalog/units/${id}`, 'PATCH', body),
  updateCategory: (id: string, body: { name: string; active: boolean }) =>
    authRequest<Category>(`/catalog/categories/${id}`, 'PATCH', body),
  updateProduct: (id: string, body: {
    name: string; unitPrice: string; categoryId: string | null; active: boolean; unitId: string
    precision: number; maximumQuantity: string | null; description: string | null
  }) => authRequest<CatalogProduct>(`/catalog/products/${id}`, 'PATCH', body),
  saveVariant: (productId: string, variantId: string | undefined, body: { name: string; priceOverride: string | null; description: string | null }) =>
    authRequest<CatalogVariant>(`/catalog/products/${productId}/variants${variantId ? `/${variantId}` : ''}`, variantId ? 'PATCH' : 'POST', body),
  saveExtra: (productId: string, extraId: string | undefined, body: { name: string; unitPrice: string; description: string | null }) =>
    authRequest<CatalogExtra>(`/catalog/products/${productId}/add-ons${extraId ? `/${extraId}` : ''}`, extraId ? 'PATCH' : 'POST', body),
}
