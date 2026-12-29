import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { ApiError, authRequest } from '../../auth/auth-api'
import { CatalogSubpage } from '../../catalog/components/CatalogSubpage'
import { customerPath, useCustomerData, type CustomerAddress } from '../../clients/customer-api'
import { CustomerFeedback } from '../../clients/pages/client-pages'
import { currency } from '../../orders/pages/order-demo'
import { canFinalizeQuote, finalizeQuoteDraft, useQuoteDraft } from '../quote-draft'
import { calculateFreight, type QuoteAddress } from '../quote-freight'
import { measureQuoteRoute, type RouteAddress } from '../quote-route'
import './quote-address-page.css'

const emptyAddress: QuoteAddress = { zip: '', street: '', district: '', city: '', state: '', number: '', complement: '' }
type Postal = { street?: string; district?: string; city?: string; state?: string }
type Estimate = { oneWayKm: number; roundTripKm: number; rateCents: number; totalCents: number }
type ApiEstimate = { oneWayKm: string; roundTripKm: string; pricePerKm: string; finalFee: string }

async function estimateFreight(cep: string, destination: RouteAddress | undefined, signal: AbortSignal): Promise<Estimate> {
  const apiSignal = AbortSignal.any([signal, AbortSignal.timeout(5_000)])
  try {
    const query = new URLSearchParams({ destinationPostalCode: cep })
    const result = await authRequest<ApiEstimate>(`/delivery/estimates?${query}`, 'GET', undefined, apiSignal)
    if ([result?.oneWayKm, result?.roundTripKm, result?.pricePerKm, result?.finalFee]
      .some((value) => typeof value !== 'string' || !/^\d+(\.\d+)?$/.test(value))) {
      throw new TypeError('A API retornou uma estimativa incompleta.')
    }
    return {
      oneWayKm: Number(result.oneWayKm), roundTripKm: Number(result.roundTripKm),
      rateCents: Math.round(Number(result.pricePerKm) * 100), totalCents: Math.round(Number(result.finalFee) * 100),
    }
  } catch (error) {
    const fallbackAllowed = apiSignal.aborted || error instanceof TypeError
      || (error instanceof ApiError && ([400, 404, 405, 422].includes(error.status) || error.status >= 500))
    if (signal.aborted || !fallbackAllowed) throw error
    const [origin, preferences] = await Promise.all([
      authRequest<Partial<RouteAddress> & { postalCode?: string }>('/business/address', 'GET', undefined, signal),
      authRequest<{ deliveryPricePerKm: string }>('/business/preferences', 'GET', undefined, signal),
    ])
    if (!origin.postalCode) throw new Error('Cadastre o CEP do negócio no perfil para calcular o frete.')
    const { street, streetNumber, city, stateCode } = origin
    const addresses = destination && street && streetNumber && city && stateCode
      ? { origin: { street, streetNumber, city, stateCode }, destination }
      : undefined
    const route = await measureQuoteRoute(origin.postalCode, cep, signal, addresses)
    const oneWayKm = Number(route.oneWayKm.toFixed(3))
    const roundTripKm = Number(route.roundTripKm.toFixed(3))
    const rateCents = Math.round(Number(preferences.deliveryPricePerKm) * 100)
    return { oneWayKm, roundTripKm, rateCents, totalCents: calculateFreight(roundTripKm, rateCents) }
  }
}

