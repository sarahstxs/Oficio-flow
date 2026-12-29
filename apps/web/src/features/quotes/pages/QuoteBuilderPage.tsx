import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import { authError } from '../../auth/auth-api'
import { catalogApi } from '../../catalog/catalog-api'
import { useCatalogCategories, useCatalogProducts } from '../../catalog/catalog-queries'
import { CatalogSubpage } from '../../catalog/components/CatalogSubpage'
import { InitialIcon } from '../../dashboard/pages/InitialPageLayout'
import { ordersApi } from '../../orders/orders-api'
import { OrderFilters } from '../../orders/pages/OrderPageLayout'
import { matchesOrderSearch } from '../../orders/pages/order-demo'
import AddQuoteProductModal from '../components/modals/AddQuoteProductModal'
import QuoteSummaryModal from '../components/modals/QuoteSummaryModal'
import EditQuoteProductModal from '../components/modals/EditQuoteProductModal'
import { formatAmount, quoteOrigin, quoteTotal, useQuoteDraft, type QuoteLine, type QuoteProduct } from '../quote-draft'
import { quoteProductFromCatalog } from '../quote-product'
import './quote-builder-page.css'

export default function QuoteBuilderPage() {
  const { draft, setDraft } = useQuoteDraft()
  const { state } = useLocation()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const requestedDraft = params.get('draft')
  const [savingDraft, setSavingDraft] = useState(false)
  const [loadingDraft, setLoadingDraft] = useState(false)
  const [draftError, setDraftError] = useState('')
  const [group, setGroup] = useState('')
  const catalogQuery = useCatalogProducts()
  const categoryQuery = useCatalogCategories()
  const catalog = catalogQuery.data ?? []
  const categories = (categoryQuery.data ?? []).filter((category) => category.active)
  const { loading } = catalogQuery
  const [productError, setError] = useState('')
  const error = productError || catalogQuery.error || (!catalogQuery.data && categoryQuery.error)
  const [openingProduct, setOpeningProduct] = useState(false)
  const [search, setSearch] = useState('')
  const [selectedProduct, setSelectedProduct] = useState<QuoteProduct>()
  const [showSummary, setShowSummary] = useState(false)
  const [editingLine, setEditingLine] = useState<QuoteLine>()
  useEffect(() => {
    if (!requestedDraft) return
    const controller = new AbortController()
    setLoadingDraft(true)
    setDraftError('')
    ordersApi.draft(requestedDraft, controller.signal).then((saved) => {
      const editor = saved.data.editor
      if (!editor) throw new Error('Este rascunho não contém dados do editor.')
      setDraft({ ...editor, draftId: saved.id, draftVersion: saved.version })
    }).catch((reason) => {
      if (!controller.signal.aborted) setDraftError(reason instanceof Error ? reason.message : authError(reason))
    }).finally(() => { if (!controller.signal.aborted) setLoadingDraft(false) })
    return () => controller.abort()
  }, [requestedDraft, setDraft])

  async function saveDraft() {
    if (savingDraft || loadingDraft) return
    setSavingDraft(true)
    setDraftError('')
    const key = draft.draftKey ?? crypto.randomUUID()
    try {
      const saved = await ordersApi.saveDraft(draft, key)
      setDraft((current) => ({ ...current, draftKey: key, draftId: saved.id, draftVersion: saved.version }))
      navigate('/orders')
    } catch (reason) {
      setDraft((current) => ({ ...current, draftKey: key }))
      setDraftError(authError(reason))
    } finally {
      setSavingDraft(false)
    }
  }

  const groups = [{ value: '', label: 'Todos' }, ...categories.map((item) => ({ value: item.id, label: item.name }))]
  const products = catalog.filter((product) => product.active && (!group || product.categoryId === group) && matchesOrderSearch(product.name, search))

  async function openProduct(id: string) {
    if (openingProduct) return
    setOpeningProduct(true)
    setError('')
    try {
      const product = await catalogApi.product(id)
      if (!product.active) {
        catalogQuery.reload()
        setError('Este produto ficou indisponível.')
        return
      }
      setSelectedProduct(quoteProductFromCatalog(product))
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
      {draftError && <p role="alert">{draftError}</p>}
      {loadingDraft && <p role="status">Carregando rascunho…</p>}
      <button className="oficio-secondary-action quote-save-draft" type="button" disabled={savingDraft || loadingDraft || Boolean(requestedDraft && draft.draftId !== requestedDraft)}
        onClick={() => void saveDraft()}>{savingDraft ? 'Salvando…' : 'Salvar rascunho'}</button>
      <div className="quote-total-bar">
        <p>Valor total: <strong>R$ {formatAmount(quoteTotal(draft.lines))}</strong></p>
        <button type="button" aria-label="Revisar itens do orçamento" aria-haspopup="dialog" disabled={!draft.lines.length} onClick={() => setShowSummary(true)}>
          Revisar itens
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
