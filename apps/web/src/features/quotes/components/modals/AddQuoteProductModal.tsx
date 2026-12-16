import { useState } from 'react'
import { CatalogSheet } from '../../../catalog/components/modals/CatalogSheet'
import { sampleDescription } from '../../../catalog/pages/product-settings'
import { currency } from '../../../orders/pages/order-demo'
import { lineTotal, minimumQuantity, productExtras, type QuoteLine, type QuoteProduct } from '../../quote-draft'
import { QuoteQuantity } from '../QuoteQuantity'
import './quote-product-modal.css'

export type QuoteProductModalProps = {
  product: QuoteProduct
  line?: QuoteLine
  onClose: () => void
  onSave: (line: QuoteLine) => void
}

export default function AddQuoteProductModal({ product, line, onClose, onSave }: QuoteProductModalProps) {
  const isCake = product.unit === 'Kilos'
  const step = minimumQuantity(product)
  const [quantity, setQuantity] = useState(line?.quantity ?? (isCake ? 2.5 : 1))
  const [flavor, setFlavor] = useState(line?.flavor ?? 'Chocolate c/ morango')
  const [extras, setExtras] = useState(line?.extras ?? (isCake ? ['box'] : []))
  const [description, setDescription] = useState(line?.description ?? '')
  const item = { id: line?.id ?? '', product, quantity, flavor: product.group === 'items' ? flavor : '', extras, description }

  function toggleExtra(id: string) {
    setExtras((current) => current.includes(id) ? current.filter((value) => value !== id) : [...current, id])
  }

  return (
    <CatalogSheet title={product.name} className="quote-sheet quote-product-sheet" onClose={onClose}>
      <p className="quote-availability">Produto disponível</p>
      <div className="quote-product-fields">
        <div className="quote-product-quantity">
          <strong>{product.unit}</strong>
          <QuoteQuantity label={`quantidade em ${product.unit.toLowerCase()}`} quantity={quantity} canDecrease={quantity > step} onDecrease={() => setQuantity((value) => Math.max(step, value - step))} onIncrease={() => setQuantity((value) => value + step)} />
        </div>
        {product.group === 'items' && (
          <>
            <label className="quote-select">Sabor
              <select value={flavor} onChange={(event) => setFlavor(event.target.value)}>
                <option>Chocolate c/ morango</option><option>Baunilha</option><option>Chocolate</option>
              </select>
            </label>
            <fieldset className="quote-extra-options">
              <legend>Itens extras</legend>
              {productExtras.map(({ id, label }) => <button key={id} type="button" aria-pressed={extras.includes(id)} onClick={() => toggleExtra(id)}>{label}</button>)}
            </fieldset>
          </>
        )}
        <label>Descrição
          <textarea placeholder={sampleDescription} value={description} onChange={(event) => setDescription(event.target.value)} />
        </label>
      </div>
      <div className="quote-sheet-footer">
        <button className="catalog-primary" type="button" onClick={() => onSave({ ...item, id: item.id || crypto.randomUUID() })}>
          {line ? 'Salvar item' : 'Adicionar item'} ({currency.format(lineTotal(item) / 100)})
        </button>
      </div>
    </CatalogSheet>
  )
}