export default function QuoteAddressPage() {
  const { draft, setDraft } = useQuoteDraft()
  const navigate = useNavigate()
  const { state } = useLocation()
  const [address, setAddress] = useState(draft.freight?.address ?? emptyAddress)
  const [savedId, setSavedId] = useState('')
  const savedFreight = draft.freight
  const [override, setOverride] = useState(() => {
    if (!savedFreight) return ''
    const standard = calculateFreight(savedFreight.roundTripKm ?? 2 * savedFreight.oneWayKm, savedFreight.rateCents)
    return savedFreight.feeMode === 'manual' || (!savedFreight.feeMode && savedFreight.totalCents !== standard)
      ? (savedFreight.totalCents / 100).toFixed(2).replace('.', ',') : ''
  })
  const [waived, setWaived] = useState(savedFreight?.feeMode === 'waived')
  const [result, setResult] = useState<{ cep: string; address?: RouteAddress; attempt: number; estimate?: Estimate; error?: string }>()
  const [attempt, setAttempt] = useState(0)
  const preferences = useCustomerData<{ deliveryPricePerKm: string }>('/business/preferences')
  const [lookupPostal, setLookupPostal] = useState(false)
  const customerId = draft.client?.id
  const addresses = useCustomerData<CustomerAddress[]>(customerId ? customerPath(customerId) + '/addresses' : undefined)
  const cep = address.zip.trim().replace('-', '')

  const cepReady = /^[0-9]{8}$/.test(cep)
  const addressReady = cepReady
    && /^[A-Za-z]{2}$/.test(address.state.trim())
    && [address.street, address.number, address.district, address.city].every((value) => value.trim())
  const { street, number, city, state: stateCode } = address
  const routeAddress = useMemo(() => {
    if (!street.trim() || !number.trim() || !city.trim() || !/^[A-Za-z]{2}$/.test(stateCode.trim())) return undefined
    return { street: street.trim(), streetNumber: number.trim(), city: city.trim(), stateCode: stateCode.trim() }
  }, [street, number, city, stateCode])
  const currentResult = result?.cep === cep && result.address === routeAddress && result.attempt === attempt ? result : undefined
  const estimate = currentResult?.estimate
  const rateCents = estimate?.rateCents ?? (preferences.data ? Math.round(Number(preferences.data.deliveryPricePerKm) * 100) : undefined)
  const manual = override.trim().replace(',', '.')
  const invalidOverride = !waived && manual !== '' && !/^\d{1,10}(\.\d{1,2})?$/.test(manual)
  const totalCents = waived ? 0 : manual ? Math.round(Number(manual) * 100) : estimate?.totalCents
  const canContinue = addressReady && !invalidOverride && totalCents !== undefined

  useEffect(() => {
    if (!cepReady) return
    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(18_000)])
      estimateFreight(cep, routeAddress, signal)
        .then((estimate) => { if (!controller.signal.aborted) setResult({ cep, address: routeAddress, attempt, estimate }) })
        .catch((reason: unknown) => {
          if (controller.signal.aborted) return
          const error = signal.aborted || reason instanceof TypeError
            ? 'O serviço de rotas não respondeu.'
            : reason instanceof ApiError ? `Erro ${reason.status} ao consultar o frete. ${reason.message}`
            : reason instanceof Error ? reason.message : 'O serviço de rotas não respondeu.'
          setResult({ cep, address: routeAddress, attempt, error })
        })
    }, routeAddress ? 700 : 350)
    return () => { window.clearTimeout(timer); controller.abort() }
  }, [cep, cepReady, routeAddress, attempt])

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
  }

  function selectSaved(id: string) {
    setSavedId(id)
    setLookupPostal(false)
    const saved = addresses.data?.find((item) => item.id === id)
    setAddress(saved ? {
      zip: saved.postalCode ?? '', street: saved.street, number: saved.streetNumber ?? '',
      district: saved.district ?? '', city: saved.city ?? '', state: saved.stateCode ?? '',
      complement: saved.addressLine2 ?? '',
    } : emptyAddress)
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!canContinue || totalCents === undefined) return
    setDraft((current) => finalizeQuoteDraft({
      ...current,
      freight: {
        address,
        oneWayKm: estimate?.oneWayKm ?? 0,
        distanceKnown: !!estimate,
        roundTripKm: estimate?.roundTripKm,
        rateCents: rateCents ?? 0,
        totalCents,
        feeMode: waived ? 'waived' : manual ? 'manual' : 'automatic',
      },
    }))
    navigate('/quotes/details', { state })
  }

  const fields = [
    ['zip', 'CEP', 9], ['street', 'Rua', 160], ['district', 'Bairro', 100],
    ['city', 'Cidade', 100], ['state', 'Estado', 2], ['number', 'Número', 30], ['complement', 'Complemento', 120],
  ] as const

  return (
    <CatalogSubpage title="Endereço do pedido" back="/quotes/finalize" backState={state} className="quote-address">
      <form className="quote-address-form" onSubmit={submit}>
        <div className="quote-address-fields">
          {addresses.error && <CustomerFeedback {...addresses} />}
          {!!addresses.data?.length && (
            <label className="quote-address-field">Endereço salvo
              <select value={savedId} onChange={(event) => selectSaved(event.target.value)}>
                <option value="">Preencher manualmente</option>
                {addresses.data.map((item) => <option key={item.id} value={item.id}>{item.label || item.street}, {item.streetNumber}</option>)}
              </select>
            </label>
          )}
          {fields.map(([key, label, maxLength]) => (
            <label key={key} className="quote-address-field">{label}
              <input value={address[key] ?? ''} maxLength={maxLength} required={key !== 'complement'}
                inputMode={key === 'zip' ? 'numeric' : 'text'} pattern={key === 'zip' ? '[0-9]{5}-?[0-9]{3}' : undefined}
                onChange={(event) => update(key, event.target.value)} />
            </label>
          ))}
          <section className="quote-freight-card" aria-labelledby="quote-freight-heading">
            <h2 id="quote-freight-heading">Frete</h2>
            <dl aria-live="polite">
              <div><dt>Distância de ida</dt><dd>{estimate
                ? `${estimate.oneWayKm.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} km`
                : !cepReady ? 'Aguardando CEP' : currentResult ? 'Indisponível' : 'Calculando…'}</dd></div>
              {estimate && <div><dt>Ida e volta</dt><dd>{estimate.roundTripKm.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} km</dd></div>}
              <div><dt>Tarifa do perfil</dt><dd>{rateCents === undefined ? (preferences.loading ? 'Carregando…' : 'Indisponível') : `${currency.format(rateCents / 100)}/km`}</dd></div>
              <div><dt>Valor do frete</dt><dd>{waived ? 'Isento' : invalidOverride || totalCents === undefined ? 'A calcular' : currency.format(totalCents / 100)}</dd></div>
            </dl>
            {currentResult && !estimate && <p role="status">{currentResult.error} Você pode informar o valor do frete ou isentar o pedido. <button type="button" className="quote-freight-retry" onClick={() => setAttempt((value) => value + 1)}>Tentar novamente</button></p>}
            <label className="quote-address-field quote-freight-override">Alterar valor do frete (opcional)
              <input inputMode="decimal" placeholder="Ex.: 15,00" value={override} disabled={waived}
                aria-invalid={invalidOverride} onChange={(event) => setOverride(event.target.value)} />
            </label>
            {invalidOverride && <p role="alert">Informe um valor em reais com até duas casas decimais.</p>}
            <label className="quote-freight-waiver">
              <input type="checkbox" checked={waived} onChange={(event) => setWaived(event.target.checked)} />
              Isentar pedido da taxa de frete
            </label>
          </section>
        </div>
        <div className="quote-address-footer">
          <button className="catalog-primary" disabled={!canContinue}>Finalizar orçamento</button>
        </div>
      </form>
    </CatalogSubpage>
  )
}
