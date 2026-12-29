import { useState } from 'react'
import { dateFromKey, dateKey, useAgendaData, type CalendarEvent, type DashboardData } from '../../dashboard/agenda-api'
import InitialPageLayout from '../../dashboard/pages/InitialPageLayout'
import { DeliveryList } from '../../dashboard/components/DeliveryList'
import './calendar-page.css'

const weekdays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']
const fullDate = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' })

export default function CalendarPage() {
  const today = useAgendaData<DashboardData>('/dashboard')
  const [selection, setSelected] = useState<Date>()
  const selected = selection ?? (today?.data ? dateFromKey(today.data.date) : new Date())
  const year = selected.getFullYear()
  const month = selected.getMonth()
  const day = selected.getDate()
  const firstWeekday = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const cellCount = Math.ceil((firstWeekday + daysInMonth) / 7) * 7
  const firstCell = dateKey(new Date(year, month, 1 - firstWeekday))
  const lastCell = dateKey(new Date(year, month, cellCount - firstWeekday))
  const result = useAgendaData<CalendarEvent[]>(`/calendar/events?from=${firstCell}&to=${lastCell}`)
  const events = result?.data ?? []
  const datesWithOrders = new Set(events.map((event) => event.date))
  const selectedKey = dateKey(selected)
  const deliveries = events.filter((event) => event.date === selectedKey).map((event) => ({
    id: event.orderId,
    orderNumber: event.orderNumber,
    customerId: event.customerId,
    customerName: event.customerName,
    detail: [event.fulfillmentType === 'delivery' ? 'Entrega' : 'Retirada', event.time].filter(Boolean).join(' · '),
  }))
  const monthLabel = selected.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })

  return (
    <InitialPageLayout tab="calendar">
      <section className="agenda-calendar" aria-label="Calendário da agenda">
        <div className="agenda-month-navigation">
          <button type="button" aria-label="Mês anterior" onClick={() => setSelected(new Date(year, month - 1, 1))}><span aria-hidden="true" /></button>
          <strong aria-live="polite">{monthLabel}</strong>
          <button type="button" aria-label="Próximo mês" onClick={() => setSelected(new Date(year, month + 1, 1))}><span aria-hidden="true" /></button>
        </div>
        <div className="agenda-weekdays" aria-hidden="true">
          {weekdays.map((name) => <span key={name}>{name}</span>)}
        </div>
        <div className="agenda-days">
          {Array.from({ length: cellCount }, (_, index) => {
            const date = new Date(year, month, index - firstWeekday + 1)
            const key = dateKey(date)
            const hasOrders = datesWithOrders.has(key)
            return (
              <button key={key} type="button" aria-label={`${fullDate.format(date)}${hasOrders ? ', com pedidos' : ''}`}
                aria-pressed={key === selectedKey} data-outside={date.getMonth() !== month}
                aria-current={key === today?.data?.date ? 'date' : undefined}
                data-has-orders={hasOrders} onClick={() => setSelected(date)}>
                {date.getDate()}
              </button>
            )
          })}
        </div>
      </section>
      <section className="agenda-deliveries" aria-labelledby="agenda-deliveries-title">
        <h2 id="agenda-deliveries-title">Entregas e retiradas do dia {day}</h2>
        <DeliveryList deliveries={deliveries} loading={!result} error={result?.error} />
      </section>
    </InitialPageLayout>
  )
}
