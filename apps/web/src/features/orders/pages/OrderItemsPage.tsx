import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { useCustomerData } from '../../clients/customer-api'
import { CustomerFeedback } from '../../clients/pages/client-pages'
import type { OrderDetails } from '../orders-api'
import { OrderPageLayout, OrderSearch } from './OrderPageLayout'
import { currency, matchesOrderSearch } from './order-demo'
import './order-items-page.css'

export default function OrderItemsPage() {
  const { orderId } = useParams()
  const [search, setSearch] = useState('')
  const back = orderId ? `/orders/${encodeURIComponent(orderId)}` : '/orders'
  const result = useCustomerData<OrderDetails['items']>(orderId ? back + '/items' : undefined)
  const items = result.data?.filter((item) => matchesOrderSearch(item.name, search))

  return (
    <OrderPageLayout title="Itens do pedido" back={back} variant="items">
      <OrderSearch label="Pesquisar itens" value={search} onChange={setSearch} />
      {!items ? <CustomerFeedback {...result} /> : (
        <div className="order-list order-items-list initial-scroll-list" role="region" aria-label="Lista de itens" tabIndex={0}>
          {!items.length && <p className="order-empty" role="status">Nenhum item encontrado.</p>}
          {items.map((item) => (
            <article className="order-card" key={item.id}>
              <div className="order-card-line">
                <h2>{item.name}</h2><strong className="order-total">{currency.format(Number(item.lineSubtotal))}</strong>
              </div>
              <p>Quantidade {Number(item.quantity)} {item.unit.abbreviation}</p>
              <Link className="order-link" to={encodeURIComponent(item.id)}>Ver detalhes</Link>
            </article>
          ))}
        </div>
      )}
    </OrderPageLayout>
  )
}
