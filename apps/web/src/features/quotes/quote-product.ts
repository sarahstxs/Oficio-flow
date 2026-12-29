import type { CatalogProduct } from '../catalog/catalog-api'
import type { QuoteProduct } from './quote-draft'

export function quoteProductFromCatalog(product: CatalogProduct): QuoteProduct {
  return {
    id: product.id,
    name: product.name,
    unit: product.unit.name,
    cents: Math.round(Number(product.unitPrice) * 100),
    precision: product.unit.allowsFraction ? product.precision : 0,
    maximumQuantity: product.maximumQuantity ? Number(product.maximumQuantity) : undefined,
    variants: product.variants.filter((item) => item.active).map((item) => ({
      id: item.id, label: item.name, cents: Math.round(Number(item.priceOverride ?? product.unitPrice) * 100),
    })),
    addOns: product.addOns.filter((item) => item.active).map((item) => ({
      id: item.id, label: item.name, cents: Math.round(Number(item.unitPrice) * 100),
    })),
  }
}
