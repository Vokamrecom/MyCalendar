import { useEffect, useState } from 'react'
import { formatLongDate, formatMonthYear, toISODate, WEEKDAYS } from '../logic/dates'
import { marksOnDate } from '../logic/habits'

type Props = {
  selected: string
  todayIso: string
  marks: Record<string, string[]>
  onSelect: (iso: string) => void
}

export function CalendarCard({ selected, todayIso, marks, onSelect }: Props) {
  const [cursor, setCursor] = useState(() => {
    const [year, month] = selected.split('-').map(Number)
    return { year, month: month - 1 }
  })

  useEffect(() => {
    const [year, month] = selected.split('-').map(Number)
    setCursor({ year, month: month - 1 })
  }, [selected])

  const first = new Date(cursor.year, cursor.month, 1)
  const offset = (first.getDay() + 6) % 7
  const start = new Date(cursor.year, cursor.month, 1 - offset)
  const cells = Array.from({ length: 42 }, (_, index) => {
    const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + index)
    return date
  })

  function shiftMonth(delta: number) {
    const next = new Date(cursor.year, cursor.month + delta, 1)
    setCursor({ year: next.getFullYear(), month: next.getMonth() })
  }

  return (
    <section className="tile tile-calendar" aria-labelledby="calendar-title">
      <p className="kicker">Календарь</p>
      <div className="tile-head">
        <h2 id="calendar-title">{formatMonthYear(cursor.year, cursor.month)}</h2>
        <div className="icon-row">
          <button type="button" className="btn" onClick={() => shiftMonth(-1)} aria-label="Предыдущий месяц">
            ←
          </button>
          <button type="button" className="btn" onClick={() => onSelect(todayIso)}>
            Сегодня
          </button>
          <button type="button" className="btn" onClick={() => shiftMonth(1)} aria-label="Следующий месяц">
            →
          </button>
        </div>
      </div>
      <p className="fine">Выбранный день — {formatLongDate(selected)}. Точки показывают отмеченные привычки.</p>
      <div className="weekdays" aria-hidden="true">
        {WEEKDAYS.map((day) => (
          <span key={day}>{day}</span>
        ))}
      </div>
      <div className="month" role="grid" aria-label="Дни месяца">
        {cells.map((date) => {
          const iso = toISODate(date)
          const inMonth = date.getMonth() === cursor.month
          const count = marksOnDate(marks, iso)
          return (
            <button
              key={iso}
              type="button"
              role="gridcell"
              className={[
                'day',
                inMonth ? '' : 'outside',
                iso === todayIso ? 'today' : '',
                iso === selected ? 'selected' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              aria-pressed={iso === selected}
              aria-label={`${formatLongDate(iso)}${count ? `, отметок: ${count}` : ''}`}
              onClick={() => onSelect(iso)}
            >
              <span>{date.getDate()}</span>
              {count > 0 ? <i className="dots">{Math.min(count, 3)}</i> : <i className="dots empty" />}
            </button>
          )
        })}
      </div>
    </section>
  )
}
