import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { authError } from '../../auth/auth-api'
import { ordersApi, PricingChanged, quoteWithPreview, type QuotePreview } from '../../orders/orders-api'
import { InitialIcon } from '../../dashboard/pages/InitialPageLayout'
import { currency } from '../../orders/pages/order-demo'
import { canFinalizeQuote, useQuoteDraft } from '../quote-draft'
import { useAccountProfile } from '../../auth/RequireSession'
import { generateQuoteImage, quoteImageFile } from '../quote-image'
import { CatalogSheet } from '../../catalog/components/modals/CatalogSheet'
import { isTutorial } from '../../tutorial/tutorial-mode'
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
  const [generating, setGenerating] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  const [imageUrl, setImageUrl] = useState('')
  const [shareNotice, setShareNotice] = useState('')

  useEffect(() => {
    if (!image || !shareOpen) return
    const url = URL.createObjectURL(image.blob)
    setImageUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [image, shareOpen])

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
    if (!preview || generating) return
    setGenerating(true)
    setNotice(undefined)
    setShareNotice('')
    try {
      const blob = await generateQuoteImage(quoteWithPreview(draft, preview), preview, scheduling, address, business)
      setImage({ blob, token: preview.pricingToken })
      setNotice({ text: 'Imagem do orçamento gerada.' })
      if (!isTutorial) {
        setShareOpen(true)
        const file = quoteImageFile(blob, draft.id)
        if (navigator.userActivation?.isActive && navigator.canShare?.({ files: [file] })) {
          try {
            await navigator.share({ files: [file], title: 'Orçamento' })
          } catch {
            // A prévia permanece disponível se o compartilhamento for cancelado.
          }
        }
      }
    } catch {
      setNotice({ text: 'Não foi possível gerar a imagem.', error: true })
    } finally {
      setGenerating(false)
    }
  }

  async function shareImage() {
    if (!image) return
    const file = quoteImageFile(image.blob, draft.id)
    setShareNotice('')
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: 'Orçamento' })
      } catch (error) {
        if (!(error instanceof DOMException && error.name === 'AbortError')) {
          setShareNotice('Não foi possível abrir o compartilhamento. Tente novamente.')
        }
      }
      return
    }
    try {
      if (!navigator.clipboard?.write || typeof ClipboardItem === 'undefined') throw new Error()
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': image.blob })])
      setShareNotice('Imagem copiada. Abra a conversa no WhatsApp e cole a imagem.')
    } catch {
      setShareNotice('Este navegador não permite compartilhar ou copiar imagens. Use o Ofício no celular para compartilhar pelo menu do aparelho.')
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
          <button type="button" className="oficio-secondary-action" disabled={!preview || saving || generating} onClick={generateImage}>{generating ? 'Gerando imagem…' : 'Gerar orçamento'}</button>
          <button type="button" className="catalog-primary quote-save" disabled={!preview || saving} onClick={save}>Salvar orçamento</button>
          <Link to="/quotes/new" state={state} className="catalog-primary quote-back">Voltar para orçamento</Link>
          {notice && <p role={notice.error ? 'alert' : 'status'}>{notice.text}</p>}
        </div>
      </div>
      {shareOpen && image && (
        <CatalogSheet title="Compartilhar orçamento" className="quote-share-sheet" onClose={() => { setShareOpen(false); setShareNotice(''); setImageUrl('') }}>
          <p>Confira a imagem e escolha o WhatsApp no menu de compartilhamento para enviar à cliente.</p>
          {imageUrl && <div className="quote-share-preview"><img src={imageUrl} alt="Prévia do orçamento para a cliente" /></div>}
          <button type="button" className="catalog-primary" onClick={() => void shareImage()}>Compartilhar imagem</button>
          {shareNotice && <p role="status">{shareNotice}</p>}
        </CatalogSheet>
      )}
    </main>
  )
}
