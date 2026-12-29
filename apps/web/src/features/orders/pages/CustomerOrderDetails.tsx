import { formatOrderTitle } from '../order-title'
import { useLocation } from 'react-router'
import { customerPath, orderStatuses, useCustomerData, type CustomerOrderDetails as Details } from '../../clients/customer-api'
import { CustomerFeedback } from '../../clients/pages/client-pages'
import { OrderPageLayout } from './OrderPageLayout'
import { currency } from './order-demo'
import './order-details-page.css'

const paymentLabels: Record<string, string> = {
  pix: 'Pix', cash: 'Dinheiro', bank_transfer: 'Transferência',
  debit_card: 'Cartão de débito', credit_card: 'Cartão de crédito', other: 'Outro',
}

const paymentStates = { awaiting: 'Pendente', partial: 'Parcial', paid: 'Pago' }

export default function CustomerOrderDetails({ customerId, orderId }: { customerId: string; orderId: string }) {
  const { state } = useLocation()
  const back = state?.back === '/calendar' || state?.back === '/dashboard' ? state.back : `/clients/${encodeURIComponent(customerId)}/orders`
  const result = useCustomerData<Details>(customerPath(customerId) + '/orders/' + encodeURIComponent(orderId))

  return (
    <OrderPageLayout title="Detalhes do pedido" back={back}>
      {result.data ? <HistoryDetails detail={result.data} /> : <CustomerFeedback {...result} />}
    </OrderPageLayout>
  )
}

function HistoryDetails({ detail }: { detail: Details }) {
  const { summary, destination } = detail
  const date = summary.deliveryDate?.split('-').reverse().join('/')
  const address = [destination.street, destination.streetNumber, destination.addressLine2, destination.district,
    destination.city, destination.stateCode, destination.postalCode].filter(Boolean).join(', ')
  const details = [
    ['Modalidade', summary.fulfillmentType === 'delivery' ? 'Entrega' : 'Retirada'],
    ['Endereço', address || 'Não informado'],
    ['Subtotal', currency.format(Number(detail.subtotal))],
    ['Desconto', currency.format(Number(detail.discount))],
    ['Frete', currency.format(Number(detail.deliveryFee))],
    ['Pagamento', paymentStates[summary.paymentSummary.state]],
    ['Forma preferida', detail.preferredPaymentMethod ? paymentLabels[detail.preferredPaymentMethod] : 'Não informada'],
    ['Valor recebido', currency.format(Number(summary.paymentSummary.receivedAmount))],
    ['Saldo pendente', currency.format(Number(summary.paymentSummary.pendingAmount))],
    ['Total', currency.format(Number(summary.totalAmount))],
  ]

  return (
    <>
      <div className="order-details-heading">
        <h2>{formatOrderTitle(summary.customer.name, summary.orderNumber)}</h2>
        <p>{orderStatuses[summary.status]}</p>
        {date && <strong>{date}{summary.deliveryTime && ` às ${summary.deliveryTime}`}</strong>}
      </div>
      <section className="order-info-card" aria-label="Informações do pedido">
        <dl className="order-info-lines order-info-lines--values">
          {details.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
        {detail.customerNotes && <p>{detail.customerNotes}</p>}
      </section>
      {detail.items.length > 0 && <section className="order-info-card" aria-label="Itens do pedido">
        <h2>Itens do pedido</h2>
        <dl className="order-info-lines order-info-lines--values">
          {detail.items.map((item) => <div key={item.id}>
            <dt>{item.name}{item.variant && ` · ${item.variant}`}{item.description && <p>{item.description}</p>}</dt>
            <dd>{Number(item.quantity).toLocaleString('pt-BR')} {item.unit} · {currency.format(Number(item.subtotal))}</dd>
          </div>)}
        </dl>
      </section>}
    </>
  )
}
