import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { authError } from '../../auth/auth-api'
import { orderStatuses } from '../../clients/customer-api'
import InitialPageLayout, { InitialIcon } from '../../dashboard/pages/InitialPageLayout'
import { ordersApi, type ListedOrder } from '../orders-api'
import { OrderFilters, OrderSearch } from './OrderPageLayout'
import { currency } from './order-demo'

const filters = [
  { value: 'all', label: 'Todos' },
  { value: 'active', label: 'Ativos' },
  { value: 'inactive', label: 'Inativos' },
] as const

export default function OrdersPage() {
  const [filter, setFilter] = useState<(typeof filters)[number]['value']>('all')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [result, setResult] = useState<{ orders: ListedOrder[]; totalPages: number }>()
  const [error, setError] = useState('')
  const listRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => { listRef.current?.scrollTo(0, 0) }, [filter, search, page])
  useEffect(() => {
    const controller = new AbortController()
    const query = new URLSearchParams({ q: search, page: String(page) })
    if (filter !== 'all') query.set('active', String(filter === 'active'))
    setError('')
    setResult(undefined)
    const timer = window.setTimeout(() => {
      ordersApi.list(query, controller.signal)
        .then((data) => setResult({ orders: data.items, totalPages: data.totalPages }))
        .catch((reason) => { if (!controller.signal.aborted) setError(authError(reason)) })
    }, 180)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [filter, search, page])

  return (
    <InitialPageLayout tab="orders">
      <div className="order-index-toolbar">
        <OrderSearch label="Pesquisar pedidos" value={search} onChange={(value) => { setSearch(value); setPage(0) }} />
        <Link className="initial-profile" to="/profile" state={{ from: '/orders' }} aria-label="Perfil"><InitialIcon name="profile" /></Link>
      </div>
      <OrderFilters options={filters} value={filter} onChange={(value) => { setFilter(value); setPage(0) }} label="Filtrar pedidos" />
      <div ref={listRef} className="order-list initial-scroll-list" role="region" aria-label="Lista de pedidos" tabIndex={0}>
        {!result && !error && <p className="order-empty" role="status">Carregando pedidos…</p>}
        {error && <p className="order-empty" role="alert">{error}</p>}
        {result?.orders.length === 0 && <p className="order-empty" role="status">Nenhum pedido encontrado.</p>}
        {result?.orders.map((order) => (
          <article className="order-card" key={order.id}>
            <div className="order-card-line">
              <h2>{order.customer?.name ?? 'Orçamento sem cliente'}</h2>
              <strong className="order-total">{currency.format(Number(order.totalAmount))}</strong>
            </div>
            <p>{order.itemCount} {order.itemCount === 1 ? 'item' : 'itens'}{order.deliveryDate && ` · ${order.deliveryDate.split('-').reverse().join('/')}`}</p>
            <div className="order-card-line">
              <strong className="order-state">{orderStatuses[order.status]}</strong>
              {order.status === 'draft'
                ? <Link className="order-link" to={`/quotes/new?draft=${encodeURIComponent(order.id)}`} state={{ from: '/orders' }}>Retomar</Link>
                : <Link className="order-link" to={encodeURIComponent(order.id)}>Ver detalhes</Link>}
            </div>
          </article>
        ))}
        {!!result && result.totalPages > 1 && (
          <nav className="order-card-line" aria-label="Páginas de pedidos">
            <button type="button" disabled={page === 0} onClick={() => setPage(page - 1)}>Anterior</button>
            <span>{page + 1} de {result.totalPages}</span>
            <button type="button" disabled={page + 1 >= result.totalPages} onClick={() => setPage(page + 1)}>Próxima</button>
          </nav>
        )}
      </div>
    </InitialPageLayout>
  )
}
