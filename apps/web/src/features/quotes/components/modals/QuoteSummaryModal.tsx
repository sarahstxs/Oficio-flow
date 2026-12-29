import { useLocation, useNavigate } from 'react-router'
import { CatalogSheet } from '../../../catalog/components/modals/CatalogSheet'
import { currency } from '../../../orders/pages/order-demo'
import { lineTotal, minimumQuantity, useQuoteDraft, type QuoteLine } from '../../quote-draft'
import { QuoteQuantity } from '../QuoteQuantity'
import './quote-summary-modal.css'

export default function QuoteSummaryModal({ onClose, onEdit }: { onClose: () => void; onEdit?: (line: QuoteLine) => void }) {
  const navigate = useNavigate()
  const { state } = useLocation()
  const { draft, setDraft } = useQuoteDraft()

  function adjustQuantity(item: QuoteLine, direction: -1 | 1) {
    const quantity = Number((item.quantity + direction * minimumQuantity(item.product)).toFixed(3))
    if (quantity > (item.product.maximumQuantity ?? Infinity)) return
    setDraft((current) => ({
      ...current,
      lines: current.lines.map((line) => line.id === item.id
        ? { ...line, quantity }
        : line).filter(({ quantity }) => quantity > 0),
    }))
  }

  return (
    <CatalogSheet title="Itens do orçamento" className="quote-sheet quote-summary-sheet" onClose={onClose}>
      <div className="quote-summary-list catalog-scroll" role="region" aria-label="Itens selecionados" tabIndex={0}>
        {!draft.lines.length && <p role="status">O orçamento ainda está sem itens.</p>}
        {draft.lines.map((line) => (
          <article key={line.id} className="quote-summary-card">
            <div className="quote-summary-row">
              <h3>{line.product.name}</h3>
              <strong>{currency.format(lineTotal(line) / 100)}</strong>
            </div>
            <p>Valor unitário: <strong>{currency.format(line.product.cents / 100)}</strong></p>
            <div className="quote-summary-row">
              <button className="quote-summary-edit" type="button" aria-haspopup="dialog" onClick={() => onEdit?.(line)}>Editar</button>
              <QuoteQuantity label={line.product.name} quantity={line.quantity} canIncrease={line.quantity + minimumQuantity(line.product) <= (line.product.maximumQuantity ?? Infinity) + 1e-9} onDecrease={() => adjustQuantity(line, -1)} onIncrease={() => adjustQuantity(line, 1)} />
            </div>
          </article>
        ))}
      </div>
      <div className="quote-sheet-footer">
        <button className="catalog-primary" type="button" onClick={() => navigate('/quotes/finalize', { state })} disabled={!draft.lines.length}>Finalizar orçamento</button>
      </div>
    </CatalogSheet>
  )
}
