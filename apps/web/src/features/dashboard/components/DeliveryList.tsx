import { useState } from 'react'
import { currency } from '../../orders/pages/order-demo'

const deliveries = [
  { id: 1, name: 'Marina Silva', total: 180.90, shipping: 23, items: 12, date: '11 jan', time: '11h' },
  { id: 2, name: 'Rodolfo Campos', total: 1960.90, shipping: 200, items: 33, date: '11 jan', time: '18h' },
]

export function DeliveryList({ hasDeliveries, scroll = false }: { hasDeliveries: boolean; scroll?: boolean }) {
  const [expandedDelivery, setExpandedDelivery] = useState<number>()

  return (
    <div className={scroll ? 'initial-delivery-list initial-scroll-list' : 'initial-delivery-list'} role="region" aria-label="Lista de entregas" tabIndex={scroll ? 0 : undefined}>
      {!hasDeliveries && <p className="initial-empty" role="status">Nenhuma entrega para este dia.</p>}
      {hasDeliveries && deliveries.map((delivery) => {
        const expanded = expandedDelivery === delivery.id
        return (
          <article className="initial-card" key={delivery.id}>
            <div className="initial-card-top">
              <h3>{delivery.name}</h3>
              <strong className="initial-total">{currency.format(delivery.total)}</strong>
            </div>
            <p>{delivery.items} itens - {delivery.date} - {delivery.time}</p>
            <div className="initial-card-bottom">
              <p>Frete: {currency.format(delivery.shipping)}</p>
              <button className="initial-details" type="button" aria-expanded={expanded} onClick={() => setExpandedDelivery(expanded ? undefined : delivery.id)}>
                {expanded ? 'Ocultar detalhes' : 'Ver detalhes'}
              </button>
            </div>
            {expanded && <p className="initial-extra">Subtotal dos itens: {currency.format(delivery.total - delivery.shipping)}</p>}
          </article>
        )
      })}
    </div>
  )
}
