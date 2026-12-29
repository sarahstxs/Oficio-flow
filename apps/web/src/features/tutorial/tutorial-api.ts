import { practiceDate } from './tutorial-mode'
import type { CatalogProduct, CatalogUnit, Category } from '../catalog/catalog-api'
import type { CustomerSummary, OrderStatus } from '../clients/customer-api'
import type { ListedOrder, OrderDetails, OrderItem, PaymentMethod } from '../orders/orders-api'

export const tutorialWriteEvent = 'oficio:tutorial-write'

const business = { id: 'practice', businessName: 'Ateliê de prática' }
const address = { postalCode: '18015000', street: 'Rua XV de Novembro', streetNumber: '120', addressLine2: null, district: 'Centro', city: 'Sorocaba', stateCode: 'SP', countryCode: 'BR' }
const preferences = { defaultDepositPercent: '50.00', deliveryPricePerKm: '2.50', reminderDays: 1, timeZone: 'America/Sao_Paulo' }
const customers: CustomerSummary[] = []
const categories: Category[] = []
const units: CatalogUnit[] = []
const products: CatalogProduct[] = []
const payments: { id: string; amount: string; method: PaymentMethod; receivedAt: string; referenceNote: null }[] = []
let order: OrderDetails | undefined
let draft: { id: string; version: number; data: unknown } | undefined
let image: Blob | undefined

export function practicePaymentComplete() {
  return order?.paymentSummary.state === 'paid'
}

const today = practiceDate()

type QuoteInput = {
  customerId: string; fulfillmentType: 'delivery' | 'pickup'; deliveryDate: string; deliveryTime: string
  preferredPaymentMethod: PaymentMethod; deliveryFeeOverride?: string; deliveryAddress?: OrderDetails['deliveryAddress']
  customerNotes?: string; depositPercent?: string; totalAmountOverride?: string
  discount?: { kind: string; value: string }
  items: { productId: string; quantity: string; description?: string }[]
}
const page = <T,>(items: T[]) => ({ items, page: 0, size: 20, totalElements: items.length, totalPages: items.length ? 1 : 0 })
const money = (value: number) => value.toFixed(2)
const required = <T,>(value: T | undefined, label: string): T => {
  if (value === undefined) throw new Error(`${label} indisponível na prática.`)
  return value
}

function price(input: QuoteInput) {
  const items: OrderItem[] = input.items.map((line, index) => {
    const product = required(products.find(({ id }) => id === line.productId), 'Produto')
    return {
      id: String(index + 1), productId: product.id, name: product.name, variantName: null, variantId: null,
      unit: product.unit, unitPrice: product.unitPrice, quantity: line.quantity, description: line.description ?? null,
      lineSubtotal: money(Number(line.quantity) * Number(product.unitPrice)), addOns: [],
    }
  })
  const subtotal = items.reduce((sum, item) => sum + Number(item.lineSubtotal), 0)
  const percent = Number(input.depositPercent ?? 50)
  const freight = Number(input.deliveryFeeOverride ?? 0)
  const discountValue = Number(input.discount?.value ?? 0)
  const discount = Math.min(subtotal, input.discount?.kind === 'percentage' ? subtotal * discountValue / 100 : discountValue)
  const total = Number(input.totalAmountOverride ?? (subtotal - discount + freight))
  return {
    items, pricingToken: 'practice',
    totals: { subtotalAmount: money(subtotal), extrasAmount: '0.00', discountAmount: money(discount),
      deliveryFee: money(freight), totalAmount: money(total), depositPercent: money(percent), depositAmount: money(total * percent / 100) },
  }
}

function publish(input: QuoteInput) {
  const { items, totals } = price(input)
  const customer = required(customers.find(({ id }) => id === input.customerId), 'Cliente')
  order = {
    id: '1', orderNumber: '#0001', customer, status: 'awaiting_response',
    paymentSummary: { depositAmount: totals.depositAmount, receivedAmount: '0.00', pendingAmount: totals.totalAmount, state: 'awaiting', hasFirstPayment: false },
    fulfillmentType: input.fulfillmentType, deliveryDate: input.deliveryDate, deliveryTime: input.deliveryTime,
    itemCount: items.length, totalAmount: totals.totalAmount, createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    items, totals, deliveryAddress: input.deliveryAddress ?? address,
    preferredPaymentMethod: input.preferredPaymentMethod, customerNotes: input.customerNotes ?? null,
  }
  customer.orderCount = 1
  draft = undefined
  return order
}

function receive(input: { amount: string; method: PaymentMethod }) {
  const current = required(order, 'Pedido')
  const amount = Number(input.amount)
  const pending = Number(current.paymentSummary.pendingAmount)
  if (!Number.isFinite(amount) || amount <= 0 || amount > pending) throw new Error('Informe um valor positivo até o saldo do pedido.')
  const payment = { id: String(payments.length + 1), amount: money(amount), method: input.method, receivedAt: new Date().toISOString(), referenceNote: null }
  payments.push(payment)
  const remaining = money(pending - amount)
  current.paymentSummary = {
    ...current.paymentSummary, hasFirstPayment: true, state: Number(remaining) === 0 ? 'paid' : 'partial',
    pendingAmount: remaining, receivedAmount: money(Number(current.paymentSummary.receivedAmount) + amount),
  }
  if (current.status === 'awaiting_deposit') current.status = 'confirmed'
  return { payment, paymentSummary: current.paymentSummary, status: current.status }
}

