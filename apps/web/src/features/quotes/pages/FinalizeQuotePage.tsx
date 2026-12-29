import { isTutorial, practiceDate } from '../../tutorial/tutorial-mode'
import { useState, type FormEvent } from 'react'
import { flushSync } from 'react-dom'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { CatalogSubpage } from '../../catalog/components/CatalogSubpage'
import { paymentLabels } from '../../orders/orders-api'
import { InitialIcon } from '../../dashboard/pages/InitialPageLayout'
import QuoteClientsModal from '../components/modals/QuoteClientsModal'
import { canFinalizeQuote, finalizeQuoteDraft, useQuoteDraft, type QuoteDraft } from '../quote-draft'
import './finalize-quote-page.css'

export default function FinalizeQuotePage() {
  const { draft, setDraft } = useQuoteDraft()
  const navigate = useNavigate()
  const { state } = useLocation()
  const [choosingClient, setChoosingClient] = useState(false)
  const [showAdjustments, setShowAdjustments] = useState(false)
  const trainingDate = isTutorial ? practiceDate() : undefined

  if (!draft.lines.length) return <Navigate to="/quotes/new" replace />

  function update<K extends keyof QuoteDraft>(key: K, value: QuoteDraft[K]) {
    setDraft((current) => ({ ...current, [key]: value }))
  }

  function finalize(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!canFinalizeQuote(draft)) return
    if (draft.delivery === 'Entrega') {
      navigate('/quotes/address', { state })
      return
    }

    setDraft(finalizeQuoteDraft)
    navigate('/quotes/details', { state })
  }

  return (
    <CatalogSubpage title="Finalizar orçamento" back={{ pathname: '/quotes/new' }} backState={state} className="quote-finalize">
      <form className="quote-finalize-form" onSubmit={finalize} onInvalid={(event) => {
        if (!showAdjustments && event.target instanceof HTMLElement && event.target.closest('#quote-adjustments')) {
          flushSync(() => setShowAdjustments(true))
        }
      }}>
        <div className="quote-finalize-fields">
          <div className="quote-client-field">
            <span id="quote-client-label">Cliente</span>
            <button className="quote-client-select" type="button" aria-labelledby="quote-client-label quote-client-value" aria-haspopup="dialog" onClick={() => setChoosingClient(true)}>
              <span id="quote-client-value">{draft.client?.name ?? 'Selecione uma cliente'}</span>
              <InitialIcon name="plus" />
            </button>
          </div>
          <label className="quote-select">Forma de pagamento
            <select value={draft.payment} onChange={(event) => update('payment', event.target.value)} required>
              <option value="" disabled>Selecione o tipo de pagamento</option>
              {Object.values(paymentLabels).map((label) => <option key={label}>{label}</option>)}
            </select>
          </label>
          <fieldset className="quote-delivery-choice">
            <legend>Tipo de entrega</legend>
            {(['Entrega', 'Retirada'] as const).map((option) => (
              <button key={option} type="button" disabled={isTutorial && option === 'Retirada'} aria-pressed={draft.delivery === option} onClick={() => update('delivery', option)}>{option}</button>
            ))}
          </fieldset>
          <fieldset className="quote-date-time">
            <legend>Data de entrega</legend>
            <input type="date" aria-label="Data de entrega" min={trainingDate} max={trainingDate} value={draft.date} onChange={(event) => update('date', event.target.value)} required />
            <input type="time" aria-label="Horário de entrega" value={draft.time} onChange={(event) => update('time', event.target.value)} required />
          </fieldset>
          <label>Observações
            <textarea rows={7} value={draft.notes} onChange={(event) => update('notes', event.target.value)} />
          </label>
          <div className="quote-adjustments">
            <button type="button" className="quote-adjustments-toggle" aria-expanded={showAdjustments}
              aria-controls="quote-adjustments" onClick={() => setShowAdjustments((open) => !open)}>
              Ajustes do orçamento
              <span aria-hidden="true" />
            </button>
            <div id="quote-adjustments" className="quote-adjustments-panel" hidden={!showAdjustments}>
              <label>Validade<input type="date" value={draft.quoteValidUntil ?? ''} onChange={(event) => update('quoteValidUntil', event.target.value)} /></label>
              <label>Entrada (%)<input type="number" min="0" max="100" step="0.01" value={draft.depositPercent ?? ''} onChange={(event) => update('depositPercent', event.target.value)} /></label>
              <label>Desconto
                <select value={draft.discountKind ?? ''} onChange={(event) => {
                  const value = event.target.value
                  update('discountKind', value === 'percentage' || value === 'fixed_amount' ? value : undefined)
                }}>
                  <option value="">Sem desconto</option><option value="fixed_amount">Valor em reais</option><option value="percentage">Percentual</option>
                </select>
              </label>
              {draft.discountKind && <label>Valor do desconto<input required type="number" min="0" step="0.01"
                max={draft.discountKind === 'percentage' ? 100 : undefined} value={draft.discountValue ?? ''} onChange={(event) => update('discountValue', event.target.value)} /></label>}
              <label>Total manual<input type="number" min="0" step="0.01" value={draft.totalAmountOverride ?? ''} onChange={(event) => update('totalAmountOverride', event.target.value)} /></label>
            </div>
          </div>
        </div>
        <div className="quote-finalize-footer">
          <button className="catalog-primary" type="submit" disabled={!draft.client}>Finalizar orçamento</button>
        </div>
      </form>
      {choosingClient && (
        <QuoteClientsModal
          onClose={() => setChoosingClient(false)}
          onSelect={(client) => {
            setDraft((current) => ({
              ...current,
              client: { id: client.id, name: client.name },
              freight: current.client?.id === client.id ? current.freight : undefined,
            }))
            setChoosingClient(false)
          }}
        />
      )}
    </CatalogSubpage>
  )
}
