import { useState } from 'react'
import { InitialIcon } from '../../dashboard/pages/InitialPageLayout'
import ChangeOrderStatusModal from '../components/modals/ChangeOrderStatusModal'
import { OrderPageLayout } from './OrderPageLayout'
import { getOrderStage, isActiveOrder, orderStages, saveOrderStage, useDemoOrder, type DemoOrder, type OrderStage } from './order-demo'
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
  const [stage, setStage] = useState<OrderStage>(() => getOrderStage(order))
  const [showStatusModal, setShowStatusModal] = useState(false)
  const [error, setError] = useState('')

  function updateStage(next: OrderStage) {
    // Evita mostrar a atualização como concluída se o navegador não puder salvá-la.
    try {
      saveOrderStage(order.id, next)
      setStage(next)
      setError('')
    } catch {
      setError('Não foi possível salvar a alteração neste navegador.')
    }
    setShowStatusModal(false)
  }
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
        {error && <p role="alert">{error}</p>}
        {showStatusModal && <ChangeOrderStatusModal stage={stage} onChange={updateStage} onClose={() => setShowStatusModal(false)} />}
        <button className="order-action" type="button" aria-haspopup="dialog" disabled={!isActiveOrder(stage)} onClick={() => setShowStatusModal(true)}>Mudar status do pedido</button>
      </div>
    </>
  )
}
