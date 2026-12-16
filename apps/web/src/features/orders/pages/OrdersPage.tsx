import { useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import InitialPageLayout, { InitialIcon } from '../../dashboard/pages/InitialPageLayout'
import OrderSummaryModal from '../components/modals/OrderSummaryModal'
import { OrderFilters, OrderSearch } from './OrderPageLayout'
import { currency, demoOrders, getOrderStage, isActiveOrder, matchesOrderSearch, orderBadge, type DemoOrder } from './order-demo'

const filters = [
  { value: 'all', label: 'Todas' },
  { value: 'active', label: 'Ativos' },
  { value: 'inactive', label: 'Inativas' },
] as const

export default function OrdersPage() {
  const [filter, setFilter] = useState<(typeof filters)[number]['value']>('all')
  const [search, setSearch] = useState('')
  const [selectedOrder, setSelectedOrder] = useState<DemoOrder>()
  const listRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => { listRef.current?.scrollTo(0, 0) }, [filter, search])

  const visibleOrders = demoOrders
    .map((order) => ({ order, stage: getOrderStage(order) }))
    .filter(({ order, stage }) => (
      matchesOrderSearch(`${order.customer} ${orderBadge(stage)} ${order.id}`, search)
      && (filter === 'all' || isActiveOrder(stage) === (filter === 'active'))
    ))

  return (
    <InitialPageLayout tab="orders">
      <div className="order-index-toolbar">
        <OrderSearch label="Pesquisar pedidos" value={search} onChange={setSearch} />
        <Link className="initial-profile" to="/profile" state={{ from: '/orders' }} aria-label="Perfil"><InitialIcon name="profile" /></Link>
      </div>
      <OrderFilters options={filters} value={filter} onChange={setFilter} label="Filtrar pedidos" />
      <div ref={listRef} className="order-list initial-scroll-list" role="region" aria-label="Lista de pedidos" tabIndex={0}>
        {visibleOrders.length === 0 && <p className="order-empty" role="status">Nenhum pedido encontrado.</p>}
        {visibleOrders.map(({ order, stage }) => (
          <article className="order-card" key={order.id}>
            <div className="order-card-line">
              <h2>{order.customer}</h2>
              <strong className="order-total">{currency.format(order.total)}</strong>
            </div>
            <p>{order.quantity} itens – {order.shortDate}</p>
            <div className="order-card-line">
              <strong className="order-state" data-stage={stage}>{orderBadge(stage)}</strong>
              <button className="order-link" type="button" aria-haspopup="dialog" onClick={() => setSelectedOrder(order)}>Ver detalhes</button>
            </div>
          </article>
        ))}
      </div>
      {selectedOrder && <OrderSummaryModal order={selectedOrder} onClose={() => setSelectedOrder(undefined)} />}
    </InitialPageLayout>
  )
}
