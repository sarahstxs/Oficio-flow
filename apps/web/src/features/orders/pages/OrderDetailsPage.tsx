import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useLocation, useParams, useSearchParams } from 'react-router'
import { authError } from '../../auth/auth-api'
import { orderStatuses, type OrderStatus } from '../../clients/customer-api'
import { ordersApi, paymentLabels, type OrderDetails, type PaymentMethod } from '../orders-api'
import { OrderPageLayout } from './OrderPageLayout'
import { currency } from './order-demo'
import './order-details-page.css'

const transitions: Partial<Record<OrderStatus, { status: OrderStatus; label: string }[]>> = {
  awaiting_response: [{ status: 'awaiting_deposit', label: 'Aceitar orçamento' }, { status: 'declined', label: 'Registrar recusa' }],
  awaiting_deposit: [{ status: 'cancelled', label: 'Cancelar pedido' }],
  confirmed: [{ status: 'in_production', label: 'Iniciar produção' }, { status: 'cancelled', label: 'Cancelar pedido' }],
  in_production: [{ status: 'ready_for_delivery', label: 'Marcar como pronto' }, { status: 'cancelled', label: 'Cancelar pedido' }],
  ready_for_delivery: [{ status: 'completed', label: 'Concluir pedido' }, { status: 'cancelled', label: 'Cancelar pedido' }],
}
const payableStatuses: OrderStatus[] = ['awaiting_deposit', 'confirmed', 'in_production', 'ready_for_delivery', 'completed']

export default function OrderDetailsPage() {
  const { orderId } = useParams()
  const { state } = useLocation()
  const [search] = useSearchParams()
  const customerId = search.get('customerId')
  const source = state?.back
  const back = source === '/dashboard' || source === '/calendar' ? source :
    customerId ? `/clients/${encodeURIComponent(customerId)}/orders` : '/orders'
  return (
    <OrderPageLayout title="Detalhes do pedido" back={back}>
      {orderId && <OrderDetailsContent id={orderId} key={orderId} />}
    </OrderPageLayout>
  )
}

