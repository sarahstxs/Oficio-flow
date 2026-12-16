import { useRef, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { ClientPageLayout, useSelectedClient } from './client-pages'
import './client-orders-page.css'

const filters = [
  { value: 'all', label: 'Todas' },
  { value: 'active', label: 'Ativos' },
  { value: 'inactive', label: 'Inativas' },
] as const

const statusLabels = {
  delivered: 'Entregue',
  quote: 'Orçamento',
  scheduled: 'A ser entregue',
}

type Filter = (typeof filters)[number]['value']

// Exemplos do protótipo enquanto o histórico real não está conectado à API.
const orders = [
  { id: 1, status: 'delivered', showDelivery: true },
  { id: 2, status: 'quote', showDelivery: true },
  { id: 3, status: 'scheduled', showDelivery: true },
  { id: 4, status: 'scheduled', showDelivery: true },
  { id: 5, status: 'scheduled', showDelivery: false },
] as const

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

export default function ClientOrdersPage() {
  const client = useSelectedClient()
  const [filter, setFilter] = useState<Filter>('all')
  const { pathname } = useLocation()
  const listRef = useRef<HTMLDivElement>(null)

  function chooseFilter(value: Filter) {
    setFilter(value)
    listRef.current?.scrollTo(0, 0)
  }

  const clientOrders = client?.orders ? orders.slice(0, client.orders) : []
  const visibleOrders = clientOrders.filter((order) => filter === 'all' || (order.status !== 'delivered') === (filter === 'active'))

  return (
    <ClientPageLayout title="Histórico de pedidos" variant="orders">
      {client ? (
        <>
          <div className="client-orders-filters" role="group" aria-label="Filtrar pedidos">
            {filters.map(({ value, label }) => (
              <button key={value} type="button" aria-pressed={filter === value} onClick={() => chooseFilter(value)}>{label}</button>
            ))}
          </div>
          <div ref={listRef} className="client-orders-list initial-scroll-list" role="region" aria-label="Lista de pedidos" tabIndex={0}>
            {visibleOrders.length === 0 && <p className="client-subpage-empty" role="status">Nenhum pedido encontrado.</p>}
            {visibleOrders.map((order) => (
              <article className="client-order-card" key={order.id}>
                <div className="client-order-top">
                  <h2>{client.name}</h2>
                  <strong>{currency.format(180.90)}</strong>
                </div>
                {order.showDelivery && <p>12 itens – 11 jan – 11h</p>}
                <div className="client-order-bottom">
                  <div>
                    <strong className="client-order-status" data-status={order.status}>{statusLabels[order.status]}</strong>
                    {!order.showDelivery && <p>Frete: {currency.format(23)}</p>}
                  </div>
                  <Link to={`/orders/${order.id}`} state={{ back: pathname }}>Ver detalhes</Link>
                </div>
              </article>
            ))}
          </div>
        </>
      ) : <p className="client-subpage-empty">Cliente não encontrado.</p>}
    </ClientPageLayout>
  )
}
