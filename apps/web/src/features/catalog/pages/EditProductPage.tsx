import { useEffect, useState } from 'react'
import { useParams } from 'react-router'
import { authError } from '../../auth/auth-api'
import { catalogApi, type CatalogProduct, type CatalogUnit, type Category } from '../catalog-api'
import { useCatalogCategories, useCatalogUnits } from '../catalog-queries'
import { CatalogSubpage } from '../components/CatalogSubpage'
import { ProductOptionsList } from '../components/ProductOptionsList'
import AddProductExtraModal from '../components/modals/AddProductExtraModal'
import ProductExtraDetailsModal from '../components/modals/ProductExtraDetailsModal'
import AvailableProductTypesModal from '../components/modals/AvailableProductTypesModal'
import AddProductTypeModal from '../components/modals/AddProductTypeModal'
import ProductTypeDetailsModal from '../components/modals/ProductTypeDetailsModal'
import type { ProductOption } from './product-settings'
import './edit-product-page.css'

export default function EditProductPage() {
  const { productId } = useParams()
  const [product, setProduct] = useState<CatalogProduct>()
  const units = useCatalogUnits()
  const categories = useCatalogCategories()
  const [error, setError] = useState('')

  useEffect(() => {
    if (!productId) return
    const request = new AbortController()
    setError('')
    catalogApi.product(productId, request.signal)
      .then((next) => { if (!request.signal.aborted) setProduct(next) })
      .catch((reason) => { if (!request.signal.aborted) setError(authError(reason)) })
    return () => request.abort()
  }, [productId])

  const loaded = product?.id === productId ? product : undefined

  return (
    <CatalogSubpage title={loaded?.name ?? 'Produto'} back="/catalog/products" className="catalog-edit-product">
      {(units.error || categories.error) && <p role="alert">{units.error || categories.error}</p>}
      {loaded ? <ProductEditor key={loaded.id} product={loaded}
        units={units.data ?? [loaded.unit]} categories={categories.data}
        loadingUnits={units.loading} loadingCategories={categories.loading} /> :
        <p className="catalog-edit-fields" role={error ? 'alert' : 'status'}>{error || 'Carregando produto…'}</p>}
    </CatalogSubpage>
  )
}

