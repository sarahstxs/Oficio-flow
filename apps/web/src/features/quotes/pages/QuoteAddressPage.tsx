import { useState, type FormEvent, type InputHTMLAttributes } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { CatalogSubpage } from '../../catalog/components/CatalogSubpage'
import { currency } from '../../orders/pages/order-demo'
import { canFinalizeQuote, finalizeQuoteDraft, useQuoteDraft } from '../quote-draft'
import { calculateFreight, readFreightRate } from '../quote-freight'
import './quote-address-page.css'

export default function QuoteAddressPage() {
  const { draft, setDraft } = useQuoteDraft()
  const navigate = useNavigate()
  const { state } = useLocation()
  const [rateCents] = useState(() => draft.freight?.rateCents ?? readFreightRate())
  const [distance, setDistance] = useState(draft.freight?.oneWayKm.toLocaleString('pt-BR', { useGrouping: false }) ?? '')
  const address = draft.freight?.address
  const km = /^\d{1,5}([,.]\d{1,3})?$/.test(distance.trim()) ? Number(distance.trim().replace(',', '.')) : NaN
  const candidate = Number.isFinite(km) && km > 0 && rateCents !== undefined ? calculateFreight(km, rateCents) : NaN
  const freightCents = Number.isSafeInteger(candidate) ? candidate : undefined

  if (draft.delivery !== 'Entrega' || !canFinalizeQuote(draft)) return <Navigate to="/quotes/finalize" replace state={state} />

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (rateCents === undefined || freightCents === undefined) return

    const fields = new FormData(event.currentTarget)
    const field = (name: string) => String(fields.get(name) ?? '').trim()
    const street = field('street')
    const district = field('district')
    const city = field('city')
    const number = field('number')
    if (!street || !district || !city || !number) return

    const freight = {
      address: {
        zip: field('zip').replace(/^(\d{5})(\d{3})$/, '$1-$2'),
        street,
        district,
        city,
        state: field('state').toUpperCase(),
        number,
      },
      oneWayKm: km,
      rateCents,
      totalCents: freightCents,
    }
    setDraft((current) => finalizeQuoteDraft({ ...current, freight }))
    navigate('/quotes/details', { state })
  }

  return (
    <CatalogSubpage title="Endereço do pedido" back="/quotes/finalize" backState={state} className="quote-address">
      <form className="quote-address-form" onSubmit={submit}>
        <div className="quote-address-fields">
          <AddressField label="CEP" name="zip" autoComplete="postal-code" inputMode="numeric" pattern="[0-9]{5}-?[0-9]{3}" defaultValue={address?.zip} placeholder="70501-900" />
          <AddressField label="Rua" name="street" autoComplete="address-line1" defaultValue={address?.street} placeholder="Rua da Graça" />
          <AddressField label="Bairro" name="district" autoComplete="address-level3" defaultValue={address?.district} placeholder="Embu das Artes" />
          <div className="quote-address-city">
            <AddressField label="Cidade" name="city" autoComplete="address-level2" defaultValue={address?.city} placeholder="Sorocaba" />
            <AddressField label="Estado" name="state" autoComplete="address-level1" pattern="[A-Za-z]{2}" maxLength={2} defaultValue={address?.state} placeholder="SP" />
          </div>
          <AddressField label="Número" name="number" defaultValue={address?.number} placeholder="123" />
          <section className="quote-freight-card" aria-labelledby="quote-freight-heading">
            <h2 id="quote-freight-heading">Informações sobre frete</h2>
            <label className="quote-freight-distance">
              <span>Km de ida:</span>
              <input name="distance" inputMode="decimal" pattern="[0-9]{1,5}([,.][0-9]{1,3})?" value={distance} onChange={(event) => setDistance(event.target.value)} placeholder="Ex. 23,9" required />
            </label>
            <dl>
              <div><dt>Taxa por km:</dt><dd>{rateCents === undefined ? 'Taxa inválida' : currency.format(rateCents / 100)}</dd></div>
              <div><dt>Valor do frete:</dt><dd><output aria-live="polite">{freightCents === undefined ? '—' : currency.format(freightCents / 100)}</output></dd></div>
            </dl>
            <p>{rateCents === undefined ? 'Confira a taxa por km nas informações do negócio.' : 'Cálculo com a distância de ida e volta.'}</p>
          </section>
        </div>
        <div className="quote-address-footer">
          <button className="catalog-primary" type="submit" disabled={freightCents === undefined}>Finalizar orçamento</button>
        </div>
      </form>
    </CatalogSubpage>
  )
}

function AddressField({ label, ...input }: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return <label className="quote-address-field">{label}<input {...input} required /></label>
}
