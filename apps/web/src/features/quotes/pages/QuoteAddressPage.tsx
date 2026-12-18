import { useEffect, useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { authError, authRequest } from '../../auth/auth-api'
import { CatalogSubpage } from '../../catalog/components/CatalogSubpage'
import { customerPath, useCustomerData, type CustomerAddress } from '../../clients/customer-api'
import { CustomerFeedback } from '../../clients/pages/client-pages'
import { currency } from '../../orders/pages/order-demo'
import { canFinalizeQuote, finalizeQuoteDraft, useQuoteDraft } from '../quote-draft'
import type { QuoteAddress } from '../quote-freight'
import './quote-address-page.css'

const emptyAddress: QuoteAddress = { zip: '', street: '', district: '', city: '', state: '', number: '', complement: '' }
type Postal = { street?: string; district?: string; city?: string; state?: string }
type Estimate = { oneWayKm: string | null; roundTripKm: string | null; pricePerKm: string; finalFee: string }

export default function QuoteAddressPage() {
  const { draft, setDraft } = useQuoteDraft()
  const navigate = useNavigate()
  const { state } = useLocation()
  const [address, setAddress] = useState(draft.freight?.address ?? emptyAddress)
  const [savedId, setSavedId] = useState('')
  const [distance, setDistance] = useState('')
  const [rate, setRate] = useState('')
  const [override, setOverride] = useState('')
  const [estimate, setEstimate] = useState<Estimate>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [lookupPostal, setLookupPostal] = useState(false)
  const customerId = draft.client?.id
  const addresses = useCustomerData<CustomerAddress[]>(customerId ? customerPath(customerId) + '/addresses' : undefined)
  const cep = address.zip.trim().replace('-', '')

  useEffect(() => {
    if (!lookupPostal || !/^[0-9]{8}$/.test(cep)) return
    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      authRequest<Postal>(`/postal-codes/${cep}`, 'GET', undefined, controller.signal)
        .then((found) => setAddress((current) => current.zip.replace('-', '') === cep ? {
          ...current, street: found.street || current.street, district: found.district || current.district,
          city: found.city || current.city, state: found.state || current.state,
        } : current))
        .catch(() => { if (!controller.signal.aborted) setLookupPostal(false) })
    }, 300)
    return () => { window.clearTimeout(timer); controller.abort() }
  }, [cep, lookupPostal])

  if (draft.delivery !== 'Entrega' || !canFinalizeQuote(draft)) return <Navigate to="/quotes/finalize" replace state={state} />

  function update(field: keyof QuoteAddress, value: string) {
    setAddress((current) => ({ ...current, [field]: value }))
    if (field === 'zip') setLookupPostal(true)
    setEstimate(undefined)
  }

  function selectSaved(id: string) {
    setSavedId(id)
    setLookupPostal(false)
    setEstimate(undefined)
    const saved = addresses.data?.find((item) => item.id === id)
    setAddress(saved ? {
      zip: saved.postalCode ?? '', street: saved.street, number: saved.streetNumber ?? '',
      district: saved.district ?? '', city: saved.city ?? '', state: saved.stateCode ?? '',
      complement: saved.addressLine2 ?? '',
    } : emptyAddress)
  }

  function updateOverride(setter: (value: string) => void, value: string) {
    setter(value)
    setEstimate(undefined)
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    if (estimate) {
      const freight = {
        address,
        oneWayKm: Number(estimate.oneWayKm ?? 0),
        distanceKnown: estimate.oneWayKm !== null,
        roundTripKm: Number(estimate.roundTripKm ?? 0),
        rateCents: Math.round(Number(estimate.pricePerKm) * 100),
        totalCents: Math.round(Number(estimate.finalFee) * 100),
      }
      setDraft((current) => finalizeQuoteDraft({ ...current, freight }))
      navigate('/quotes/details', { state })
      return
    }

    setBusy(true)
    setError('')
    try {
      setEstimate(await authRequest<Estimate>('/delivery/estimates', 'POST', {
        deliveryAddress: {
          postalCode: address.zip, street: address.street, streetNumber: address.number,
          addressLine2: address.complement, district: address.district, city: address.city, stateCode: address.state,
        },
        oneWayKmOverride: distance.trim().replace(',', '.') || undefined,
        pricePerKmOverride: rate.trim().replace(',', '.') || undefined,
        feeOverride: override.trim().replace(',', '.') || undefined,
      }))
    } catch (reason) {
      setError(authError(reason))
    } finally {
      setBusy(false)
    }
  }

  const fields = [
    ['zip', 'CEP', 9], ['street', 'Rua', 160], ['district', 'Bairro', 100],
    ['city', 'Cidade', 100], ['state', 'Estado', 2], ['number', 'Número', 30], ['complement', 'Complemento', 120],
  ] as const

  return (
    <CatalogSubpage title="Endereço do pedido" back="/quotes/finalize" backState={state} className="quote-address">
      <form className="quote-address-form" onSubmit={(event) => void submit(event)}>
        <div className="quote-address-fields">
          {addresses.error && <CustomerFeedback {...addresses} />}
          {!!addresses.data?.length && (
            <label className="quote-address-field">Endereço salvo
              <select value={savedId} disabled={busy} onChange={(event) => selectSaved(event.target.value)}>
                <option value="">Preencher manualmente</option>
                {addresses.data.map((item) => <option key={item.id} value={item.id}>{item.label || item.street}, {item.streetNumber}</option>)}
              </select>
            </label>
          )}
          {fields.map(([key, label, maxLength]) => (
            <label key={key} className="quote-address-field">{label}
              <input value={address[key] ?? ''} maxLength={maxLength} disabled={busy} required={key !== 'complement'}
                inputMode={key === 'zip' ? 'numeric' : 'text'} pattern={key === 'zip' ? '[0-9]{5}-?[0-9]{3}' : undefined}
                onChange={(event) => update(key, event.target.value)} />
            </label>
          ))}
          <section className="quote-freight-card" aria-labelledby="quote-freight-heading">
            <h2 id="quote-freight-heading">Frete</h2>
            <label className="quote-address-field">Distância de ida em km (opcional)
              <input inputMode="decimal" value={distance} disabled={busy} onChange={(event) => updateOverride(setDistance, event.target.value)} />
            </label>
            <label className="quote-address-field">Tarifa por km (opcional)
              <input inputMode="decimal" value={rate} disabled={busy} onChange={(event) => updateOverride(setRate, event.target.value)} />
            </label>
            <label className="quote-address-field">Valor fixo (opcional)
              <input inputMode="decimal" value={override} disabled={busy} onChange={(event) => updateOverride(setOverride, event.target.value)} />
            </label>
            {error && <p role="alert">{error}</p>}
            {estimate && <p role="status">Frete de {currency.format(Number(estimate.finalFee))}{estimate.roundTripKm && ` · ${Number(estimate.roundTripKm).toLocaleString('pt-BR')} km ida e volta`}</p>}
          </section>
        </div>
        <div className="quote-address-footer">
          <button className="catalog-primary" disabled={busy}>{busy ? 'Calculando…' : estimate ? 'Finalizar orçamento' : 'Calcular frete'}</button>
        </div>
      </form>
    </CatalogSubpage>
  )
}
