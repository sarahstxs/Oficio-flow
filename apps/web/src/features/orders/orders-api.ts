import { oficioFetch } from '../tutorial/tutorial-mode'
import { invalidateAfterWrite } from '../data/query-cache'
import { ApiError, authRequest, reportSessionExpired } from '../auth/auth-api'
import type { CustomerOrder, OrderStatus } from '../clients/customer-api'
import type { QuoteDraft, QuoteLine } from '../quotes/quote-draft'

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
  updatedAt: string
  deliveryAddress: Address | null
  preferredPaymentMethod: PaymentMethod | null
  customerNotes: string | null
  items: {
    id: string
    productId: string | null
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
export type OrderItem = OrderDetails['items'][number]

export function canChangeOrderItems(status: OrderStatus) {
  return ['awaiting_response', 'awaiting_deposit', 'confirmed', 'in_production', 'ready_for_delivery'].includes(status)
}

export type ListedOrder = Omit<CustomerOrder, 'customer'> & { customer: CustomerOrder['customer'] | null }
export type SavedDraft = { id: string; version: number; data: { editor?: QuoteDraft } }
type Page<T> = { items: T[]; totalPages: number }
type Payment = { id: string; amount: string; method: PaymentMethod; receivedAt: string; referenceNote: string | null }
type QuoteImage = { id: string; version: number; downloadUrl: string; generatedAt: string }
type Payments = { payments: Payment[]; paymentSummary: CustomerOrder['paymentSummary'] }
type Receipt = { payment: Payment; paymentSummary: CustomerOrder['paymentSummary']; status: OrderStatus }

export class PricingChanged extends Error {
  constructor(public readonly preview: QuotePreview) {
    super('Os preços mudaram. Confira os valores atualizados antes de salvar.')
  }
}

async function idempotentPost<T>(path: string, key: string, input: unknown): Promise<T> {
  const csrf = await authRequest<{ headerName: string; token: string }>('/auth/csrf')
  const response = await oficioFetch('/api/v1' + path, {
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
    reportSessionExpired(path, response.status)
    if (body?.code === 'QUOTE_PRICE_CHANGED' && body.preview) throw new PricingChanged(body.preview)
    throw new ApiError(response.status, body?.detail ?? 'Não foi possível concluir a solicitação.')
  }
  invalidateAfterWrite(path)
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
    discount: draft.discountKind && draft.discountValue
      ? { kind: draft.discountKind, value: draft.discountValue.replace(',', '.') } : undefined,
    depositPercent: draft.depositPercent?.replace(',', '.') || undefined,
    totalAmountOverride: draft.totalAmountOverride?.replace(',', '.') || undefined,
    quoteValidUntil: draft.quoteValidUntil || undefined,
    items: draft.lines.map((line) => ({
      productId: line.product.manualUnitId ? undefined : line.product.id,
      name: line.product.manualUnitId ? line.product.name : undefined,
      unitId: line.product.manualUnitId,
      unitPrice: line.product.manualUnitId ? (line.product.cents / 100).toFixed(2) : undefined,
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
    deliveryDistanceRoundTripKm: freight?.distanceKnown === false ? undefined : freight?.roundTripKm?.toFixed(3),
    deliveryFeeOverride: freight ? (freight.totalCents / 100).toFixed(2) : undefined,
  }
}

export const ordersApi = {
  list: (query: URLSearchParams, signal?: AbortSignal) => authRequest<Page<ListedOrder>>('/orders?' + query, 'GET', undefined, signal),
  detail: (id: string, signal?: AbortSignal) => authRequest<OrderDetails>(`/orders/${id}`, 'GET', undefined, signal),
  status: (id: string, status: OrderStatus, expectedStatus: OrderStatus) =>
    authRequest<OrderDetails>(`/orders/${id}/status`, 'PATCH', { status, expectedStatus }),
  changeItem: (order: OrderDetails, line: QuoteLine, item?: OrderItem) =>
    authRequest<{ order: OrderDetails; version: number }>(
      `/orders/${encodeURIComponent(order.id)}/items${item ? '/' + encodeURIComponent(item.id) : ''}`, item ? 'PUT' : 'POST', {
        expectedUpdatedAt: order.updatedAt,
        line: {
          productId: line.product.id,
          variantId: line.variantId,
          quantity: line.quantity.toFixed(3),
          description: line.description || null,
          addOns: line.extras.map((addOnId) => ({
            addOnId,
            quantity: item?.addOns.find((extra) => extra.addOnId === addOnId)?.quantity ?? '1.000',
          })),
        },
      }),
  image: (id: string, version?: number) =>
    authRequest<QuoteImage>(`/orders/${encodeURIComponent(id)}/quote-images/latest${version === undefined ? '' : `?version=${version}`}`),
  uploadImage: (id: string, image: Blob) => {
    const form = new FormData()
    form.set('file', image, 'orcamento-oficio.png')
    return authRequest<QuoteImage>(`/orders/${id}/quote-images`, 'POST', form)
  },
  payments: (id: string, signal?: AbortSignal) => authRequest<Payments>(`/orders/${id}/payments`, 'GET', undefined, signal),
  receive: (id: string, key: string, input: { amount: string; method: PaymentMethod; referenceNote?: string }) =>
    idempotentPost<Receipt>(`/orders/${id}/payments`, key, input),
  preview: (draft: QuoteDraft, signal?: AbortSignal) =>
    authRequest<QuotePreview>('/orders/preview', 'POST', quoteInput(draft), signal),
  draft: (id: string, signal?: AbortSignal) => authRequest<SavedDraft>(`/orders/${id}/draft`, 'GET', undefined, signal),
  saveDraft: (draft: QuoteDraft, key: string) => draft.draftId
    ? authRequest<SavedDraft>(`/orders/${draft.draftId}/draft`, 'PUT', { editor: draft, version: draft.draftVersion })
    : idempotentPost<SavedDraft>('/orders/drafts', key, { editor: { ...draft, draftKey: undefined } }),
  publish: (draft: QuoteDraft, key: string, pricingToken: string) => draft.draftId
    ? idempotentPost<OrderDetails>(`/orders/${draft.draftId}/publish`, key, {
      ...quoteInput(draft), version: draft.draftVersion, pricingToken,
    })
    : idempotentPost<OrderDetails>('/orders', key, { ...quoteInput(draft), pricingToken }),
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
