import { useState } from 'react'
import { plural, validateBirthDate } from '../logic/dates'
import { INTERESTS, type InterestId } from '../logic/interests'
import type { ZodiacSign } from '../logic/zodiac'

type Props = {
  name: string
  birthDate: string
  interests: InterestId[]
  todayIso: string
  age: number | null
  sign: ZodiacSign | null
  onName: (value: string) => void
  onBirthDate: (value: string) => void
  onToggleInterest: (id: InterestId) => void
}

export function ProfileCard({
  name,
  birthDate,
  interests,
  todayIso,
  age,
  sign,
  onName,
  onBirthDate,
  onToggleInterest,
}: Props) {
  const [touched, setTouched] = useState(false)
  const storedError = birthDate ? validateBirthDate(birthDate, todayIso) : null
  const error = storedError ?? (touched && !birthDate ? 'Укажите дату рождения.' : null)

  return (
    <section className="tile tile-profile" aria-labelledby="profile-title">
      <p className="kicker">Профиль</p>
      <h2 id="profile-title">Дата рождения и интересы</h2>
      <label className="field">
        <span>Как к вам обращаться</span>
        <input
          value={name}
          maxLength={40}
          autoComplete="nickname"
          placeholder="Необязательно"
          onChange={(event) => onName(event.target.value)}
        />
      </label>
      <label className="field">
        <span>Дата рождения, ГГГГ-ММ-ДД</span>
        <input
          type="text"
          inputMode="numeric"
          placeholder="1994-03-21"
          value={birthDate}
          maxLength={10}
          autoComplete="bday"
          aria-invalid={Boolean(error)}
          onBlur={() => setTouched(true)}
          onChange={(event) => {
            setTouched(true)
            onBirthDate(event.target.value)
          }}
        />
      </label>
      {error ? <p className="message error">{error}</p> : null}
      {!error && !birthDate ? (
        <p className="message">Укажите дату рождения — по ней считаются возраст и знак зодиака.</p>
      ) : null}
      {age != null && sign ? (
        <div className="stat-row">
          <p>
            <strong>{age}</strong>
            <span>{plural(age, 'год', 'года', 'лет')} сегодня</span>
          </p>
          <p>
            <strong>
              {sign.symbol} {sign.name}
            </strong>
            <span>{sign.range}</span>
          </p>
        </div>
      ) : null}
      <fieldset className="chips">
        <legend>Интересы для подборки новостей</legend>
        {INTERESTS.map((interest) => {
          const pressed = interests.includes(interest.id)
          return (
            <button
              key={interest.id}
              type="button"
              className="chip"
              aria-pressed={pressed}
              title={interest.hint}
              onClick={() => onToggleInterest(interest.id)}
            >
              {interest.label}
            </button>
          )
        })}
      </fieldset>
      <p className="fine">
        Смена интересов сразу пересчитывает порядок новостей. Возраст и знак остаются в профиле и в
        развлекательном блоке.
      </p>
    </section>
  )
}
