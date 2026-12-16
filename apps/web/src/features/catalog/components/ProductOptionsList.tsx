import { InitialIcon } from '../../dashboard/pages/InitialPageLayout'
import { currency } from '../../orders/pages/order-demo'
import type { ProductOption } from '../pages/product-settings'

export function ProductOptionsList({ entries, addLabel, onAdd, onEdit }: {
  entries: ProductOption[]
  addLabel: string
  onAdd?: () => void
  onEdit?: (entry: ProductOption) => void
}) {
  return (
    <>
      {entries.map((entry) => (
        <button className="catalog-option" key={entry.id} type="button" onClick={() => onEdit?.(entry)} aria-label={`Editar ${entry.name}`}>
          <strong>{entry.name}</strong>
          <span>+ {currency.format(entry.price)}</span>
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="m16 3 5 5-2 2-5-5Zm-3 3 5 5L7 22H2v-5Zm0 3-9 9v2h2l9-9Z" /></svg>
        </button>
      ))}
      <button className="catalog-option catalog-option--add" type="button" onClick={onAdd}>
        <strong>{addLabel}</strong><InitialIcon name="plus" />
      </button>
    </>
  )
}
