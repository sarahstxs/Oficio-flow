import { formatOrderTitle } from '../../orders/order-title'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { customerPath, orderStatuses, useCustomerData, type CustomerOrder, type CustomerPage, type OrderStatus } from '../customer-api'
import { ClientPageLayout, CustomerFeedback } from './client-pages'
import CustomerPagination from './CustomerPagination'
import './client-orders-page.css'

export const customerCurrency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

export default function ClientOrdersPage() {
  const { clientId } = useParams()
  const [status, setStatus] = useState<OrderStatus | ''>('')
  const [page, setPage] = useState(0)
  const query = new URLSearchParams({ page: String(page) })
  if (status) query.set('status', status)
  const result = useCustomerData<CustomerPage<CustomerOrder>>(clientId ? customerPath(clientId) + '/orders?' + query : undefined)
  const orders = result.data?.items ?? []

  return (
    <ClientPageLayout title="Histórico de pedidos" variant="orders">
      <label className="client-orders-filters">
        Situação
        <select value={status} onChange={(event) => { setStatus(event.target.value as OrderStatus | ''); setPage(0) }}>
          <option value="">Todos os pedidos</option>
          {Object.entries(orderStatuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <div className="client-orders-list initial-scroll-list" role="region" aria-label="Lista de pedidos" tabIndex={0}>
        <CustomerFeedback {...result} empty={orders.length ? undefined : 'Nenhum pedido encontrado.'} />
        {orders.map((order) => (
          <article className="client-order-card" key={order.id}>
            <div className="client-order-top">
              <h2>{formatOrderTitle(order.customer?.name, order.orderNumber)}</h2>
              <strong>{customerCurrency.format(Number(order.totalAmount))}</strong>
            </div>
            <p>{order.itemCount} {order.itemCount === 1 ? 'item' : 'itens'}
              {order.deliveryDate && ` · ${order.deliveryDate.split('-').reverse().join('/')}`}
              {order.deliveryTime && ` às ${order.deliveryTime}`}</p>
            <div className="client-order-bottom">
              <strong className="client-order-status">{orderStatuses[order.status]}</strong>
              <Link to={`/orders/${order.id}?customerId=${order.customer.id}`}>Ver detalhes</Link>
            </div>
          </article>
        ))}
        <CustomerPagination page={page} totalPages={result.data?.totalPages ?? 0} onChange={setPage} />
      </div>
    </ClientPageLayout>
  )
}
