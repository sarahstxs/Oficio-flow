import { useRef, useState } from 'react'
import { authError } from '../../auth/auth-api'
import { catalogApi } from '../../catalog/catalog-api'
import { useCatalogProducts } from '../../catalog/catalog-queries'
import { setQueryData } from '../../data/query-cache'
import AddQuoteProductModal from '../../quotes/components/modals/AddQuoteProductModal'
import { quoteProductFromCatalog } from '../../quotes/quote-product'
import type { QuoteLine, QuoteProduct } from '../../quotes/quote-draft'
import { ordersApi, type OrderDetails, type OrderItem } from '../orders-api'

export function OrderItemEditor({ order, item }: { order: OrderDetails; item?: OrderItem }) {
  const catalog = useCatalogProducts()
  const [productId, setProductId] = useState('')
  const [product, setProduct] = useState<QuoteProduct>()
  const [initial, setInitial] = useState<QuoteLine>()
  const [choosing, setChoosing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [version, setVersion] = useState<number>()
  const pending = useRef(false)

  async function open(id: string) {
    if (pending.current) return
    pending.current = true
    setBusy(true)
    setError('')
    try {
      const entry = await catalogApi.product(id)
      if (!entry.active) throw new Error('Este produto está inativo no catálogo.')
      const next = quoteProductFromCatalog(entry)
      if (item) {
        const hasVariant = !item.variantId || next.variants?.some((variant) => variant.id === item.variantId)
        const hasExtras = item.addOns.every((extra) => next.addOns?.some((option) => option.id === extra.addOnId))
        if (!hasVariant || !hasExtras) throw new Error('Há uma variação ou adicional desativado no catálogo. Reative para editar o item.')
        next.addOns = next.addOns?.map((option) => ({
          ...option,
          cents: Math.round(option.cents * Number(item.addOns.find((extra) => extra.addOnId === option.id)?.quantity ?? 1)),
        }))
        setInitial({
          id: item.id, product: next, variantId: item.variantId ?? undefined, flavor: item.variantName ?? '',
          quantity: Number(item.quantity), extras: item.addOns.map((extra) => extra.addOnId), description: item.description ?? '',
        })
      }
      setProduct(next)
      setChoosing(false)
    } catch (reason) {
      setError(authError(reason))
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  async function save(line: QuoteLine) {
    if (pending.current) return
    pending.current = true
    setBusy(true)
    setError('')
    try {
      const revision = await ordersApi.changeItem(order, line, item)
      const path = `/orders/${encodeURIComponent(order.id)}`
      setQueryData(path, revision.order)
      setQueryData(path + '/items', revision.order.items)
      if (item) {
        const updated = revision.order.items.find((entry) => entry.id === item.id)
        if (updated) setQueryData(path + '/items/' + encodeURIComponent(item.id), updated)
      }
      setVersion(revision.version)
      setProduct(undefined)
    } catch (reason) {
      setError(authError(reason))
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  async function download() {
    try {
      window.location.assign((await ordersApi.image(order.id, version)).downloadUrl)
    } catch (reason) {
      setError(authError(reason))
    }
  }

  if (item && !item.productId) return null
  return (
    <div className="order-item-editor">
      {!choosing && <button type="button" className="order-action" disabled={busy}
        onClick={() => item?.productId ? void open(item.productId) : setChoosing(true)}>
        {item ? 'Editar item' : 'Adicionar item'}
      </button>}
      {choosing && (
        <form className="order-payment-form" onSubmit={(event) => { event.preventDefault(); if (productId) void open(productId) }}>
          <label>Produto do catálogo
            <select value={productId} onChange={(event) => setProductId(event.target.value)} required>
              <option value="">{catalog.loading ? 'Carregando produtos…' : 'Selecione um produto'}</option>
              {catalog.data?.filter((entry) => entry.active).map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
            </select>
          </label>
          {catalog.error && <p role="alert">{catalog.error} <button className="oficio-secondary-action oficio-secondary-action--compact" type="button" onClick={catalog.reload}>Tentar novamente</button></p>}
          <button className="order-action" type="submit" disabled={busy || !productId}>Configurar item</button>
          <button type="button" className="oficio-secondary-action oficio-secondary-action--compact" onClick={() => setChoosing(false)}>Fechar seleção</button>
        </form>
      )}
      {error && !product && <p role="alert">{error}</p>}
      {version !== undefined && (
        <p role="status">Orçamento #{String(version).padStart(3, '0')} gerado.{' '}
          <button type="button" className="oficio-secondary-action oficio-secondary-action--compact" onClick={() => void download()}>Baixar PNG</button>
        </p>
      )}
      {product && <AddQuoteProductModal product={product} line={initial} saving={busy} error={error} generatesRevision
        onClose={() => { if (!pending.current) { setProduct(undefined); setError('') } }} onSave={(line) => void save(line)} />}
    </div>
  )
}
