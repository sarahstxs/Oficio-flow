import { useCachedQuery } from '../data/use-cached-query'
import { catalogApi, type CatalogProduct, type CatalogUnit, type Category } from './catalog-api'

export function useCatalogProducts() {
  return useCachedQuery<CatalogProduct[]>('/catalog/products/all', 0, catalogApi.products)
}

export function useCatalogUnits() {
  return useCachedQuery<CatalogUnit[]>('/catalog/units/all', 0, catalogApi.units)
}

export function useCatalogCategories() {
  return useCachedQuery<Category[]>('/catalog/categories/all', 0, catalogApi.categories)
}
