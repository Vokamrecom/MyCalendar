import { useEffect, useRef, useState } from 'react'
import { formatLongDate } from '../logic/dates'
import { dailyHoroscope, dailyIntention, randomIndex, rollDie, TAROT } from '../logic/entertainment'
import type { ZodiacSign } from '../logic/zodiac'
import type { DiceDay, TarotDraw } from '../types'

type Props = {
  selected: string
  sign: ZodiacSign | null
  tarot: TarotDraw | undefined
  dice: DiceDay | undefined
  onDraw: (iso: string, cardId: number) => void
  onRoll: (iso: string, face: number) => void
}

const PIPS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
}

function DieFace({ value }: { value: number | null }) {
  if (value == null) {
    return (
      <div className="die idle" aria-hidden="true">
        —
      </div>
    )
  }
  const pips = PIPS[value] ?? []
  return (
    <div className="die" aria-hidden="true">
      {Array.from({ length: 9 }, (_, index) => (
        <i key={index} className={pips.includes(index) ? 'on' : ''} />
      ))}
    </div>
  )
}

export function FunCard({ selected, sign, tarot, dice, onDraw, onRoll }: Props) {
  const [face, setFace] = useState<number | null>(dice?.last ?? null)
  const [rolling, setRolling] = useState(false)
  const [armed, setArmed] = useState(false)
  const timer = useRef<number | null>(null)
  const card = tarot ? TAROT.find((item) => item.id === tarot.cardId) : undefined

  useEffect(() => {
    if (timer.current) {
      window.clearInterval(timer.current)
      timer.current = null
    }
    setRolling(false)
    setArmed(false)
    setFace(dice?.last ?? null)
    // Эффект только для смены дня: результат броска записывает сам roll().
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected])

  useEffect(
    () => () => {
      if (timer.current) window.clearInterval(timer.current)
    },
    [],
  )

  function draw() {
    onDraw(selected, randomIndex(TAROT.length))
    setArmed(false)
  }

  function roll() {
    if (rolling) return
    const result = rollDie()
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) {
      setFace(result)
      onRoll(selected, result)
      return
    }
    setRolling(true)
    const started = Date.now()
    timer.current = window.setInterval(() => {
      if (Date.now() - started >= 700) {
        if (timer.current) window.clearInterval(timer.current)
        timer.current = null
        setFace(result)
        setRolling(false)
        onRoll(selected, result)
        return
      }
      setFace(rollDie())
    }, 80)
  }

  return (
    <section className="tile tile-fun" aria-labelledby="fun-title">
      <p className="kicker">Развлечение</p>
      <h2 id="fun-title">День, карта и кубик</h2>
      <p className="fun-banner">
        Установка, гороскоп и карта — игровые тексты, собранные на этой странице. Это не новости, не
        прогноз и не совет. Кубик — просто случайное число.
      </p>
      <p className="fine">Текст на {formatLongDate(selected)}. Другой день — другие формулировки.</p>

      <article className="fun-block">
        <h3>Установка на день</h3>
        <p>{dailyIntention(selected, sign?.name ?? null)}</p>
      </article>

      <article className="fun-block">
        <h3>Гороскоп</h3>
        {sign ? (
          <p>{dailyHoroscope(selected, sign.name)}</p>
        ) : (
          <p className="empty">Гороскоп появится после корректной даты рождения: без знака его не из чего собрать.</p>
        )}
      </article>

      <article className="fun-block">
        <h3>Карта Таро</h3>
        {card ? (
          <div className="tarot-face" key={`${selected}-${card.id}-${tarot?.at}`}>
            <p className="arcana">{card.name}</p>
            <p className="keyword">{card.keyword}</p>
            <p>{card.text}</p>
          </div>
        ) : (
          <div className="tarot-back">
            <p>Карта скрыта, пока вы её не вытянете.</p>
          </div>
        )}
        {card && armed ? (
          <div className="confirm">
            <p>Заменить карту этого дня? Прежняя пропадёт и нигде не сохранится.</p>
            <button type="button" className="btn primary" onClick={draw}>
              Да, заменить
            </button>
            <button type="button" className="btn" onClick={() => setArmed(false)}>
              Оставить
            </button>
          </div>
        ) : (
          <button type="button" className="btn primary" onClick={card ? () => setArmed(true) : draw}>
            {card ? 'Вытянуть другую' : 'Вытянуть карту'}
          </button>
        )}
        <details className="rules">
          <summary>Правило повторной карты</summary>
          <p>
            Карта появляется только после нажатия. На выбранный день хранится одна карта. Повторная
            замена стирает предыдущую. У другого дня своя карта. Обновление страницы не вытягивает
            карту само и не меняет уже вытянутую. Новая карта случайная и может совпасть со старой.
          </p>
        </details>
      </article>

      <article className="fun-block">
        <h3>Кубик</h3>
        <div className="dice-row">
          <DieFace value={face} />
          <div>
            <p aria-live="polite">
              {rolling
                ? 'Кубик ещё катится.'
                : face == null
                  ? 'Броска в этот день ещё не было.'
                  : `Выпало ${face}.`}
            </p>
            {dice && dice.history.length > 0 ? (
              <p className="fine">Ранее в этот день: {dice.history.join(', ')}.</p>
            ) : null}
          </div>
        </div>
        <button type="button" className="btn primary" onClick={roll} disabled={rolling}>
          {face == null ? 'Бросить кубик' : 'Бросить ещё'}
        </button>
        <details className="rules">
          <summary>Правило повторного броска</summary>
          <p>
            Результат появляется только после броска. Каждый новый бросок заменяет последнее число
            выбранного дня. До пяти предыдущих бросков этого дня остаются в списке выше. Другой день
            начинается без результата. Страница сама кубик не бросает.
          </p>
        </details>
      </article>
    </section>
  )
}
