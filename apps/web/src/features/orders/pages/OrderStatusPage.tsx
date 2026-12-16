import { useState } from 'react'
import { InitialIcon } from '../../dashboard/pages/InitialPageLayout'
import { OrderPageLayout } from './OrderPageLayout'
import { getOrderStage, isActiveOrder, orderStages, useDemoOrder, type DemoOrder, type OrderStage } from './order-demo'
import './order-status-page.css'

export default function OrderStatusPage() {
  const order = useDemoOrder()

  return (
    <OrderPageLayout title="Status do pedido" back="/orders" variant="status">
      {order ? <StatusTimeline key={order.id} order={order} /> : <p className="order-empty">Pedido não encontrado.</p>}
    </OrderPageLayout>
  )
}

function StatusTimeline({ order }: { order: DemoOrder }) {
  const [stage] = useState<OrderStage>(() => getOrderStage(order))
  const progress = orderStages.findIndex(({ id }) => id === stage)

  return (
    <>
      <ol className="order-timeline" aria-label="Etapas do pedido">
        {orderStages.map(({ id, label, icon }, index) => (
          <li key={id} data-complete={stage !== 'cancelled' && progress >= index} data-stage={id} aria-current={stage === id ? 'step' : undefined}>
            <span className="order-stage-icon"><InitialIcon name={icon} /></span>
            <strong>{label}</strong>
          </li>
        ))}
      </ol>
      <div className="order-status-footer">
        <button className="order-action" type="button" disabled={!isActiveOrder(stage)}>Mudar status do pedido</button>
      </div>
    </>
  )
}
