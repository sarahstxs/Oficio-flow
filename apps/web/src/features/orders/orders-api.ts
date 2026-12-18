import { ApiError, authRequest } from '../auth/auth-api'
import type { CustomerOrder, OrderStatus } from '../clients/customer-api'
import type { QuoteDraft } from '../quotes/quote-draft'

export type PaymentMethod = 'pix' | 'cash' | 'bank_transfer' | 'debit_card' | 'credit_card' | 'other'
export const paymentLabels: Record<PaymentMethod, string> = {
  pix: 'Pix', cash: 'Dinheiro', bank_transfer: 'Transferência',
  debit_card: 'Cartão de débito', credit_card: 'Cartão de crédito', other: 'Outro',
}

type Totals = {
  subtotalAmount: string
  extrasAmount: string
  discountAmount: string
  deliveryFee: string
  totalAmount: string
  depositPercent: string
  depositAmount: string
}
export type QuotePreview = { items: OrderDetails["items"]; totals: Totals; pricingToken: string }
type Address = {
  street: string | null
  streetNumber: string | null
  addressLine2: string | null
  district: string | null
  city: string | null
  stateCode: string | null
  postalCode: string | null
}
export type OrderDetails = CustomerOrder & {
  totals: Totals
  deliveryAddress: Address | null
  preferredPaymentMethod: PaymentMethod | null
  customerNotes: string | null
  items: {
    id: string
    name: string
    variantName: string | null
    unit: { name: string; abbreviation: string }
    unitPrice: string
    variantId: string | null
    quantity: string
    lineSubtotal: string
    description: string | null
    addOns: { id: string; addOnId: string; name: string; quantity: string; unitPrice: string; lineSubtotal: string }[]
  }[]
}
type Page<T> = { items: T[]; totalPages: number }
type Payment = { id: string; amount: string; method: PaymentMethod; receivedAt: string; referenceNote: string | null }
type Payments = { payments: Payment[]; paymentSummary: CustomerOrder['paymentSummary'] }
type Receipt = { payment: Payment; paymentSummary: CustomerOrder['paymentSummary']; status: OrderStatus }

export class PricingChanged extends Error {
  constructor(public readonly preview: QuotePreview) {
    super('Os preços mudaram. Confira os valores atualizados antes de salvar.')
  }
}

async function idempotentPost<T>(path: string, key: string, input: unknown): Promise<T> {
  const csrf = await authRequest<{ headerName: string; token: string }>('/auth/csrf')
  const response = await fetch('/api/v1' + path, {
    method: 'POST',
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      'Idempotency-Key': key,
      [csrf.headerName]: csrf.token,
    },
    body: JSON.stringify(input),
  })
  const body = await response.json().catch(() => null)
  if (!response.ok) {
    if (body?.code === 'QUOTE_PRICE_CHANGED' && body.preview) throw new PricingChanged(body.preview)
    throw new ApiError(response.status, body?.detail ?? 'Não foi possível concluir a solicitação.')
  }
  return body as T
}

function quoteInput(draft: QuoteDraft) {
  const freight = draft.delivery === 'Entrega' ? draft.freight : undefined
  const address = freight?.address
  const method = (Object.entries(paymentLabels) as [PaymentMethod, string][]).find(([, label]) => label === draft.payment)
  return {
    customerId: draft.client?.id,
    fulfillmentType: draft.delivery === 'Entrega' ? 'delivery' : 'pickup',
    deliveryDate: draft.date,
    deliveryTime: draft.time,
    preferredPaymentMethod: method?.[0],
    customerNotes: draft.notes || null,
    items: draft.lines.map((line) => ({
      productId: line.product.id,
      variantId: line.variantId,
      quantity: line.quantity.toFixed(3),
      description: line.description || null,
      addOns: line.extras.map((addOnId) => ({ addOnId, quantity: '1.000' })),
    })),
    deliveryAddress: address ? {
      street: address.street,
      streetNumber: address.number,
      addressLine2: address.complement,
      district: address.district,
      city: address.city,
      stateCode: address.state,
      postalCode: address.zip,
    } : undefined,
    deliveryDistanceOneWayKm: freight?.distanceKnown === false ? undefined : freight?.oneWayKm.toFixed(3),
    deliveryPricePerKmOverride: freight ? (freight.rateCents / 100).toFixed(2) : undefined,
    deliveryFeeOverride: freight ? (freight.totalCents / 100).toFixed(2) : undefined,
  }
}

export const ordersApi = {
  list: (query: URLSearchParams, signal?: AbortSignal) => authRequest<Page<CustomerOrder>>('/orders?' + query, 'GET', undefined, signal),
  detail: (id: string, signal?: AbortSignal) => authRequest<OrderDetails>(`/orders/${id}`, 'GET', undefined, signal),
  status: (id: string, status: OrderStatus, expectedStatus: OrderStatus) =>
    authRequest<OrderDetails>(`/orders/${id}/status`, 'PATCH', { status, expectedStatus }),
  payments: (id: string, signal?: AbortSignal) => authRequest<Payments>(`/orders/${id}/payments`, 'GET', undefined, signal),
  receive: (id: string, key: string, input: { amount: string; method: PaymentMethod; referenceNote?: string }) =>
    idempotentPost<Receipt>(`/orders/${id}/payments`, key, input),
  preview: (draft: QuoteDraft, signal?: AbortSignal) =>
    authRequest<QuotePreview>('/orders/preview', 'POST', quoteInput(draft), signal),
  publish: (draft: QuoteDraft, key: string, pricingToken: string) =>
    idempotentPost<OrderDetails>('/orders', key, { ...quoteInput(draft), pricingToken }),
}

export function quoteWithPreview(draft: QuoteDraft, preview: QuotePreview): QuoteDraft {
  return {
    ...draft,
    lines: draft.lines.map((line, index) => {
      const priced = preview.items[index]
      if (!priced) return line
      const cents = Math.round(Number(priced.unitPrice) * 100)
      return {
        ...line,
        flavor: priced.variantName ?? '',
        product: {
          ...line.product,
          name: priced.name,
          cents,
          variants: priced.variantId ? [{ id: priced.variantId, label: priced.variantName ?? '', cents }] : [],
          addOns: priced.addOns.map((extra) => ({
            id: extra.addOnId, label: extra.name, cents: Math.round(Number(extra.lineSubtotal) * 100),
          })),
        },
      }
    }),
  }
}
