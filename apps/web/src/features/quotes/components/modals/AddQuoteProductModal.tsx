import { useState } from 'react'
import { CatalogSheet } from '../../../catalog/components/modals/CatalogSheet'
import { currency } from '../../../orders/pages/order-demo'
import { lineTotal, minimumQuantity, type QuoteLine, type QuoteProduct } from '../../quote-draft'
import { QuoteQuantity } from '../QuoteQuantity'
import './quote-product-modal.css'

export type QuoteProductModalProps = {
  product: QuoteProduct
  line?: QuoteLine
  onClose: () => void
  onSave: (line: QuoteLine) => void
  saving?: boolean
  error?: string
  generatesRevision?: boolean
}

export default function AddQuoteProductModal({ product, line, onClose, onSave, saving, error, generatesRevision }: QuoteProductModalProps) {
  const step = minimumQuantity(product)
  const [quantity, setQuantity] = useState(line?.quantity ?? Math.min(1, product.maximumQuantity ?? 1))
  const [variantId, setVariantId] = useState(line?.variantId ?? '')
  const [extras, setExtras] = useState(line?.extras ?? [])
  const [description, setDescription] = useState(line?.description ?? '')
  const variants = product.variants ?? []
  const addOns = product.addOns ?? []
  const flavor = variants.find((variant) => variant.id === variantId)?.label ?? (product.variants ? '' : line?.flavor ?? '')
  const item = { id: line?.id ?? '', product, quantity, variantId: variantId || undefined, flavor, extras, description }

  function changeQuantity(direction: number) {
    setQuantity((value) => Math.max(step, Number((value + direction * step).toFixed(3))))
  }

  function toggleExtra(id: string) {
    setExtras((current) => current.includes(id) ? current.filter((value) => value !== id) : [...current, id])
  }

  return (
    <CatalogSheet title={product.name} className="quote-sheet quote-product-sheet" onClose={onClose}>
      {generatesRevision
        ? <p className="quote-product-notice">Ao salvar, o total será recalculado e um novo PNG será gerado.</p>
        : <p className="quote-availability">Produto disponível</p>}
      <div className="quote-product-fields">
        <div className="quote-product-quantity">
          <strong>{product.unit}</strong>
          <QuoteQuantity label={`quantidade em ${product.unit.toLowerCase()}`} quantity={quantity} canDecrease={quantity > step} canIncrease={quantity + step <= (product.maximumQuantity ?? Infinity) + 1e-9} onDecrease={() => changeQuantity(-1)} onIncrease={() => changeQuantity(1)} />
        </div>
        {!!variants.length && (
          <label className="quote-select">Variação
            <select value={variantId} onChange={(event) => setVariantId(event.target.value)}>
              <option value="">Sem variação</option>
              {variants.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
            </select>
          </label>
        )}
        {!!addOns.length && (
          <fieldset className="quote-extra-options">
            <legend>Itens extras</legend>
            {addOns.map(({ id, label }) => <button key={id} type="button" aria-pressed={extras.includes(id)} onClick={() => toggleExtra(id)}>{label}</button>)}
          </fieldset>
        )}
        <label>Descrição
          <textarea value={description} onChange={(event) => setDescription(event.target.value)} />
        </label>
      </div>
      {error && <p className="quote-product-notice" role="alert">{error}</p>}
      <div className="quote-sheet-footer">
        <button className="catalog-primary" type="button" disabled={saving || quantity < step || quantity > (product.maximumQuantity ?? Infinity)} onClick={() => onSave({ ...item, id: item.id || crypto.randomUUID() })}>
          {saving ? 'Salvando item…' : `${line ? 'Salvar item' : 'Adicionar item'} (${currency.format(lineTotal(item) / 100)})`}
        </button>
      </div>
    </CatalogSheet>
  )
}
