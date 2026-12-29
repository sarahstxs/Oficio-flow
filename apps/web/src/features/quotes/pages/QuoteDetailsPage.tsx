import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { authError } from '../../auth/auth-api'
import { ordersApi, PricingChanged, quoteWithPreview, type QuotePreview } from '../../orders/orders-api'
import { InitialIcon } from '../../dashboard/pages/InitialPageLayout'
import { currency } from '../../orders/pages/order-demo'
import { canFinalizeQuote, useQuoteDraft } from '../quote-draft'
import { useAccountProfile } from '../../auth/RequireSession'
import { downloadQuoteImage } from '../quote-image'
import { formatQuoteAddress } from '../quote-freight'
import './quote-details-page.css'

export default function QuoteDetailsPage() {
  const { profile: { business } } = useAccountProfile()
  const { draft, clearDraft } = useQuoteDraft()
  const navigate = useNavigate()
  const { state } = useLocation()
  const [notice, setNotice] = useState<{ text: string; error?: boolean }>()

  const [preview, setPreview] = useState<QuotePreview>()
  const [saving, setSaving] = useState(false)
  const leavingAfterSave = useRef(false)
  const [image, setImage] = useState<{ blob: Blob; token: string }>()

  useEffect(() => {
    if (!canFinalizeQuote(draft) || (draft.delivery === 'Entrega' && !draft.freight)) return
    const request = new AbortController()
    setPreview(undefined)
    ordersApi.preview(draft, request.signal)
      .then(setPreview)
      .catch((reason) => {
        if (!request.signal.aborted) setNotice({ text: authError(reason), error: true })
      })
    return () => request.abort()
  }, [draft])

  if (leavingAfterSave.current) return null
  if (!draft.lines.length) return <Navigate to="/quotes/new" replace state={state} />
  if (!draft.client || !draft.payment || !draft.date || !draft.time) return <Navigate to="/quotes/finalize" replace state={state} />
  const freight = draft.delivery === 'Entrega' ? draft.freight : undefined
  if (draft.delivery === 'Entrega' && !freight) return <Navigate to="/quotes/address" replace state={state} />
  if (!draft.id || !draft.finalizedAt) return <Navigate to="/quotes/finalize" replace state={state} />

  const totals = preview?.totals
  const isDelivery = draft.delivery === 'Entrega'
  const scheduling = `${draft.date.split('-').reverse().join('/')} | ${draft.time.replace(':', 'h')}`
  const createdAt = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(draft.finalizedAt))
  const address = freight ? formatQuoteAddress(freight.address) : 'Retirada no local'
  const facts = totals ? [
    ['Quantidade de itens:', String(draft.lines.length)],
    ['Valor dos itens:', currency.format(Number(totals?.subtotalAmount))],
    ['Desconto:', currency.format(Number(totals?.discountAmount))],
    ['Valor extra:', currency.format(Number(totals?.extrasAmount))],
    ['Modalidade de entrega:', draft.delivery],
    ['Taxa de entrega:', currency.format(Number(totals?.deliveryFee))],
    ['Status do pagamento:', 'Pendente'],
    ['Forma de pagamento:', draft.payment],
    ['Valor total do pedido:', currency.format(Number(totals?.totalAmount))],
    ['Entrada:', currency.format(Number(totals.depositAmount))],
  ] : []

  async function generateImage() {
    if (!preview) return
    try {
      const blob = await downloadQuoteImage(quoteWithPreview(draft, preview), [['Endereço:', address], ...facts], scheduling, business.logoUrl)
      setImage({ blob, token: preview.pricingToken })
      setNotice({ text: 'Imagem do orçamento gerada.' })
    } catch {
      setNotice({ text: 'Não foi possível gerar a imagem.', error: true })
    }
  }

  async function save() {
    if (saving || !draft.id || !preview) return
    setSaving(true)
    setNotice(undefined)
    try {
      const saved = await ordersApi.publish(draft, draft.id, preview.pricingToken)
      if (image?.token === preview.pricingToken) {
        try {
          await ordersApi.uploadImage(saved.id, image.blob)
        } catch (reason) {
          setNotice({ text: `Orçamento salvo. O PNG não foi armazenado: ${authError(reason)}`, error: true })
          return
        }
      }
      leavingAfterSave.current = true
      clearDraft()
      navigate('/dashboard', { replace: true })
    } catch (reason) {
      if (reason instanceof PricingChanged) {
        setPreview(reason.preview)
        setNotice({ text: reason.message, error: true })
      } else {
        setNotice({ text: authError(reason), error: true })
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <main className="catalog-subpage quote-details">
      <div className="catalog-subpage-content">
        <header className="quote-details-heading">
          <h1>{draft.client.name}</h1>
          <span>{isDelivery ? 'A ser entregue' : 'Retirada'}</span>
          <strong>{scheduling}</strong>
          <p><InitialIcon name="pin" /> {freight && freight.distanceKnown !== false ? `${(freight.roundTripKm ?? freight.oneWayKm * 2).toLocaleString('pt-BR', { maximumFractionDigits: 2 })} km ida e volta` : address}</p>
        </header>
        <section className="quote-details-card" aria-label="Dados do orçamento">
          <dl className="quote-details-top">
            <div><dt>Pedido em:</dt><dd>{createdAt}</dd></div>
            <div><dt>Endereço:</dt><dd>{address}</dd></div>
          </dl>
          <dl className="quote-details-values">
            {!preview && !notice?.error && <div><dt>Calculando orçamento…</dt><dd /></div>}
            {facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
          </dl>
        </section>
        <div className="quote-details-actions">
          <button type="button" className="oficio-secondary-action" disabled={!preview || saving} onClick={generateImage}>Gerar orçamento</button>
          <button type="button" className="catalog-primary quote-save" disabled={!preview || saving} onClick={save}>Salvar orçamento</button>
          <Link to="/quotes/new" state={state} className="catalog-primary quote-back">Voltar para orçamento</Link>
          {notice && <p role={notice.error ? 'alert' : 'status'}>{notice.text}</p>}
        </div>
      </div>
    </main>
  )
}
