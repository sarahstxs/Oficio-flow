import { useState } from 'react'
import InitialPageLayout from '../../dashboard/pages/InitialPageLayout'
import { DeliveryList } from '../../dashboard/components/DeliveryList'
import './calendar-page.css'

// Janeiro de 2028 começa no sábado, como no protótipo.
const demoYear = 2028
const months = Array.from({ length: 12 }, (_, month) =>
  new Date(demoYear, month, 1).toLocaleDateString('pt-BR', { month: 'long' }),
)
const weekdays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']
const fullDate = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' })

export default function CalendarPage() {
  const [selected, setSelected] = useState(() => new Date(demoYear, 0, 13))
  const year = selected.getFullYear()
  const month = selected.getMonth()
  const day = selected.getDate()
  const firstWeekday = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const cellCount = Math.ceil((firstWeekday + daysInMonth) / 7) * 7
  const hasDeliveries = year === demoYear && month === 0 && (day === 13 || day === 11)

  return (
    <InitialPageLayout tab="calendar">
      <section className="agenda-calendar" aria-label="Calendário da agenda">
        <div className="agenda-month">
          <select aria-label="Mês da agenda" value={month} onChange={(event) => setSelected(new Date(year, Number(event.target.value), 1))}>
            {months.map((name, index) => <option key={name} value={index}>{name[0].toUpperCase() + name.slice(1)}</option>)}
          </select>
        </div>
        <div className="agenda-weekdays" aria-hidden="true">
          {weekdays.map((label) => <span key={label}>{label}</span>)}
        </div>
        <div className="agenda-days">
          {Array.from({ length: cellCount }, (_, index) => {
            const date = new Date(year, month, index - firstWeekday + 1)
            return (
              <button
                key={date.getTime()}
                type="button"
                aria-label={fullDate.format(date)}
                aria-pressed={date.getTime() === selected.getTime()}
                data-outside={date.getMonth() !== month}
                onClick={() => setSelected(date)}
              >
                {date.getDate()}
              </button>
            )
          })}
        </div>
      </section>

      <section className="agenda-deliveries" aria-labelledby="agenda-deliveries-title">
        <h2 id="agenda-deliveries-title">Entregas do dia {day} de {months[month]}</h2>
        <DeliveryList key={selected.getTime()} hasDeliveries={hasDeliveries} />
      </section>
    </InitialPageLayout>
  )
}
