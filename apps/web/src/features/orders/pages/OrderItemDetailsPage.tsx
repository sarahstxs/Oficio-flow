import { useParams } from 'react-router'
import { OrderPageLayout } from './OrderPageLayout'
import { currency, useDemoOrder } from './order-demo'
import { demoItems, type DemoItem } from './order-items-demo'
import './order-details-page.css'
import './order-item-details-page.css'

export default function OrderItemDetailsPage() {
  const order = useDemoOrder()
  const { itemId } = useParams()
  const item = order && demoItems.find((entry) => entry.id === itemId)

  return (
    <OrderPageLayout title="Item do pedido" back={order ? `/orders/${order.id}/items` : '/orders'}>
      {item ? <ItemDetails item={item} /> : <p className="order-empty">Item não encontrado.</p>}
    </OrderPageLayout>
  )
}

function ItemDetails({ item }: { item: DemoItem }) {
  const facts = [
    ['Categoria:', item.category],
    ['Unidade:', item.unit],
    ['Preço base', currency.format(item.unitPrice)],
    ['Valor extra:', currency.format(item.extraValue)],
  ]

  return (
    <>
      <div className="order-details-heading order-item-heading">
        <h2>{item.name}</h2>
        <span className="order-pill order-pill--available">Produto disponível</span>
      </div>
      <article className="order-info-card order-item-info">
        <dl className="order-info-lines order-item-facts">
          {facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
        {item.extras.length > 0 && (
          <section className="order-item-section" aria-labelledby="order-item-extras">
            <h3 id="order-item-extras">Itens extras</h3>
            <dl className="order-info-lines order-item-facts">
              {item.extras.map((extra) => <div key={extra.name}><dt>{extra.name}</dt><dd>+ {currency.format(extra.price)}</dd></div>)}
            </dl>
          </section>
        )}
        <section className="order-item-section" aria-labelledby="order-item-description">
          <h3 id="order-item-description">Descrição</h3>
          {item.description.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
        </section>
      </article>
    </>
  )
}
