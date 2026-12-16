import { useState } from 'react'
import { useParams } from 'react-router'
import { CatalogSubpage } from '../components/CatalogSubpage'
import { ProductOptionsList } from '../components/ProductOptionsList'
import AddProductExtraModal from '../components/modals/AddProductExtraModal'
import ProductExtraDetailsModal from '../components/modals/ProductExtraDetailsModal'
import AvailableProductTypesModal from '../components/modals/AvailableProductTypesModal'
import AddProductTypeModal from '../components/modals/AddProductTypeModal'
import ProductTypeDetailsModal from '../components/modals/ProductTypeDetailsModal'
import { readCatalogValue, saveCatalogValue } from '../components/catalog-storage'
import { catalogProducts } from './catalog-products'
import { initialProductSettings, type ProductOption, type ProductSettings } from './product-settings'
import './edit-product-page.css'

export default function EditProductPage() {
  const { productId } = useParams()
  const product = catalogProducts.find(({ id }) => id === productId)

  return (
    <CatalogSubpage title={product?.name ?? 'Produto'} back="/catalog/products" className="catalog-edit-product">
      {product ? <ProductEditor key={product.id} product={product} /> : <p className="catalog-edit-fields">Produto não encontrado.</p>}
    </CatalogSubpage>
  )
}

function ProductEditor({ product }: { product: (typeof catalogProducts)[number] }) {
  const storageKey = `oficio:catalog:product:${product.id}`
  const [settings, setSettings] = useState(() => readCatalogValue(storageKey, initialProductSettings(product.name)))
  const [message, setMessage] = useState('')
  const [addingExtra, setAddingExtra] = useState(false)
  const [editingExtra, setEditingExtra] = useState<ProductOption>()
  const [showTypes, setShowTypes] = useState(false)
  const [addingType, setAddingType] = useState(false)
  const [editingType, setEditingType] = useState<ProductOption>()

  function update<K extends keyof ProductSettings>(field: K, value: ProductSettings[K]) {
    setSettings((current) => ({ ...current, [field]: value }))
    setMessage('')
  }

  function save() {
    try {
      saveCatalogValue(storageKey, settings)
      setMessage('Produto salvo.')
    } catch {
      setMessage('Não foi possível salvar o produto neste navegador.')
    }
  }

  return (
    <>
      <div className="catalog-edit-fields">
        <div className="catalog-available">
          <strong>Produto disponível?</strong>
          <div className="catalog-toggle" role="group" aria-label="Produto disponível?">
            <button type="button" aria-pressed={settings.available} onClick={() => update('available', true)}>Sim</button>
            <button type="button" aria-pressed={!settings.available} onClick={() => update('available', false)}>Não</button>
          </div>
        </div>
        <label className="catalog-unit">
          Unidade de medida
          <select value={settings.unit} onChange={(event) => update('unit', event.target.value)}>
            <option>Quilogramas</option><option>Gramas</option><option>Unidades</option><option>Centos</option>
          </select>
        </label>
        <Counter label="Casas decimais" value={settings.precision} onChange={(value) => update('precision', value)} />
        <Counter label="Quantidade máxima" value={settings.maximum} onChange={(value) => update('maximum', value)} />
        <section className="catalog-extras" aria-labelledby="catalog-extras-title">
          <h2 id="catalog-extras-title">Extras disponíveis</h2>
          <div className="catalog-options catalog-scroll">
            <ProductOptionsList entries={settings.extras} addLabel="Adicionar extra" onAdd={() => setAddingExtra(true)} onEdit={setEditingExtra} />
          </div>
        </section>
        <label className="catalog-description">
          Descrição
          <textarea value={settings.description} onChange={(event) => update('description', event.target.value)} />
        </label>
      </div>
      <footer className="catalog-edit-footer">
        {message && <p role="status">{message}</p>}
        <button className="catalog-primary catalog-secondary" type="button" aria-haspopup="dialog" onClick={() => setShowTypes(true)}>Tipos disponíveis</button>
        <button className="catalog-primary" type="button" onClick={save}>Salvar produto</button>
      </footer>
      {addingExtra && (
        <AddProductExtraModal
          onClose={() => setAddingExtra(false)}
          onSave={(entry) => {
            update('extras', [...settings.extras, entry])
            setAddingExtra(false)
          }}
        />
      )}
      {editingExtra && (
        <ProductExtraDetailsModal
          entry={editingExtra}
          onClose={() => setEditingExtra(undefined)}
          onSave={(entry) => {
            update('extras', settings.extras.map((extra) => extra.id === entry.id ? entry : extra))
            setEditingExtra(undefined)
          }}
        />
      )}
      {showTypes && (
        <AvailableProductTypesModal
          entries={settings.types}
          onClose={() => setShowTypes(false)}
          onAdd={() => setAddingType(true)}
          onEdit={setEditingType}
        />
      )}
      {addingType && (
        <AddProductTypeModal
          onClose={() => setAddingType(false)}
          onSave={(entry) => {
            update('types', [...settings.types, entry])
            setAddingType(false)
          }}
        />
      )}
      {editingType && (
        <ProductTypeDetailsModal
          entry={editingType}
          onClose={() => setEditingType(undefined)}
          onSave={(entry) => {
            update('types', settings.types.map((type) => type.id === entry.id ? entry : type))
            setEditingType(undefined)
          }}
        />
      )}
    </>
  )
}

function Counter({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <div className="catalog-counter">
      <strong>{label}</strong>
      <div className="catalog-stepper" role="group" aria-label={label}>
        <button type="button" aria-label={`Diminuir ${label.toLowerCase()}`} disabled={value === 0} onClick={() => onChange(Math.max(0, value - 0.5))}>−</button>
        <output>{value}</output>
        <button type="button" aria-label={`Aumentar ${label.toLowerCase()}`} onClick={() => onChange(value + 0.5)}>+</button>
      </div>
    </div>
  )
}
