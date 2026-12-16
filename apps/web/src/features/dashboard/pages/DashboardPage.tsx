import { useState } from 'react'
import { DeliveryList } from '../components/DeliveryList'
import InitialPageLayout from './InitialPageLayout'

const week = [
  { label: 'Dom', day: 11 }, { label: 'Seg', day: 12 }, { label: 'Ter', day: 13 },
  { label: 'Qua', day: 14 }, { label: 'Qui', day: 15 }, { label: 'Sex', day: 16 },
  { label: 'Sáb', day: 17 },
]

export default function DashboardPage() {
  const [selectedDay, setSelectedDay] = useState(13)

  return (
    <InitialPageLayout tab="week">
      <section className="initial-calendar" aria-labelledby="initial-month">
        <h2 id="initial-month">Janeiro</h2>
        <div className="initial-week">
          {week.map(({ label, day }) => (
            <button key={day} type="button" aria-label={`${day} de janeiro`} aria-pressed={selectedDay === day} aria-current={day === 14 ? 'date' : undefined} onClick={() => setSelectedDay(day)}>
              <span>{label}</span>
              <strong>{day}</strong>
            </button>
          ))}
        </div>
      </section>

      <section className="initial-deliveries" aria-labelledby="initial-deliveries-title">
        <h2 id="initial-deliveries-title">Entregas do dia</h2>
        <DeliveryList key={selectedDay} hasDeliveries={selectedDay === 13 || selectedDay === 11} scroll />
      </section>
    </InitialPageLayout>
  )
}
