import { useId, useLayoutEffect, useRef, type ReactNode } from 'react'
import { Link } from 'react-router'
import { currency, type DemoOrder } from '../../pages/order-demo'
import './order-modal.css'

export function OrderModal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useLayoutEffect(() => {
    // O diálogo nativo mantém o foco no pop-up e o devolve ao botão ao fechar.
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  return (
    <dialog
      className="order-modal"
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => { event.preventDefault(); onClose() }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose() }}
    >
      <div className="order-modal-content">
        <header className="order-modal-header">
          <h2 id={titleId}>{title}</h2>
          <button type="button" aria-label="Fechar" onClick={onClose}><span aria-hidden="true" /></button>
        </header>
        {children}
      </div>
    </dialog>
  )
}

export default function OrderSummaryModal({ order, onClose }: { order: DemoOrder; onClose: () => void }) {
  return (
    <OrderModal title="Resumo do pedido" onClose={onClose}>
      <dl className="order-summary-data">
        <div><dt>Cliente:</dt><dd>{order.customer}</dd></div>
        <div><dt>Data de entrega:</dt><dd>{order.deliveryDate} – {order.deliveryTime}</dd></div>
        <div><dt>Taxa de frete:</dt><dd>{currency.format(order.shipping)}</dd></div>
        <div><dt>Valor total:</dt><dd>{currency.format(order.total)}</dd></div>
      </dl>
      <div className="order-modal-actions order-modal-actions--columns">
        <Link className="order-action" to={`/orders/${order.id}`} onClick={onClose}>Detalhes</Link>
        <Link className="order-action order-action--brown" to={`/orders/${order.id}/status`} onClick={onClose}>Status do pedido</Link>
      </div>
    </OrderModal>
  )
}
