import { formatOrderTitle } from '../order-title'
import { useRef, useState, type FormEvent } from 'react'
import { Link, useLocation, useParams, useSearchParams } from 'react-router'
import { authError } from '../../auth/auth-api'
import { readQuery, setQueryData } from '../../data/query-cache'
import { useCachedQuery } from '../../data/use-cached-query'
import { orderStatuses, type OrderStatus } from '../../clients/customer-api'
import { OrderItemEditor } from '../components/OrderItemEditor'
import { canChangeOrderItems, ordersApi, paymentLabels, type OrderDetails, type PaymentMethod } from '../orders-api'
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
  const orderPath = `/orders/${encodeURIComponent(id)}`
  const paymentsPath = orderPath + '/payments'
  const orderQuery = useCachedQuery<OrderDetails>(orderPath)
  const paymentsQuery = useCachedQuery<Awaited<ReturnType<typeof ordersApi.payments>>>(paymentsPath)
  const order = orderQuery.data
  const payments = paymentsQuery.data?.payments ?? []
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const attempt = useRef<{ body: string; key: string }>(null)

  async function changeStatus(status: OrderStatus) {
    if (!order || busy) return
    setBusy(true)
    setNotice('')
    try {
      setQueryData(orderPath, await ordersApi.status(id, status, order.status))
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
      const latest = readQuery(orderPath).data as OrderDetails | undefined
      if (latest) setQueryData(orderPath, { ...latest, status: receipt.status, paymentSummary: receipt.paymentSummary })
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
    ['Subtotal', currency.format(Number(order.totals.subtotalAmount))],
    ['Adicionais', currency.format(Number(order.totals.extrasAmount))],
    ['Desconto', currency.format(Number(order.totals.discountAmount))],
    ['Frete', currency.format(Number(order.totals.deliveryFee))],
  ]
  const paymentFields = [
    ['Entrada combinada', currency.format(Number(paymentSummary.depositAmount))],
    ['Recebido', currency.format(Number(paymentSummary.receivedAmount))],
    ['Saldo a receber', currency.format(Number(paymentSummary.pendingAmount))],
  ]
  const actions = transitions[order.status] ?? []
  const canReceive = payableStatuses.includes(order.status) && Number(paymentSummary.pendingAmount) > 0

  return (
    <div className="order-detail-stack">
      <div className="order-detail-overview">
        <div>
          <h2>{formatOrderTitle(order.customer?.name, order.orderNumber)}</h2>
        </div>
        <span className="order-detail-status">{orderStatuses[order.status]}</span>
      </div>
      <section className="order-info-card order-detail-section">
        <h2>Entrega ou retirada</h2>
        <dl className="order-detail-logistics">
          <div><dt>Modalidade</dt><dd>{order.fulfillmentType === 'delivery' ? 'Entrega' : order.fulfillmentType === 'pickup' ? 'Retirada' : 'Não informada'}</dd></div>
          <div><dt>Agendamento</dt><dd>{order.deliveryDate
            ? [order.deliveryDate.split('-').reverse().join('/'), order.deliveryTime?.slice(0, 5)].filter(Boolean).join(' às ')
            : 'A definir'}</dd></div>
          {order.fulfillmentType === 'delivery' && <div className="order-detail-address"><dt>Endereço</dt><dd>{address || 'Não informado'}</dd></div>}
          {order.customerNotes && <div className="order-detail-address"><dt>Observações</dt><dd>{order.customerNotes}</dd></div>}
        </dl>
      </section>
      <section className="order-info-card order-detail-section">
        <div className="order-detail-section-header">
          <h2>Resumo financeiro</h2>
          <button type="button" className="oficio-secondary-action oficio-secondary-action--compact" disabled={busy} onClick={() => void downloadImage()}>Baixar PNG</button>
        </div>
        <dl className="order-info-lines order-detail-values">
          {fields.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
          <div className="order-detail-total"><dt>Total do pedido</dt><dd>{currency.format(Number(order.totalAmount))}</dd></div>
        </dl>
        <dl className="order-info-lines order-detail-values order-detail-payment-summary">
          {paymentFields.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
      </section>
      {!!order.items.length && (
        <section className="order-info-card order-detail-section">
          <div className="order-detail-section-header">
            <h2>Itens</h2>
            <Link className="order-link" to={`/orders/${encodeURIComponent(id)}/items`}>Ver todos os itens</Link>
          </div>
          <dl className="order-info-lines order-detail-values order-detail-items">
            {order.items.map((item) => (
              <div key={item.id}>
                <dt>{item.name}{item.variantName && ` · ${item.variantName}`}{item.description && <p>{item.description}</p>}
                  {item.addOns.map((extra) => <p key={extra.id}>{Number(extra.quantity)} × {extra.name}</p>)}
                </dt>
                <dd>{Number(item.quantity)} {item.unit.abbreviation} · {currency.format(Number(item.lineSubtotal))}</dd>
              </div>
            ))}
          </dl>
          {canChangeOrderItems(order.status) && <OrderItemEditor order={order} />}
        </section>
      )}
      {!order.items.length && canChangeOrderItems(order.status) && <OrderItemEditor order={order} />}
      {paymentsQuery.loading && <p className="order-empty" role="status">Carregando recebimentos.</p>}
      {paymentsQuery.error && <p className="order-empty" role="alert">
        {paymentsQuery.error} <button className="oficio-secondary-action oficio-secondary-action--compact" type="button" onClick={paymentsQuery.reload}>Tentar novamente</button>
      </p>}
      {(canReceive || !!payments.length) && (
        <section className="order-info-card order-detail-section">
          <h2>Recebimentos</h2>
          {payments.length > 0 && (
            <dl className="order-info-lines order-detail-values order-detail-items">
              {payments.map((payment) => <div key={payment.id}><dt>{paymentLabels[payment.method]}</dt><dd>{currency.format(Number(payment.amount))}</dd></div>)}
            </dl>
          )}
          {!payments.length && !paymentsQuery.loading && !paymentsQuery.error && <p className="order-detail-number">Nenhum recebimento registrado.</p>}
          {canReceive && (
            <form className="order-payment-form" onSubmit={(event) => void recordPayment(event)}>
              <label>Valor (R$)<input name="amount" inputMode="decimal" required /></label>
              <label>Forma de pagamento<select name="method" defaultValue={order.preferredPaymentMethod ?? 'pix'}>
                {Object.entries(paymentLabels).map(([method, label]) => <option key={method} value={method}>{label}</option>)}
              </select></label>
              <label>Referência (opcional)<input name="referenceNote" maxLength={160} /></label>
              <button className="order-action" disabled={busy}>Registrar recebimento</button>
            </form>
          )}
        </section>
      )}
      {!!actions.length && (
        <div className="order-actions order-details-actions">
          {actions.map(({ status, label }) =>
            <button key={status} className={status === 'cancelled' || status === 'declined' ? 'order-action order-detail-danger' : 'order-action'} type="button" disabled={busy} onClick={() => void changeStatus(status)}>{label}</button>)}
        </div>
      )}
      {notice && <p className="order-empty" role="status">{notice}</p>}
    </div>
  )
}
