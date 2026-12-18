import { useState } from 'react'
import { Link } from 'react-router'
import { dateFromKey, dateKey, useAgendaData, type DashboardData } from '../agenda-api'
import { DeliveryList } from '../components/DeliveryList'
import InitialPageLayout from './InitialPageLayout'

const weekdays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']
const label = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' })

export default function DashboardPage() {
  const [selectedDay, setSelectedDay] = useState('')
  const today = useAgendaData<DashboardData>('/dashboard')
  const todayKey = today?.data?.date
  const activeKey = selectedDay || todayKey
  const selected = useAgendaData<DashboardData>(selectedDay ? `/dashboard?date=${selectedDay}` : undefined)
  const result = selectedDay ? selected : today
  const reminders = useAgendaData<{ items: { id: string; orderId: string; channel: string }[] }>(
    activeKey ? `/reminders?from=${activeKey}&to=${activeKey}&status=sent&channel=in_app&size=100` : undefined,
  )
  const date = activeKey ? dateFromKey(activeKey) : undefined
  const week = date ? weekdays.map((weekday, index) => ({
    weekday,
    day: new Date(date.getFullYear(), date.getMonth(), date.getDate() - date.getDay() + index),
  })) : []
  const deliveries = result?.data?.deliveries.map((order) => ({
    id: order.id,
    customerId: order.customer.id,
    customerName: order.customer.name,
    total: order.totalAmount,
    detail: [`${order.itemCount} ${order.itemCount === 1 ? 'item' : 'itens'}`, order.deliveryTime].filter(Boolean).join(' · '),
  })) ?? []

  return (
    <InitialPageLayout tab="week">
      {date && (
        <section className="initial-calendar" aria-labelledby="initial-month">
          <h2 id="initial-month">{date.toLocaleDateString('pt-BR', { month: 'long' })}</h2>
          <div className="initial-week">
            {week.map(({ weekday, day }) => {
              const key = dateKey(day)
              return (
                <button key={key} type="button" aria-label={label.format(day)} aria-pressed={activeKey === key}
                  aria-current={todayKey === key ? 'date' : undefined} onClick={() => setSelectedDay(key)}>
                  <span>{weekday}</span>
                  <strong>{day.getDate()}</strong>
                </button>
              )
            })}
          </div>
        </section>
      )}
      {!!reminders?.data?.items.length && (
        <section className="oficio-reminders" aria-label="Lembretes">
          <h2>Lembretes do dia</h2>
          {reminders.data.items.map((reminder) => (
            <p key={reminder.id}><Link to={`/orders/${encodeURIComponent(reminder.orderId)}`}>Ver pedido agendado</Link></p>
          ))}
        </section>
      )}
      <section className="initial-deliveries" aria-labelledby="initial-deliveries-title">
        <div className="oficio-section-heading">
          <h2 id="initial-deliveries-title">Entregas do dia</h2>
          {result?.data && <span>{deliveries.length} {deliveries.length === 1 ? 'entrega' : 'entregas'}</span>}
        </div>
        <DeliveryList deliveries={deliveries} loading={!result} error={result?.error} scroll />
      </section>
    </InitialPageLayout>
  )
}
