import { useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { CatalogSubpage } from '../../catalog/components/CatalogSubpage'
import { InitialIcon } from '../../dashboard/pages/InitialPageLayout'
import QuoteClientsModal from '../components/modals/QuoteClientsModal'
import { canFinalizeQuote, finalizeQuoteDraft, useQuoteDraft, type QuoteDraft } from '../quote-draft'
import './finalize-quote-page.css'

export default function FinalizeQuotePage() {
  const { draft, setDraft } = useQuoteDraft()
  const navigate = useNavigate()
  const { state } = useLocation()
  const [choosingClient, setChoosingClient] = useState(false)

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
      <form className="quote-finalize-form" onSubmit={finalize}>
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
              <option>Pix</option><option>Dinheiro</option><option>Cartão de crédito</option><option>Cartão de débito</option>
            </select>
          </label>
          <fieldset className="quote-delivery-choice">
            <legend>Tipo de entrega</legend>
            {(['Entrega', 'Retirada'] as const).map((option) => (
              <button key={option} type="button" aria-pressed={draft.delivery === option} onClick={() => update('delivery', option)}>{option}</button>
            ))}
          </fieldset>
          <fieldset className="quote-date-time">
            <legend>Data de entrega</legend>
            <input type="date" aria-label="Data de entrega" value={draft.date} onChange={(event) => update('date', event.target.value)} required />
            <input type="time" aria-label="Horário de entrega" value={draft.time} onChange={(event) => update('time', event.target.value)} required />
          </fieldset>
          <label>Observações
            <textarea value={draft.notes} onChange={(event) => update('notes', event.target.value)} placeholder="Uma coisa MUITO importante quando vocês forem casar é saber se a pessoa tem senso de urgência e" />
          </label>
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