function responseData(path: string, method: string, body: unknown, url: URL): unknown {
  const id = path.split('/').at(-1)
  if (path === '/auth/csrf') return { headerName: 'X-XSRF-TOKEN', token: 'practice' }
  if (path === '/me') return { user: { id: 'practice', fullName: 'Confeiteira', email: 'pratica@example.com' }, business, role: 'owner' }
    if (path === '/me/stats') return {
      quotesCreated: order ? 1 : 0,
      confirmedOrders: order && ['confirmed', 'in_production', 'ready_for_delivery', 'completed'].includes(order.status) ? 1 : 0,
    }
  if (path === '/me/push') return { publicKey: null }
  if (path === '/business') return business
  if (path === '/business/address') return address
  if (path === '/business/preferences') return preferences
  if (path.startsWith('/postal-codes/')) return { ...address, state: address.stateCode, postalCode: id }
  if (path === '/delivery/estimates') return { oneWayKm: '4.00', roundTripKm: '8.00', pricePerKm: '2.50', finalFee: '20.00' }
  if (path === '/customers') {
    if (method === 'GET') return page(customers)
    const customer = { ...body as Pick<CustomerSummary, 'name' | 'phone' | 'email'>, id: '1', active: true, orderCount: 0 }
    customers.push(customer)
    return customer
  }
  if (path === '/customers/1/addresses') return []
  if (path === '/catalog/categories') {
    if (method === 'GET') return page(categories)
    const category = { ...body as Pick<Category, 'name'>, id: '1', active: true }
    categories.push(category)
    return category
  }
  if (path === '/catalog/units') {
    if (method === 'GET') return page(units)
    const unit = { ...body as Omit<CatalogUnit, 'active' | 'id'>, id: '1', active: true }
    units.push(unit)
    return unit
  }
  if (path === '/catalog/products') {
    if (method === 'GET') return page(products)
    const input = body as Pick<CatalogProduct, 'name' | 'categoryId' | 'unitPrice' | 'description'> & { unitId: string }
    const unit = required(units.find((entry) => entry.id === input.unitId), 'Unidade')
    if (!Number.isFinite(Number(input.unitPrice)) || Number(input.unitPrice) <= 0) throw new Error('Informe um preço maior que zero.')
    const product = { ...input, id: '1', active: true, unit, precision: unit.allowsFraction ? 2 : 0, maximumQuantity: null, variants: [], addOns: [] }
    products.push(product)
    return product
  }
  if (path.startsWith('/catalog/products/')) return required(products.find((entry) => entry.id === id), 'Produto')
  if (path === '/orders/preview') return price(body as QuoteInput)
  if (path === '/orders/drafts' && method === 'POST') return draft = { id: '1', version: 1, data: body }
  if (path === '/orders/1/draft') {
    if (method === 'PUT') return draft = { id: '1', version: (draft?.version ?? 0) + 1, data: body }
    return required(draft, 'Rascunho')
  }
  if (path === '/orders/1/publish' || path === '/orders' && method === 'POST') return publish(body as QuoteInput)
  if (path === '/orders') return page<ListedOrder>(order ? [order] : draft ? [{
    id: draft.id, orderNumber: '#0001', customer: null, itemCount: 0, status: 'draft', totalAmount: '0.00',
    fulfillmentType: 'delivery', deliveryDate: null, deliveryTime: null, createdAt: new Date().toISOString(),
    paymentSummary: { depositAmount: '0.00', receivedAmount: '0.00', pendingAmount: '0.00', state: 'awaiting', hasFirstPayment: false },
  }] : [])
  if (path === '/orders/1') return required(order, 'Pedido')
  if (path === '/orders/1/status') {
    const current = required(order, 'Pedido')
    current.status = (body as { status: OrderStatus }).status
    return current
  }
  if (path === '/orders/1/payments') return method === 'POST' ? receive(body as Parameters<typeof receive>[0]) : { payments, paymentSummary: order?.paymentSummary }
  if (path === '/orders/1/quote-images' && body instanceof FormData) {
    image = body.get('file') as Blob
    return { version: 1 }
  }
  if (path === '/orders/1/quote-images/latest') return { version: 1, downloadUrl: URL.createObjectURL(required(image, 'Imagem')) }
  if (path === '/orders/1/items') return order?.items ?? []
  if (path.startsWith('/orders/1/items/')) return required(order?.items.find((entry) => entry.id === id), 'Item')
  const scheduled = order && ['confirmed', 'in_production', 'ready_for_delivery'].includes(order.status) ? order : undefined
  if (path === '/dashboard') {
    const date = url.searchParams.get('date') ?? today
    return { date, deliveries: scheduled?.deliveryDate === date ? [scheduled] : [], totalToday: scheduled?.deliveryDate === date ? 1 : 0 }
  }
  if (path === '/calendar/events') return scheduled ? [{
    orderId: scheduled.id, orderNumber: scheduled.orderNumber, customerId: scheduled.customer.id,
    customerName: scheduled.customer.name, date: scheduled.deliveryDate, time: scheduled.deliveryTime,
    fulfillmentType: scheduled.fulfillmentType, status: scheduled.status,
  }] : []
  throw new Error('Esta ação não está disponível durante a prática.')
}

export function tutorialResponse(rawPath: string, init: RequestInit) {
  const url = new URL(rawPath, window.location.origin)
  const path = url.pathname.replace(/^\/api\/v1/, '')
  const method = init.method ?? 'GET'
  try {
    const body = typeof init.body === 'string' ? JSON.parse(init.body) as unknown : init.body
    const data = responseData(path, method, body, url)
    if (method !== 'GET') {
      window.dispatchEvent(new CustomEvent(tutorialWriteEvent, { detail: { path, method, data } }))
    }
    return Response.json(data ?? null)
  } catch (error) {
    return Response.json({ detail: error instanceof Error ? error.message : 'Não foi possível concluir a prática.' }, { status: 400 })
  }
}
