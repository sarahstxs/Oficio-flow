import { useEffect, useState, type FormEvent, type InputHTMLAttributes } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { CatalogSubpage } from '../../catalog/components/CatalogSubpage'
import { readCatalogValue } from '../../catalog/components/catalog-storage'
import { currency } from '../../orders/pages/order-demo'
import { customerPath, useCustomerData, type CustomerAddress } from '../../clients/customer-api'
import { CustomerFeedback } from '../../clients/pages/client-pages'
import { canFinalizeQuote, finalizeQuoteDraft, useQuoteDraft } from '../quote-draft'
import { calculateFreight, readFreightRate } from '../quote-freight'
import { measureQuoteRoute, normalizeCep, type QuoteRoute } from '../quote-route'
import './quote-address-page.css'

export default function QuoteAddressPage() {
  const { draft, setDraft } = useQuoteDraft()
  const navigate = useNavigate()
  const { state } = useLocation()
  const [rateCents] = useState(() => draft.freight?.rateCents ?? readFreightRate())
  const [selectedAddressId, setSelectedAddressId] = useState('')
  const customerId = draft.client?.id
  const addresses = useCustomerData<CustomerAddress[]>(customerId && /^\d+$/.test(customerId)
    ? customerPath(customerId) + '/addresses' : undefined)
  const savedAddress = addresses.data?.find((entry) => entry.id === selectedAddressId)
  const address = savedAddress ? {
    street: savedAddress.street,
    district: savedAddress.district ?? '',
    city: savedAddress.city,
    state: savedAddress.stateCode ?? '',
    number: savedAddress.streetNumber ?? '',
    complement: savedAddress.addressLine2 ?? '',
  } : draft.freight?.address
  const [zip, setZip] = useState(draft.freight?.address.zip ?? '')
  const [origin] = useState(() => normalizeCep(readCatalogValue<{ zip?: string }>('oficio:business:address', {}).zip ?? ''))
  const [attempt, setAttempt] = useState(0)
  const [lookup, setLookup] = useState<{ cep: string; attempt: number } & ({ route: QuoteRoute } | { error: string })>()
  const cep = normalizeCep(zip)
  const needsAddress = draft.delivery === 'Entrega' && canFinalizeQuote(draft)
  const currentLookup = lookup?.cep === cep && lookup.attempt === attempt ? lookup : undefined
  const route = currentLookup && 'route' in currentLookup ? currentLookup.route : undefined
  const error = currentLookup && 'error' in currentLookup ? currentLookup.error : undefined
  const loading = Boolean(origin && cep && !currentLookup)
  const candidate = route && rateCents !== undefined ? calculateFreight(route.roundTripKm, rateCents) : NaN
  const freightCents = Number.isSafeInteger(candidate) ? candidate : undefined

  useEffect(() => {
    if (!needsAddress || !origin || !cep) return
    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      try {
        const route = await measureQuoteRoute(origin, cep, AbortSignal.any([controller.signal, AbortSignal.timeout(12000)]))
        if (!controller.signal.aborted) setLookup({ cep, attempt, route })
      } catch (reason) {
        if (controller.signal.aborted) return
        const error = reason instanceof Error && reason.name === 'Error' && !(reason instanceof TypeError)
          ? reason.message
          : 'O serviço de rotas está indisponível. Tente novamente.'
        setLookup({ cep, attempt, error })
      }
    }, 300)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [needsAddress, origin, cep, attempt])

  if (!needsAddress) return <Navigate to="/quotes/finalize" replace state={state} />

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!route || rateCents === undefined || freightCents === undefined) return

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
        complement: field('complement'),
      },
      ...route,
      rateCents,
      totalCents: freightCents,
    }
    setDraft((current) => finalizeQuoteDraft({ ...current, freight }))
    navigate('/quotes/details', { state })
  }

  return (
    <CatalogSubpage title="Endereço do pedido" back="/quotes/finalize" backState={state} className="quote-address">
      <form className="quote-address-form" onSubmit={submit}>
        {addresses.error && <CustomerFeedback {...addresses} />}
        {addresses.data && addresses.data.length > 0 && (
          <label className="quote-address-field">
            Endereço salvo
            <select value={selectedAddressId} onChange={(event) => {
              const id = event.target.value
              const selected = addresses.data?.find((entry) => entry.id === id)
              const nextZip = selected?.postalCode ?? (id ? '' : draft.freight?.address.zip ?? '')
              setSelectedAddressId(id)
              setZip(nextZip)
              if (normalizeCep(nextZip) !== cep) setLookup(undefined)
            }}>
              <option value="">Preencher manualmente</option>
              {addresses.data.map((entry) => (
                <option key={entry.id} value={entry.id}>
                  {entry.label ? `${entry.label} · ` : ''}{entry.street}, {entry.streetNumber}{entry.isDefault && ' (padrão)'}
                </option>
              ))}
            </select>
          </label>
        )}
        <div className="quote-address-fields" key={selectedAddressId}>
          <AddressField label="CEP" name="zip" autoComplete="postal-code" inputMode="numeric" pattern="[0-9]{5}-?[0-9]{3}" maxLength={9} value={zip} onChange={(event) => { setZip(event.target.value); if (normalizeCep(event.target.value) !== cep) setLookup(undefined) }} placeholder="70501-900" />
          <AddressField label="Rua" name="street" autoComplete="address-line1" defaultValue={address?.street} placeholder="Rua da Graça" />
          <AddressField label="Bairro" name="district" autoComplete="address-level3" defaultValue={address?.district} placeholder="Embu das Artes" />
          <div className="quote-address-city">
            <AddressField label="Cidade" name="city" autoComplete="address-level2" defaultValue={address?.city} placeholder="Sorocaba" />
            <AddressField label="Estado" name="state" autoComplete="address-level1" pattern="[A-Za-z]{2}" maxLength={2} defaultValue={address?.state} placeholder="SP" />
          </div>
          <AddressField label="Número" name="number" defaultValue={address?.number} placeholder="123" />
          <label className="quote-address-field">Complemento (opcional)<input name="complement" defaultValue={address?.complement} maxLength={120} /></label>
          <section className="quote-freight-card" aria-labelledby="quote-freight-heading">
            <h2 id="quote-freight-heading">Informações sobre frete</h2>
            <dl>
              <div><dt>Km de ida:</dt><dd>{route ? `${route.oneWayKm.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} km` : '—'}</dd></div>
              <div><dt>Taxa por km:</dt><dd>{rateCents === undefined ? 'Taxa inválida' : currency.format(rateCents / 100)}</dd></div>
              <div><dt>Valor do frete:</dt><dd><output aria-live="polite">{freightCents === undefined ? '—' : currency.format(freightCents / 100)}</output></dd></div>
            </dl>
            {!origin ? (
              <p>Cadastre o CEP em <Link to="/catalog/address">Endereço do negócio</Link> para calcular o frete.</p>
            ) : loading ? (
              <p role="status">Calculando a rota entre os CEPs…</p>
            ) : error ? (
              <p role="status">{error} <button className="quote-freight-retry" type="button" onClick={() => setAttempt((value) => value + 1)}>Tentar novamente</button></p>
            ) : (
              <p>{rateCents === undefined ? 'Confira a taxa por km nas informações do negócio.' : route ? 'Estimativa de ida e volta baseada nos CEPs.' : 'Informe o CEP de entrega para calcular o frete.'}</p>
            )}
            {route && <p className="quote-freight-attribution">Rota por <a href="https://project-osrm.org/">OSRM</a> · © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a></p>}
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
