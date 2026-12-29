import { randomUUID } from 'node:crypto'

const origin = new URL(process.argv[2] ?? 'http://localhost:8080')
if (!['localhost', '127.0.0.1', '[::1]'].includes(origin.hostname)) {
  throw new Error('Use o endereço local da API ou do proxy do Ofício.')
}

const cookies = new Map()
let csrf
async function request(path, { method = 'GET', body, idempotent = false } = {}) {
  const headers = new Headers()
  if (cookies.size) headers.set('Cookie', [...cookies].map(([key, value]) => `${key}=${value}`).join('; '))
  if (method !== 'GET' && csrf) headers.set(csrf.headerName, csrf.token)
  if (idempotent) headers.set('Idempotency-Key', randomUUID())
  if (body !== undefined) headers.set('Content-Type', 'application/json')

  let response
  try {
    response = await fetch(new URL('/api/v1' + path, origin), {
      method, headers, body: body === undefined ? undefined : JSON.stringify(body),
      redirect: 'error', signal: AbortSignal.timeout(12_000),
    })
  } catch (cause) {
    throw new Error(`Falha ao acessar ${origin.origin} em ${method} ${path}. Confira se o Spring está rodando.`, { cause })
  }
  for (const cookie of response.headers.getSetCookie()) {
    const [pair] = cookie.split(';')
    const equals = pair.indexOf('=')
    const name = pair.slice(0, equals)
    const value = pair.slice(equals + 1)
    if (value) cookies.set(name, value)
    else cookies.delete(name)
  }
  const text = await response.text()
  let data
  try { data = text ? JSON.parse(text) : null } catch { data = null }
  if (!response.ok) throw new Error(`${method} ${path} retornou HTTP ${response.status}. ${data?.detail ?? data?.message ?? ''}`)
  return data
}

const create = (path, body, idempotent = false) => request(path, { method: 'POST', body, idempotent })
const change = (path, body) => request(path, { method: 'PATCH', body })
const batch = randomUUID().slice(0, 8)
const email = `demo-oficio-${batch}@example.test`
const password = `Oficio!${randomUUID()}`
const address = { postalCode: '18015000', street: 'Rua da Confeitaria', streetNumber: '120', district: 'Centro', city: 'Sorocaba', stateCode: 'SP', countryCode: 'BR' }
const businessDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
const date = new Date(`${businessDate}T12:00:00Z`)
const tomorrow = new Date(date.getTime() + 86_400_000).toISOString().slice(0, 10)

