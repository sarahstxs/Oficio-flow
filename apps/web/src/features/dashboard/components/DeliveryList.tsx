import { formatOrderTitle } from '../../orders/order-title'
import { Link, useLocation } from 'react-router'
import { currency } from '../../orders/pages/order-demo'

export type DeliveryCard = { id: string; customerId: string; customerName: string; orderNumber: string; detail: string; total?: string }

export function DeliveryList({ deliveries, loading, error, scroll = false }: {
  deliveries: DeliveryCard[]
  loading?: boolean
  error?: string
  scroll?: boolean
}) {
  const { pathname } = useLocation()

  return (
    <div className={scroll ? 'initial-delivery-list initial-scroll-list' : 'initial-delivery-list'} role="region" aria-label="Entregas e retiradas" tabIndex={scroll ? 0 : undefined}>
      {loading && <p className="initial-empty" role="status">Carregando agenda…</p>}
      {error && <p className="initial-empty" role="alert">{error}</p>}
      {!loading && !error && !deliveries.length && <p className="initial-empty" role="status">Nenhum pedido agendado para este dia.</p>}
      {deliveries.map((delivery) => (
        <article className="initial-card" key={delivery.id}>
          <div className="initial-card-top">
            <h3>{formatOrderTitle(delivery.customerName, delivery.orderNumber)}</h3>
            {delivery.total !== undefined && <strong className="initial-total">{currency.format(Number(delivery.total))}</strong>}
          </div>
          <p>{delivery.detail}</p>
          <div className="initial-card-bottom">
            <Link className="initial-details"
              to={`/orders/${encodeURIComponent(delivery.id)}?customerId=${encodeURIComponent(delivery.customerId)}`}
              state={{ back: pathname }}>Ver detalhes</Link>
          </div>
        </article>
      ))}
    </div>
  )
}
