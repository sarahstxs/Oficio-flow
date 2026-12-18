import { useEffect, useState } from 'react'
import { useLocation } from 'react-router'
import { authError } from '../../auth/auth-api'
import { catalogApi, type CatalogProduct, type Category } from '../../catalog/catalog-api'
import { CatalogSubpage } from '../../catalog/components/CatalogSubpage'
import { InitialIcon } from '../../dashboard/pages/InitialPageLayout'
import { OrderFilters } from '../../orders/pages/OrderPageLayout'
import { matchesOrderSearch } from '../../orders/pages/order-demo'
import AddQuoteProductModal from '../components/modals/AddQuoteProductModal'
import QuoteSummaryModal from '../components/modals/QuoteSummaryModal'
import EditQuoteProductModal from '../components/modals/EditQuoteProductModal'
import { formatAmount, quoteOrigin, quoteTotal, useQuoteDraft, type QuoteLine, type QuoteProduct } from '../quote-draft'
import './quote-builder-page.css'

export default function QuoteBuilderPage() {
  const { draft, setDraft } = useQuoteDraft()
  const { state } = useLocation()
  const [group, setGroup] = useState('')
  const [catalog, setCatalog] = useState<CatalogProduct[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [openingProduct, setOpeningProduct] = useState(false)
  const [search, setSearch] = useState('')
  const [selectedProduct, setSelectedProduct] = useState<QuoteProduct>()
  const [showSummary, setShowSummary] = useState(false)
  const [editingLine, setEditingLine] = useState<QuoteLine>()
  useEffect(() => {
    const request = new AbortController()
    Promise.all([catalogApi.products(request.signal), catalogApi.categories(request.signal)])
      .then(([products, groups]) => {
        setCatalog(products.filter((product) => product.active))
        setCategories(groups.filter((category) => category.active))
      })
      .catch((reason) => { if (!request.signal.aborted) setError(authError(reason)) })
      .finally(() => { if (!request.signal.aborted) setLoading(false) })
    return () => request.abort()
  }, [])

  const groups = [{ value: '', label: 'Todos' }, ...categories.map((item) => ({ value: item.id, label: item.name }))]
  const products = catalog.filter((product) => (!group || product.categoryId === group) && matchesOrderSearch(product.name, search))

  async function openProduct(id: string) {
    if (openingProduct) return
    setOpeningProduct(true)
    setError('')
    try {
      const product = await catalogApi.product(id)
      if (!product.active) {
        setCatalog((current) => current.filter((item) => item.id !== id))
        setError('Este produto ficou indisponível.')
        return
      }
      setSelectedProduct({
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
      })
    } catch (reason) {
      setError(authError(reason))
    } finally {
      setOpeningProduct(false)
    }
  }
  const back = quoteOrigin(state?.from)

  return (
    <CatalogSubpage title="Vamos fazer o seu orçamento!" back={back} className="quote-builder">
      <div className="quote-builder-toolbar">
        <label className="quote-search">
          <InitialIcon name="search" />
          <input type="search" aria-label="Pesquisar produtos" placeholder="Pesquisar produtos" value={search} onChange={(event) => setSearch(event.target.value)} />
        </label>
        <OrderFilters options={groups} value={group} onChange={setGroup} label="Categoria de produtos" />
      </div>
      <div className="quote-product-grid" role="region" aria-label="Produtos do orçamento">
        {loading && <p role="status">Carregando produtos…</p>}
        {error && <p role="alert">{error}</p>}
        {!loading && !error && !products.length && <p role="status">Nenhum produto encontrado.</p>}
        {products.map((product) => (
          <button key={product.id} type="button" className="quote-product-card" aria-haspopup="dialog" disabled={openingProduct} onClick={() => void openProduct(product.id)}>
            <strong>{product.name}</strong>
            <span>Preço base: {formatAmount(Math.round(Number(product.unitPrice) * 100))}</span>
          </button>
        ))}
      </div>
      {selectedProduct && (
        <AddQuoteProductModal
          product={selectedProduct}
          onClose={() => setSelectedProduct(undefined)}
          onSave={(line) => {
            setDraft((current) => ({ ...current, lines: [...current.lines, line] }))
            setSelectedProduct(undefined)
          }}
        />
      )}
      <div className="quote-total-bar">
        <p>Valor total: <strong>R$ {formatAmount(quoteTotal(draft.lines))}</strong></p>
        <button type="button" aria-label="Conferir itens do orçamento" aria-haspopup="dialog" disabled={!draft.lines.length} onClick={() => setShowSummary(true)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h17m-8-8 8 8-8 8" /></svg>
        </button>
      </div>
      {showSummary && <QuoteSummaryModal onClose={() => setShowSummary(false)} onEdit={setEditingLine} />}
      {editingLine && (
        <EditQuoteProductModal
          line={editingLine}
          onClose={() => setEditingLine(undefined)}
          onSave={(updated) => {
            setDraft((current) => ({ ...current, lines: current.lines.map((line) => line.id === updated.id ? updated : line) }))
            setEditingLine(undefined)
          }}
        />
      )}
    </CatalogSubpage>
  )
}
