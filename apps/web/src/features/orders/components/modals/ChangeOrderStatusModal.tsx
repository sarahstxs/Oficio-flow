import { InitialIcon } from '../../../dashboard/pages/InitialPageLayout'
import { isActiveOrder, orderStages, type OrderStage } from '../../pages/order-demo'
import { OrderModal } from './OrderSummaryModal'
import './change-order-status-modal.css'

export default function ChangeOrderStatusModal({ stage, onChange, onClose }: {
  stage: OrderStage
  onChange: (stage: OrderStage) => void
  onClose: () => void
}) {
  const index = orderStages.findIndex(({ id }) => id === stage)
  const next = index < 0 || !isActiveOrder(stage) ? undefined : orderStages[index + 1]

  return (
    <OrderModal title={next ? 'Atualizar status para' : 'Status do pedido'} onClose={onClose}>
      {next ? (
        <div className="order-modal-actions order-status-options">
          <button className="order-action" type="button" onClick={() => onChange(next.id)}>
            <InitialIcon name={next.icon} /> {next.label}
          </button>
          <button className="order-action order-action--danger" type="button" onClick={() => onChange('cancelled')}>
            <InitialIcon name="close" /> Cancelado
          </button>
        </div>
      ) : (
        <p className="order-status-message">
          {stage === 'completed' ? 'Este pedido já foi concluído.' : 'Este pedido foi cancelado.'}
        </p>
      )}
    </OrderModal>
  )
}