async function seed() {
  csrf = await request('/auth/csrf')
  if (!csrf?.token || !csrf?.headerName) throw new Error('O endereço não retornou um token da API do Ofício.')
  await create('/auth/register', {
    account: { fullName: 'Marina da Lavanda', email, password },
    business: { businessName: 'Ateliê Lavanda (Demonstração)', contactEmail: email, instagramHandle: 'atelielavanda_demo' },
    address,
    preferences: { defaultDepositPercent: '50.00', deliveryPricePerKm: '2.50', reminderDays: 0, timeZone: 'America/Sao_Paulo' },
  })
  console.log(`Conta de demonstração criada\nE-mail: ${email}\nSenha: ${password}`)
  csrf = await request('/auth/csrf')

  const cakes = await create('/catalog/categories', { name: 'Bolos' })
  const sweets = await create('/catalog/categories', { name: 'Doces e salgados' })
  const kilo = await create('/catalog/units', { name: 'Quilograma', abbreviation: 'kg', allowsFraction: true })
  const unit = await create('/catalog/units', { name: 'Unidade', abbreviation: 'un', allowsFraction: false })
  const hundred = await create('/catalog/units', { name: 'Cento', abbreviation: 'cento', allowsFraction: true })
  const cake = await create('/catalog/products', { name: 'Bolo de aniversário', description: 'Massa de baunilha com cobertura artesanal.', categoryId: cakes.id, unitId: kilo.id, unitPrice: '100.00', precision: 2 })
  const variant = await create(`/catalog/products/${cake.id}/variants`, { name: 'Chocolate', priceOverride: '120.00' })
  const addon = await create(`/catalog/products/${cake.id}/add-ons`, { name: 'Topo personalizado', unitId: unit.id, unitPrice: '20.00' })
  const brigadeiro = await create('/catalog/products', { name: 'Brigadeiros', unitId: hundred.id, categoryId: sweets.id, unitPrice: '85.00', precision: 2 })
  await create('/catalog/products', { name: 'Cupcake de baunilha', unitId: unit.id, categoryId: sweets.id, unitPrice: '8.00' })
  await create('/catalog/products', { name: 'Mini hambúrguer', unitId: unit.id, categoryId: sweets.id, unitPrice: '7.50', active: false })

  const customers = []
  for (const name of ['Camila Assis', 'Beatriz Rocha', 'Luana Torres', 'Helena Ribeiro', 'Julia Reis']) {
    customers.push(await create('/customers', { name }))
  }
  const [camila, beatriz, luana, helena, julia] = customers
  await change(`/customers/${julia.id}`, { active: false })
  await request(`/customers/${camila.id}/notes`, { method: 'PUT', body: { notes: 'Confirmar a entrega na portaria.' } })
  await create(`/customers/${camila.id}/addresses`, { ...address, streetNumber: '240', label: 'Casa', isDefault: true })
  console.log('Catálogo e clientes criados.')

  const estimate = await create('/delivery/estimates', { deliveryAddress: address, oneWayKmOverride: '4.00' })
  const quote = (customer, options = {}) => ({
    customerId: customer.id, items: [{ productId: cake.id, variantId: variant.id, quantity: '2.00', addOns: [{ addOnId: addon.id, quantity: '1' }] }],
    fulfillmentType: 'pickup', deliveryDate: tomorrow, deliveryTime: '18:00', preferredPaymentMethod: 'pix', ...options,
  })
  const publish = async input => {
    const preview = await create('/orders/preview', input)
    return create('/orders', { ...input, pricingToken: preview.pricingToken }, true)
  }
  const advance = (order, status) => change(`/orders/${order.id}/status`, { expectedStatus: order.status, status })
  const pay = (order, amount) => create(`/orders/${order.id}/payments`, { method: 'pix', amount, referenceNote: 'Pagamento de demonstração' }, true)
  await publish(quote(camila, { customerNotes: 'Orçamento enviado, aguardando retorno.' }))
  await advance(await publish(quote(beatriz)), 'awaiting_deposit')
  const scheduled = await advance(await publish(quote(camila, {
    fulfillmentType: 'delivery', deliveryDate: businessDate, deliveryTime: '23:30', deliveryAddress: address,
    deliveryDistanceOneWayKm: estimate.oneWayKm, deliveryFeeOverride: estimate.finalFee,
  })), 'awaiting_deposit')
  const partial = await pay(scheduled, '100.00')
  if (partial.status !== 'confirmed') throw new Error('A entrega de demonstração não entrou no estado confirmado.')

  const completed = await advance(await publish(quote(helena, { items: [{ productId: brigadeiro.id, quantity: '1' }] })), 'awaiting_deposit')
  await pay(completed, '85.00')
  let ready = await request(`/orders/${completed.id}`)
  for (const status of ['in_production', 'ready_for_delivery', 'completed']) ready = await advance(ready, status)
  await advance(await publish(quote(luana)), 'declined')
  const production = await advance(await publish(quote(luana, { fulfillmentType: 'delivery', deliveryAddress: address, deliveryFeeOverride: '12.00' })), 'awaiting_deposit')
  await pay(production, '135.00')
  await advance(await request(`/orders/${production.id}`), 'in_production')
  const draft = await create('/orders/drafts', { editor: {
    lines: [{ id: randomUUID(), product: { id: cake.id, name: cake.name, unit: 'Quilograma', cents: 10000, precision: 2, variants: [], addOns: [] }, quantity: 1, flavor: '', extras: [], description: 'Confirmar a decoração.' }],
    client: { id: beatriz.id, name: beatriz.name }, payment: 'Pix', delivery: 'Retirada', date: tomorrow, time: '17:00', notes: 'Rascunho de demonstração.',
  } }, true)
  const dashboard = await request(`/dashboard?date=${businessDate}`)
  const calendar = await request(`/calendar/events?from=${businessDate}&to=${tomorrow}`)
  const history = await request(`/customers/${camila.id}/orders`)
  if (!dashboard.deliveries.some(order => order.id === scheduled.id) || !calendar.some(event => event.orderId === production.id) || history.totalElements < 2) {
    throw new Error('A carga foi gravada, mas painel, agenda ou histórico não retornaram os registros esperados.')
  }
  console.log(`Carga verificada: 5 clientes, 4 produtos, 6 pedidos publicados e 1 rascunho (${draft.id}).`)
}

seed().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