function OrderDetailsContent({ id }: { id: string }) {
  const [order, setOrder] = useState<OrderDetails>()
  const [payments, setPayments] = useState<Awaited<ReturnType<typeof ordersApi.payments>>['payments']>([])
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const attempt = useRef<{ body: string; key: string }>(null)

  useEffect(() => {
    const request = new AbortController()
    Promise.all([ordersApi.detail(id, request.signal), ordersApi.payments(id, request.signal)])
      .then(([next, receipts]) => { setOrder(next); setPayments(receipts.payments) })
      .catch((reason) => { if (!request.signal.aborted) setNotice(authError(reason)) })
    return () => request.abort()
  }, [id])

  async function changeStatus(status: OrderStatus) {
    if (!order || busy) return
    setBusy(true)
    setNotice('')
    try {
      setOrder(await ordersApi.status(id, status, order.status))
    } catch (reason) {
      setNotice(authError(reason))
    } finally {
      setBusy(false)
    }
  }

  async function recordPayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!order || busy) return
    const form = event.currentTarget
    const data = new FormData(form)
    const input = {
      amount: String(data.get('amount')).trim().replace(',', '.'),
      method: String(data.get('method')) as PaymentMethod,
      referenceNote: String(data.get('referenceNote')).trim() || undefined,
    }
    const body = JSON.stringify(input)
    const key = attempt.current?.body === body ? attempt.current.key : crypto.randomUUID()
    attempt.current = { body, key }
    setBusy(true)
    setNotice('')
    try {
      const receipt = await ordersApi.receive(id, key, input)
      setOrder({ ...order, status: receipt.status, paymentSummary: receipt.paymentSummary })
      setPayments((current) => current.some((payment) => payment.id === receipt.payment.id) ? current : [...current, receipt.payment])
      setNotice('Recebimento registrado.')
      attempt.current = null
      form.reset()
    } catch (reason) {
      setNotice(authError(reason))
    } finally {
      setBusy(false)
    }
  }

  async function downloadImage() {
    setBusy(true)
    setNotice('')
    try {
      const image = await ordersApi.image(id)
      window.location.assign(image.downloadUrl)
    } catch (reason) {
      setNotice(authError(reason))
    } finally {
      setBusy(false)
    }
  }

  if (!order) return <p className="order-empty" role={notice ? 'alert' : 'status'}>{notice || 'Carregando pedido…'}</p>
  const { deliveryAddress, paymentSummary } = order
  const address = deliveryAddress ? [deliveryAddress.street, deliveryAddress.streetNumber, deliveryAddress.addressLine2,
    deliveryAddress.district, deliveryAddress.city, deliveryAddress.stateCode, deliveryAddress.postalCode].filter(Boolean).join(', ') : ''
  const fields = [
    ['Modalidade', order.fulfillmentType === 'delivery' ? 'Entrega' : 'Retirada'],
    ['Endereço', address || 'Não informado'],
    ['Subtotal', currency.format(Number(order.totals.subtotalAmount))],
    ['Adicionais', currency.format(Number(order.totals.extrasAmount))],
    ['Desconto', currency.format(Number(order.totals.discountAmount))],
    ['Frete', currency.format(Number(order.totals.deliveryFee))],
    ['Entrada combinada', currency.format(Number(paymentSummary.depositAmount))],
    ['Recebido', currency.format(Number(paymentSummary.receivedAmount))],
    ['Saldo', currency.format(Number(paymentSummary.pendingAmount))],
    ['Total', currency.format(Number(order.totalAmount))],
  ]
  const actions = transitions[order.status] ?? []
  const canReceive = payableStatuses.includes(order.status) && Number(paymentSummary.pendingAmount) > 0

  return (
    <>
      <div className="order-details-heading">
        <h2>{order.customer.name}</h2>
        <p>{orderStatuses[order.status]}</p>
        {order.deliveryDate && <strong>{order.deliveryDate.split('-').reverse().join('/')} {order.deliveryTime}</strong>}
      </div>
      <section className="order-info-card">
        <dl className="order-info-lines order-info-lines--values">
          {fields.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
        {order.customerNotes && <p>{order.customerNotes}</p>}
        <button type="button" className="order-action" disabled={busy} onClick={() => void downloadImage()}>Baixar PNG</button>
      </section>
      {!!order.items.length && (
        <section className="order-info-card">
          <h2>Itens</h2>
          <Link className="order-link" to={`/orders/${encodeURIComponent(id)}/items`}>Ver todos os itens</Link>
          <dl className="order-info-lines order-info-lines--values">
            {order.items.map((item) => (
              <div key={item.id}>
                <dt>{item.name}{item.variantName && ` · ${item.variantName}`}{item.description && <p>{item.description}</p>}
                  {item.addOns.map((extra) => <p key={extra.id}>{Number(extra.quantity)} × {extra.name}</p>)}
                </dt>
                <dd>{Number(item.quantity)} {item.unit.abbreviation} · {currency.format(Number(item.lineSubtotal))}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      {(canReceive || !!payments.length) && (
        <section className="order-info-card">
          <h2>Recebimentos</h2>
          <dl className="order-info-lines order-info-lines--values">
            {payments.map((payment) => <div key={payment.id}><dt>{paymentLabels[payment.method]}</dt><dd>{currency.format(Number(payment.amount))}</dd></div>)}
          </dl>
          {canReceive && (
            <form className="order-payment-form" onSubmit={(event) => void recordPayment(event)}>
              <label>Valor<input name="amount" inputMode="decimal" required /></label>
              <label>Forma de pagamento<select name="method" defaultValue={order.preferredPaymentMethod ?? 'pix'}>
                {Object.entries(paymentLabels).map(([method, label]) => <option key={method} value={method}>{label}</option>)}
              </select></label>
              <label>Referência<input name="referenceNote" maxLength={160} /></label>
              <button className="order-action" disabled={busy}>Registrar recebimento</button>
            </form>
          )}
        </section>
      )}
      {!!actions.length && (
        <div className="order-actions order-details-actions">
          {actions.map(({ status, label }) =>
            <button key={status} className="order-action" type="button" disabled={busy} onClick={() => void changeStatus(status)}>{label}</button>)}
        </div>
      )}
      {notice && <p className="order-empty" role="status">{notice}</p>}
    </>
  )
}
