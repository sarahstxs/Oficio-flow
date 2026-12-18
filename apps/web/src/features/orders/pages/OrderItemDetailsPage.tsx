import { useParams } from 'react-router'
import { useCustomerData } from '../../clients/customer-api'
import { CustomerFeedback } from '../../clients/pages/client-pages'
import type { OrderDetails } from '../orders-api'
import { OrderPageLayout } from './OrderPageLayout'
import { currency } from './order-demo'
import './order-details-page.css'
import './order-item-details-page.css'

export default function OrderItemDetailsPage() {
  const { orderId, itemId } = useParams()
  const base = orderId ? `/orders/${encodeURIComponent(orderId)}/items` : '/orders'
  const result = useCustomerData<OrderDetails['items'][number]>(orderId && itemId ? base + '/' + encodeURIComponent(itemId) : undefined)
  const item = result.data

  return (
    <OrderPageLayout title="Item do pedido" back={base}>
      {!item ? <CustomerFeedback {...result} /> : (
        <>
          <div className="order-details-heading order-item-heading">
            <h2>{item.name}</h2>
            {item.variantName && <p>{item.variantName}</p>}
          </div>
          <article className="order-info-card order-item-info">
            <dl className="order-info-lines order-item-facts">
              <div><dt>Quantidade</dt><dd>{Number(item.quantity)} {item.unit.abbreviation}</dd></div>
              <div><dt>Valor unitário</dt><dd>{currency.format(Number(item.unitPrice))}</dd></div>
              <div><dt>Subtotal do item</dt><dd>{currency.format(Number(item.lineSubtotal))}</dd></div>
            </dl>
            {item.description && <p>{item.description}</p>}
            {!!item.addOns.length && (
              <section className="order-item-section" aria-label="Adicionais">
                <h3>Adicionais</h3>
                <dl className="order-info-lines order-item-facts">
                  {item.addOns.map((extra) => <div key={extra.id}><dt>{Number(extra.quantity)} × {extra.name}</dt><dd>{currency.format(Number(extra.lineSubtotal))}</dd></div>)}
                </dl>
              </section>
            )}
          </article>
        </>
      )}
    </OrderPageLayout>
  )
}
