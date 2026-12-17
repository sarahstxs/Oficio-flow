import { Link, useLocation, useParams, useSearchParams } from 'react-router'
import CustomerOrderDetails from './CustomerOrderDetails'
import { InitialIcon } from '../../dashboard/pages/InitialPageLayout'
import { OrderPageLayout } from './OrderPageLayout'
import { currency, getOrderStage, orderBadge, useDemoOrder } from './order-demo'
import './order-details-page.css'

export default function OrderDetailsPage() {
  const { orderId } = useParams()
  const [search] = useSearchParams()
  const customerId = search.get('customerId')
  if (customerId && orderId) return <CustomerOrderDetails customerId={customerId} orderId={orderId} />
  return <DemoOrderDetails />
}

function DemoOrderDetails() {
  const order = useDemoOrder()
  const { state } = useLocation()
  const source = state?.back
  const back = typeof source === 'string' && (/^\/clients\/[^/]+\/orders$/.test(source) || source === '/dashboard' || source === '/calendar') ? source : '/orders'

  return (
    <OrderPageLayout title="Detalhes do pedido" back={back}>
      {order ? <OrderDetails /> : <p className="order-empty">Pedido não encontrado.</p>}
    </OrderPageLayout>
  )
}

function OrderDetails() {
  const order = useDemoOrder()!
  const stage = getOrderStage(order)
  const details = [
    ['Quantidade de itens:', `${order.quantity} itens`],
    ['Valor dos itens:', currency.format(order.subtotal)],
    ['Desconto:', `− ${currency.format(order.discount)}`],
    ['Valor extra:', currency.format(order.extra)],
    ['Modalidade de entrega:', order.deliveryMode],
    ['Taxa de entrega:', currency.format(order.shipping)],
    ['Status do pagamento:', stage === 'received' ? 'Pendente' : 'Parcial'],
    ['Forma de pagamento:', 'Pix'],
    ['Valor total do pedido:', currency.format(order.total)],
  ]

  return (
    <>
      <div className="order-details-heading">
        <h2>{order.customer}</h2>
        <span className="order-pill" data-stage={stage}>{orderBadge(stage)}</span>
        <strong>{order.deliveryDate} | {order.deliveryTime}</strong>
        <p><InitialIcon name="pin" /> {order.distance}</p>
      </div>

      <section className="order-info-card" aria-label="Informações do pedido">
        <dl className="order-info-lines order-info-lines--top">
          <div><dt>Pedido em:</dt><dd>{order.placedAt}</dd></div>
          <div><dt>Endereço:</dt><dd>{order.address}</dd></div>
        </dl>
        <dl className="order-info-lines order-info-lines--values">
          {details.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
      </section>

      <div className="order-actions order-details-actions">
        <Link className="order-action" to={`/orders/${order.id}/items`}>Itens do pedido</Link>
      </div>
    </>
  )
}
