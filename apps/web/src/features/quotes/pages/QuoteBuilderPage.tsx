import { useState } from 'react'
import { useLocation } from 'react-router'
import { CatalogSubpage } from '../../catalog/components/CatalogSubpage'
import { InitialIcon } from '../../dashboard/pages/InitialPageLayout'
import { OrderFilters } from '../../orders/pages/OrderPageLayout'
import { matchesOrderSearch } from '../../orders/pages/order-demo'
import AddQuoteProductModal from '../components/modals/AddQuoteProductModal'
import QuoteSummaryModal from '../components/modals/QuoteSummaryModal'
import EditQuoteProductModal from '../components/modals/EditQuoteProductModal'
import { formatAmount, quoteGroups, quoteProducts, quoteTotal, useQuoteDraft, type QuoteGroup, type QuoteLine, type QuoteProduct } from '../quote-draft'
import './quote-builder-page.css'

export default function QuoteBuilderPage() {
  const { draft, setDraft } = useQuoteDraft()
  const { state } = useLocation()
  const [group, setGroup] = useState<QuoteGroup>('items')
  const [search, setSearch] = useState('')
  const [selectedProduct, setSelectedProduct] = useState<QuoteProduct>()
  const [showSummary, setShowSummary] = useState(false)
  const [editingLine, setEditingLine] = useState<QuoteLine>()
  const products = quoteProducts.filter((product) => product.group === group && matchesOrderSearch(product.name, search))
  const back = ['/dashboard', '/orders', '/calendar', '/catalog', '/clients'].includes(state?.from) ? state.from : '/dashboard'

  return (
    <CatalogSubpage title="Vamos fazer o seu orçamento!" back={back} className="quote-builder">
      <div className="quote-builder-toolbar">
        <label className="quote-search">
          <InitialIcon name="search" />
          <input type="search" aria-label="Pesquisar produtos" placeholder="Pesquisar produtos" value={search} onChange={(event) => setSearch(event.target.value)} />
        </label>
        <OrderFilters options={quoteGroups} value={group} onChange={setGroup} label="Categoria de produtos" />
      </div>
      <div className="quote-product-grid" role="region" aria-label="Produtos do orçamento">
        {!products.length && <p role="status">Nenhum produto encontrado.</p>}
        {products.map((product) => (
          <button key={product.id} type="button" className="quote-product-card" aria-haspopup="dialog" onClick={() => setSelectedProduct(product)}>
            <strong>{product.name}</strong>
            <span>Preço base: {formatAmount(product.cents)}</span>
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
