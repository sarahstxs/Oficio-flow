import { Link, useLocation } from 'react-router'
import { currency, demoDeliveries } from '../../orders/pages/order-demo'

export function DeliveryList({ hasDeliveries, scroll = false }: { hasDeliveries: boolean; scroll?: boolean }) {
  const { pathname } = useLocation()

  return (
    <div className={scroll ? 'initial-delivery-list initial-scroll-list' : 'initial-delivery-list'} role="region" aria-label="Lista de entregas" tabIndex={scroll ? 0 : undefined}>
      {!hasDeliveries && <p className="initial-empty" role="status">Nenhuma entrega para este dia.</p>}
      {hasDeliveries && demoDeliveries.map((delivery) => (
        <article className="initial-card" key={delivery.id}>
          <div className="initial-card-top">
            <h3>{delivery.customer}</h3>
            <strong className="initial-total">{currency.format(delivery.total)}</strong>
          </div>
          <p>{delivery.quantity} itens - {delivery.shortDate}</p>
          <div className="initial-card-bottom">
            <p>Frete: {currency.format(delivery.shipping)}</p>
            <Link className="initial-details" to={`/orders/${delivery.id}`} state={{ back: pathname }}>Ver detalhes</Link>
          </div>
        </article>
      ))}
    </div>
  )
}
