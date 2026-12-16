import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { saveCatalogValue } from '../../catalog/components/catalog-storage'
import { InitialIcon } from '../../dashboard/pages/InitialPageLayout'
import { currency } from '../../orders/pages/order-demo'
import { quoteItemsSubtotal, quoteOrigin, quoteTotal, useQuoteDraft } from '../quote-draft'
import { downloadQuoteImage } from '../quote-image'
import { formatQuoteAddress } from '../quote-freight'
import './quote-details-page.css'

export default function QuoteDetailsPage() {
  const { draft, clearDraft } = useQuoteDraft()
  const navigate = useNavigate()
  const { state } = useLocation()
  const [notice, setNotice] = useState<{ text: string; error?: boolean }>()

  if (!draft.lines.length) return <Navigate to="/quotes/new" replace state={state} />
  if (!draft.client || !draft.payment || !draft.date || !draft.time) return <Navigate to="/quotes/finalize" replace state={state} />
  const freight = draft.delivery === 'Entrega' ? draft.freight : undefined
  if (draft.delivery === 'Entrega' && !freight) return <Navigate to="/quotes/address" replace state={state} />
  if (!draft.id || !draft.finalizedAt) return <Navigate to="/quotes/finalize" replace state={state} />

  const storageKey = `oficio:saved-quote:${draft.id}`
  const subtotal = quoteItemsSubtotal(draft.lines)
  const total = quoteTotal(draft.lines)
  const isDelivery = draft.delivery === 'Entrega'
  const scheduling = `${draft.date.split('-').reverse().join('/')} | ${draft.time.replace(':', 'h')}`
  const createdAt = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(draft.finalizedAt))
  const address = freight ? formatQuoteAddress(freight.address) : 'Retirada no local'
  const facts = [
    ['Quantidade de itens:', String(draft.lines.length)],
    ['Valor dos itens:', currency.format(subtotal / 100)],
    ['Desconto:', currency.format(0)],
    ['Valor extra:', currency.format((total - subtotal) / 100)],
    ['Modalidade de entrega:', draft.delivery],
    ['Taxa de entrega:', currency.format((freight?.totalCents ?? 0) / 100)],
    ['Status do pagamento:', 'Pendente'],
    ['Forma de pagamento:', draft.payment],
    ['Valor total do pedido:', currency.format((total + (freight?.totalCents ?? 0)) / 100)],
  ]

  async function generateImage() {
    try {
      await downloadQuoteImage(draft, [['Endereço:', address], ...facts], scheduling)
      setNotice({ text: 'Imagem do orçamento gerada.' })
    } catch {
      setNotice({ text: 'Não foi possível gerar a imagem.', error: true })
    }
  }

  function save() {
    try {
      saveCatalogValue(storageKey, draft)
      clearDraft()
      navigate(quoteOrigin(state?.from), { replace: true })
    } catch {
      setNotice({ text: 'Não foi possível salvar o orçamento neste navegador.', error: true })
    }
  }

  return (
    <main className="catalog-subpage quote-details">
      <div className="catalog-subpage-content">
        <header className="quote-details-heading">
          <h1>{draft.client.name}</h1>
          <span>{isDelivery ? 'A ser entregue' : 'Retirada'}</span>
          <strong>{scheduling}</strong>
          <p><InitialIcon name="pin" /> {freight ? `${(freight.roundTripKm ?? freight.oneWayKm * 2).toLocaleString('pt-BR', { maximumFractionDigits: 2 })} km ida e volta` : address}</p>
        </header>
        <section className="quote-details-card" aria-label="Dados do orçamento">
          <dl className="quote-details-top">
            <div><dt>Pedido em:</dt><dd>{createdAt}</dd></div>
            <div><dt>Endereço:</dt><dd>{address}</dd></div>
          </dl>
          <dl className="quote-details-values">
            {facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
          </dl>
        </section>
        <div className="quote-details-actions">
          <button type="button" className="catalog-primary" onClick={generateImage}>Gerar orçamento</button>
          <button type="button" className="catalog-primary quote-save" onClick={save}>Salvar orçamento</button>
          <Link to="/quotes/new" state={state} className="catalog-primary quote-back">Voltar para orçamento</Link>
          {notice && <p role={notice.error ? 'alert' : 'status'}>{notice.text}</p>}
        </div>
      </div>
    </main>
  )
}
