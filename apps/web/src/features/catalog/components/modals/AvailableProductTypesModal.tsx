import type { ProductOption } from '../../pages/product-settings'
import { ProductOptionsList } from '../ProductOptionsList'
import { CatalogSheet } from './CatalogSheet'

export default function AvailableProductTypesModal({ entries, onClose, onAdd, onEdit }: {
  entries: ProductOption[]
  onClose: () => void
  onAdd?: () => void
  onEdit?: (entry: ProductOption) => void
}) {
  return (
    <CatalogSheet title="Tipos disponíveis" className="catalog-sheet--types" onClose={onClose}>
      <div className="catalog-options catalog-scroll" role="region" aria-label="Lista de tipos disponíveis" tabIndex={0}>
        <ProductOptionsList entries={entries} addLabel="Adicionar tipo" onAdd={onAdd} onEdit={onEdit} />
      </div>
    </CatalogSheet>
  )
}
