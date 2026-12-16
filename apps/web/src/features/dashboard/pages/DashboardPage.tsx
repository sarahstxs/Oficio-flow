import { useState } from 'react'
import InitialPageLayout from './InitialPageLayout'

const week = [
  { label: 'Dom', day: 11 }, { label: 'Seg', day: 12 }, { label: 'Ter', day: 13 },
  { label: 'Qua', day: 14 }, { label: 'Qui', day: 15 }, { label: 'Sex', day: 16 },
  { label: 'Sáb', day: 17 },
]

// Os exemplos preservam os dados exibidos no protótipo.
const deliveries = [
  { id: 1, name: 'Marina Silva', total: 180.90, shipping: 23, items: 12, date: '11 jan', time: '11h' },
  { id: 2, name: 'Rodolfo Campos', total: 1960.90, shipping: 200, items: 33, date: '11 jan', time: '18h' },
]

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

export default function DashboardPage() {
  const [selectedDay, setSelectedDay] = useState(13)
  const [expandedDelivery, setExpandedDelivery] = useState<number>()
  const visibleDeliveries = selectedDay === 13 || selectedDay === 11 ? deliveries : []

  function selectDay(day: number) {
    setSelectedDay(day)
    setExpandedDelivery(undefined)
  }

  return (
    <InitialPageLayout tab="week">
      <section className="initial-calendar" aria-labelledby="initial-month">
        <h2 id="initial-month">Janeiro</h2>
        <div className="initial-week">
          {week.map(({ label, day }) => (
            <button key={day} type="button" aria-label={`${day} de janeiro`} aria-pressed={selectedDay === day} aria-current={day === 14 ? 'date' : undefined} onClick={() => selectDay(day)}>
              <span>{label}</span>
              <strong>{day}</strong>
            </button>
          ))}
        </div>
      </section>

      <section className="initial-deliveries" aria-labelledby="initial-deliveries-title">
        <h2 id="initial-deliveries-title">Entregas do dia</h2>
        <div key={selectedDay} className="initial-delivery-list initial-scroll-list" role="region" aria-label="Lista de entregas" tabIndex={0}>
          {visibleDeliveries.length === 0 && <p className="initial-empty">Nenhuma entrega para este dia.</p>}
          {visibleDeliveries.map((delivery) => (
            <article className="initial-card" key={delivery.id}>
              <div className="initial-card-top">
                <h3>{delivery.name}</h3>
                <strong className="initial-total">{currency.format(delivery.total)}</strong>
              </div>
              <p>{delivery.items} itens - {delivery.date} - {delivery.time}</p>
              <div className="initial-card-bottom">
                <p>Frete: {currency.format(delivery.shipping)}</p>
                <button className="initial-details" type="button" aria-expanded={expandedDelivery === delivery.id} onClick={() => setExpandedDelivery(expandedDelivery === delivery.id ? undefined : delivery.id)}>
                  {expandedDelivery === delivery.id ? 'Ocultar detalhes' : 'Ver detalhes'}
                </button>
              </div>
              {expandedDelivery === delivery.id && <p className="initial-extra">Subtotal dos itens: {currency.format(delivery.total - delivery.shipping)}</p>}
            </article>
          ))}
        </div>
      </section>
    </InitialPageLayout>
  )
}