function ProductEditor({ product, units, categories, loadingUnits, loadingCategories }: {
  product: CatalogProduct; units: CatalogUnit[]; categories?: Category[]
  loadingUnits: boolean; loadingCategories: boolean
}) {
  const [settings, setSettings] = useState({
    name: product.name,
    unitPrice: product.unitPrice,
    categoryId: product.categoryId ?? '',
    unitId: product.unit.id,
    active: product.active,
    precision: product.precision,
    maximumQuantity: product.maximumQuantity ?? '',
    description: product.description ?? '',
  })
  const [extras, setExtras] = useState(() => product.addOns.map((entry) => ({
    id: entry.id, name: entry.name, price: Number(entry.unitPrice), description: entry.description ?? '',
  })))
  const [variants, setVariants] = useState(() => product.variants.map((entry) => ({
    id: entry.id, name: entry.name, price: Number(entry.priceOverride ?? product.unitPrice), description: entry.description ?? '',
  })))
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [addingExtra, setAddingExtra] = useState(false)
  const [editingExtra, setEditingExtra] = useState<ProductOption>()
  const [showTypes, setShowTypes] = useState(false)
  const [addingType, setAddingType] = useState(false)
  const [editingType, setEditingType] = useState<ProductOption>()

  function update<K extends keyof typeof settings>(field: K, value: (typeof settings)[K]) {
    setSettings((current) => ({ ...current, [field]: value }))
    setMessage('')
  }

  async function save() {
    if (busy) return
    setBusy(true)
    setMessage('')
    try {
      await catalogApi.updateProduct(product.id, {
        ...settings,
        unitPrice: settings.unitPrice.trim().replace(',', '.'),
        categoryId: settings.categoryId || null,
        maximumQuantity: settings.maximumQuantity.trim().replace(',', '.') || null,
        description: settings.description.trim() || null,
      })
      setMessage('Produto salvo.')
    } catch (reason) {
      setMessage(authError(reason))
    } finally {
      setBusy(false)
    }
  }

  async function saveOption(kind: 'variant' | 'extra', entry: ProductOption, existingId?: string) {
    if (busy) return
    setBusy(true)
    setMessage('')
    try {
      const description = entry.description.trim() || null
      if (kind === 'variant') {
        const saved = await catalogApi.saveVariant(product.id, existingId, {
          name: entry.name, description, priceOverride: entry.price.toFixed(2),
        })
        const next = { ...entry, id: saved.id }
        setVariants((current) => existingId ? current.map((item) => item.id === existingId ? next : item) : [...current, next])
        setAddingType(false)
        setEditingType(undefined)
      } else {
        const saved = await catalogApi.saveExtra(product.id, existingId, {
          name: entry.name, description, unitPrice: entry.price.toFixed(2),
        })
        const next = { ...entry, id: saved.id }
        setExtras((current) => existingId ? current.map((item) => item.id === existingId ? next : item) : [...current, next])
        setAddingExtra(false)
        setEditingExtra(undefined)
      }
      setMessage('Opção salva.')
    } catch (reason) {
      setMessage(authError(reason))
      throw reason
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <div className="catalog-edit-fields">
        <div className="catalog-available">
          <strong>Produto disponível?</strong>
          <div className="catalog-toggle" role="group" aria-label="Produto disponível?">
            <button type="button" aria-pressed={settings.active} onClick={() => update('active', true)}>Sim</button>
            <button type="button" aria-pressed={!settings.active} onClick={() => update('active', false)}>Não</button>
          </div>
        </div>
        <label className="catalog-unit">
          Nome
          <input maxLength={160} value={settings.name} onChange={(event) => update('name', event.target.value)} />
        </label>
        <label className="catalog-unit">
          Preço por unidade
          <input inputMode="decimal" value={settings.unitPrice} onChange={(event) => update('unitPrice', event.target.value)} />
        </label>
        <label className="catalog-unit">
          Categoria
          <select disabled={loadingCategories || !categories} value={settings.categoryId} onChange={(event) => update('categoryId', event.target.value)}>
            <option value="">Sem categoria</option>
            {!categories && settings.categoryId && <option value={settings.categoryId}>Categoria atual</option>}
            {categories?.filter((item) => item.active || item.id === product.categoryId).map((item) =>
              <option key={item.id} value={item.id}>{item.name}</option>,
            )}
          </select>
        </label>
        <label className="catalog-unit">
          Unidade de medida
          <select disabled={loadingUnits} value={settings.unitId} onChange={(event) => update('unitId', event.target.value)}>
            {units.filter((unit) => unit.active || unit.id === product.unit.id).map((unit) =>
              <option key={unit.id} value={unit.id}>{unit.name}</option>,
            )}
          </select>
        </label>
        <label className="catalog-unit">
          Casas decimais
          <select value={settings.precision} onChange={(event) => update('precision', Number(event.target.value))}>
            {[0, 1, 2, 3].map((value) => <option key={value}>{value}</option>)}
          </select>
        </label>
        <label className="catalog-unit">
          Quantidade máxima
          <input inputMode="decimal" placeholder="Sem limite" value={settings.maximumQuantity} onChange={(event) => update('maximumQuantity', event.target.value)} />
        </label>
        <section className="catalog-extras" aria-labelledby="catalog-extras-title">
          <h2 id="catalog-extras-title">Extras disponíveis</h2>
          <div className="catalog-options catalog-scroll">
            <ProductOptionsList entries={extras} addLabel="Adicionar extra" onAdd={() => setAddingExtra(true)} onEdit={setEditingExtra} />
          </div>
        </section>
        <label className="catalog-description">
          Descrição
          <textarea maxLength={4000} value={settings.description} onChange={(event) => update('description', event.target.value)} />
        </label>
      </div>
      <footer className="catalog-edit-footer">
        {message && <p role="status">{message}</p>}
        <button className="catalog-primary catalog-secondary" type="button" aria-haspopup="dialog" onClick={() => setShowTypes(true)}>Tipos disponíveis</button>
        <button className="catalog-primary" type="button" disabled={busy} onClick={() => void save()}>Salvar produto</button>
      </footer>
      {addingExtra && <AddProductExtraModal onClose={() => setAddingExtra(false)} onSave={(entry) => saveOption('extra', entry)} />}
      {editingExtra && <ProductExtraDetailsModal entry={editingExtra} onClose={() => setEditingExtra(undefined)}
        onSave={(entry) => saveOption('extra', entry, editingExtra.id)} />}
      {showTypes && <AvailableProductTypesModal entries={variants} onClose={() => setShowTypes(false)}
        onAdd={() => setAddingType(true)} onEdit={setEditingType} />}
      {addingType && <AddProductTypeModal onClose={() => setAddingType(false)} onSave={(entry) => saveOption('variant', entry)} />}
      {editingType && <ProductTypeDetailsModal entry={editingType} onClose={() => setEditingType(undefined)}
        onSave={(entry) => saveOption('variant', entry, editingType.id)} />}
    </>
  )
}
