import { useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { OrderFilters, OrderPageLayout, OrderSearch } from './OrderPageLayout'
import { currency, matchesOrderSearch, useDemoOrder } from './order-demo'
import { demoItems, itemGroups, itemTotal, type ItemGroup } from './order-items-demo'
import './order-items-page.css'

export default function OrderItemsPage() {
  const order = useDemoOrder()
  const [group, setGroup] = useState<ItemGroup>('items')
  const [search, setSearch] = useState('')
  const listRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => { listRef.current?.scrollTo(0, 0) }, [group, search])

  const visibleItems = demoItems.filter((item) => item.group === group && matchesOrderSearch(item.name, search))

  return (
    <OrderPageLayout title="Itens do pedido" back={order ? `/orders/${order.id}` : '/orders'} variant="items">
      {!order ? <p className="order-empty">Pedido não encontrado.</p> : (
        <>
          <OrderSearch label="Pesquisar itens" value={search} onChange={setSearch} />
          <OrderFilters options={itemGroups} value={group} onChange={setGroup} label="Tipos de item" />
          <div ref={listRef} className="order-list order-items-list initial-scroll-list" role="region" aria-label="Lista de itens" tabIndex={0}>
            {visibleItems.length === 0 && <p className="order-empty" role="status">Nenhum item encontrado.</p>}
            {visibleItems.map((item) => (
              <article className="order-card" key={item.id}>
                <div className="order-card-line">
                  <h2>{item.name}</h2>
                  <strong className="order-total">{currency.format(itemTotal(item))}</strong>
                </div>
                <p>Quantidade: <strong>{item.quantity}</strong></p>
                <div className="order-card-line">
                  <p>Valor unitário: <strong>{currency.format(item.unitPrice)}</strong></p>
                  <Link className="order-link" to={`/orders/${order.id}/items/${item.id}`}>Ver detalhes</Link>
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </OrderPageLayout>
  )
}
