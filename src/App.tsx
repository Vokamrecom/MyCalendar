import { useEffect, useState } from 'react'
import { CalendarCard } from './components/CalendarCard'
import { FunCard } from './components/FunCard'
import { HabitsCard } from './components/HabitsCard'
import { NewsBoard } from './components/NewsBoard'
import { ProfileCard } from './components/ProfileCard'
import { formatLongDate, fullYears, greeting, plural, toISODate, validateBirthDate } from './logic/dates'
import { interestLabel, type InterestId } from './logic/interests'
import { toggleMark } from './logic/habits'
import { zodiacByDate } from './logic/zodiac'
import { loadState, saveState } from './storage'
import type { FeedbackValue, Persisted } from './types'

export default function App() {
  const [state, setState] = useState<Persisted>(() => loadState())
  const [selected, setSelected] = useState(() => toISODate(new Date()))
  const [notice, setNotice] = useState<string | null>(null)
  const todayIso = toISODate(new Date())
  const now = new Date()
  const birthReady = Boolean(state.profile.birthDate) && validateBirthDate(state.profile.birthDate, todayIso) == null
  const sign = birthReady ? zodiacByDate(state.profile.birthDate) : null
  const age = birthReady ? fullYears(state.profile.birthDate, todayIso) : null

  useEffect(() => {
    saveState(state)
  }, [state])

  function patchProfile(partial: Partial<Persisted['profile']>) {
    setState((current) => ({ ...current, profile: { ...current.profile, ...partial } }))
  }

  function toggleInterest(id: InterestId) {
    const previous = state.profile.interests
    const next = previous.includes(id) ? previous.filter((item) => item !== id) : [...previous, id]
    patchProfile({ interests: next })
    const before = previous.length > 0 ? previous.map(interestLabel).join(', ') : 'не выбраны'
    const after = next.length > 0 ? next.map(interestLabel).join(', ') : 'не выбраны'
    setNotice(
      `Подборка пересчитана. Интересы были: ${before}. Стали: ${after}. Отметки «интересно» и «не интересно» сохранены. Дата рождения на порядок не влияет.`,
    )
  }

  function addHabit(title: string) {
    const trimmed = title.trim().slice(0, 60)
    if (!trimmed) return
    setState((current) => ({
      ...current,
      habits: [
        ...current.habits,
        { id: crypto.randomUUID(), title: trimmed, createdAt: new Date().toISOString() },
      ],
    }))
  }

  function deleteHabit(id: string) {
    setState((current) => {
      const marks = { ...current.marks }
      delete marks[id]
      return { ...current, habits: current.habits.filter((habit) => habit.id !== id), marks }
    })
  }

  function setFeedback(next: Record<string, FeedbackValue>) {
    setState((current) => ({ ...current, feedback: next }))
  }

  return (
    <div className="app">
      <header className="masthead">
        <div>
          <p className="brand">Личный календарь</p>
          <p className="brand-sub">привычки, день и новости на одной странице</p>
        </div>
        <div className="mast-meta">
          <p>{greeting(now, state.profile.name)}</p>
          <p>{formatLongDate(todayIso)}</p>
          {age != null && sign ? (
            <p>
              {age} {plural(age, 'год', 'года', 'лет')} · {sign.symbol} {sign.name}
            </p>
          ) : (
            <p>Возраст и знак появятся после даты рождения</p>
          )}
        </div>
      </header>

      <main className="board">
        <div className="col col-side">
          <ProfileCard
            name={state.profile.name}
            birthDate={state.profile.birthDate}
            interests={state.profile.interests}
            todayIso={todayIso}
            age={age}
            sign={sign}
            onName={(name) => patchProfile({ name })}
            onBirthDate={(birthDate) => patchProfile({ birthDate })}
            onToggleInterest={toggleInterest}
          />
          <CalendarCard selected={selected} todayIso={todayIso} marks={state.marks} onSelect={setSelected} />
          <HabitsCard
            habits={state.habits}
            marks={state.marks}
            selected={selected}
            onAdd={addHabit}
            onToggle={(habitId, iso) =>
              setState((current) => ({ ...current, marks: toggleMark(current.marks, habitId, iso) }))
            }
            onDelete={deleteHabit}
            onSelect={setSelected}
          />
        </div>
        <div className="col col-news">
          <NewsBoard
            interests={state.profile.interests}
            birthReady={birthReady}
            feedback={state.feedback}
            notice={notice}
            onFeedback={setFeedback}
            onReset={() => {
              setState((current) => ({ ...current, feedback: {} }))
              setNotice(
                'Адаптация сброшена. Отметки «интересно» и «не интересно» удалены. Порядок снова зависит от интересов и свежести.',
              )
            }}
          />
        </div>
        <div className="col col-fun">
          <FunCard
            selected={selected}
            sign={sign}
            tarot={state.tarot[selected]}
            dice={state.dice[selected]}
            onDraw={(iso, cardId) =>
              setState((current) => ({
                ...current,
                tarot: { ...current.tarot, [iso]: { cardId, at: new Date().toISOString() } },
              }))
            }
            onRoll={(iso, face) =>
              setState((current) => {
                const previous = current.dice[iso]
                const history = previous ? [...previous.history, previous.last].slice(-5) : []
                return {
                  ...current,
                  dice: { ...current.dice, [iso]: { last: face, history, at: new Date().toISOString() } },
                }
              })
            }
          />
        </div>
      </main>
      <footer className="colophon">
        Профиль, привычки, отметки, карта, кубик и оценки новостей хранятся в этом браузере и остаются
        после перезагрузки. Новости каждый раз запрашиваются у источников.
      </footer>
    </div>
  )
}
