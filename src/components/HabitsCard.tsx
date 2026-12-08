import { useState } from 'react'
import { formatLongDate, plural } from '../logic/dates'
import { countInWindow, dateWindow, isMarked, streakEnding } from '../logic/habits'
import type { Habit } from '../types'

type Props = {
  habits: Habit[]
  marks: Record<string, string[]>
  selected: string
  onAdd: (title: string) => void
  onToggle: (habitId: string, iso: string) => void
  onDelete: (habitId: string) => void
  onSelect: (iso: string) => void
}

export function HabitsCard({ habits, marks, selected, onAdd, onToggle, onDelete, onSelect }: Props) {
  const [draft, setDraft] = useState('')
  const [pendingDelete, setPendingDelete] = useState<string | null>(null)
  const window = dateWindow(selected, 14)

  function submit() {
    const title = draft.trim()
    if (!title) return
    onAdd(title)
    setDraft('')
  }

  return (
    <section className="tile tile-habits" aria-labelledby="habits-title">
      <p className="kicker">Привычки</p>
      <h2 id="habits-title">Отметки за {formatLongDate(selected)}</h2>
      <div className="composer">
        <label className="field grow">
          <span className="sr">Новая привычка</span>
          <input
            value={draft}
            maxLength={60}
            placeholder="Например: стакан воды"
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') submit()
            }}
          />
        </label>
        <button type="button" className="btn primary" onClick={submit} disabled={!draft.trim()}>
          Добавить
        </button>
      </div>
      {habits.length === 0 ? (
        <p className="empty">Пока нет привычек. Добавьте первую — она останется после перезагрузки.</p>
      ) : (
        <ul className="habit-list">
          {habits.map((habit) => {
            const done = isMarked(marks, habit.id, selected)
            const dates = marks[habit.id] ?? []
            const streak = streakEnding(dates, selected)
            const recent = countInWindow(dates, selected, 14)
            return (
              <li key={habit.id} className={done ? 'habit done' : 'habit'}>
                <div className="habit-main">
                  <button
                    type="button"
                    className="check"
                    aria-pressed={done}
                    onClick={() => onToggle(habit.id, selected)}
                  >
                    <span aria-hidden="true">{done ? '✓' : ''}</span>
                    <span className="sr">{done ? 'Снять отметку' : 'Отметить выполнение'}</span>
                  </button>
                  <div>
                    <p className="habit-title">{habit.title}</p>
                    <p className="fine">
                      Серия {streak} {plural(streak, 'день', 'дня', 'дней')} · за 14 дней {recent}
                    </p>
                  </div>
                  {pendingDelete === habit.id ? (
                    <button type="button" className="btn danger" onClick={() => onDelete(habit.id)}>
                      Точно удалить
                    </button>
                  ) : (
                    <button type="button" className="btn" onClick={() => setPendingDelete(habit.id)}>
                      Удалить
                    </button>
                  )}
                </div>
                <div className="history" aria-label={`История: ${habit.title}`}>
                  {window.map((iso) => {
                    const marked = dates.includes(iso)
                    return (
                      <button
                        key={iso}
                        type="button"
                        className={iso === selected ? 'pip current' : marked ? 'pip on' : 'pip'}
                        aria-current={iso === selected ? 'date' : undefined}
                        aria-label={`${formatLongDate(iso)}${marked ? ', выполнено' : ', не отмечено'}`}
                        onClick={() => onSelect(iso)}
                      />
                    )
                  })}
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
