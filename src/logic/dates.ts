export function toISODate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function parseISODate(iso: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(year, month - 1, day)
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return null
  }
  return date
}

export function addDays(iso: string, delta: number): string {
  const date = parseISODate(iso)
  if (!date) return iso
  date.setDate(date.getDate() + delta)
  return toISODate(date)
}

export function validateBirthDate(value: string, todayIso: string): string | null {
  if (!value.trim()) return 'Укажите дату рождения.'
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return 'Дата должна быть в формате ГГГГ-ММ-ДД.'
  const year = Number(value.slice(0, 4))
  if (year < 1900) return 'Укажите дату не раньше 1900 года.'
  if (!parseISODate(value)) return 'Такой даты не существует.'
  if (value > todayIso) return 'Дата рождения не может быть в будущем.'
  return null
}

export function fullYears(birthIso: string, onIso: string): number {
  const birth = parseISODate(birthIso)
  const on = parseISODate(onIso)
  if (!birth || !on) return 0
  let age = on.getFullYear() - birth.getFullYear()
  const monthDelta = on.getMonth() - birth.getMonth()
  if (monthDelta < 0 || (monthDelta === 0 && on.getDate() < birth.getDate())) age -= 1
  return Math.max(0, age)
}

export function plural(n: number, one: string, few: string, many: string): string {
  const abs = Math.abs(n) % 100
  const last = abs % 10
  if (abs > 10 && abs < 20) return many
  if (last === 1) return one
  if (last >= 2 && last <= 4) return few
  return many
}

const longDate = new Intl.DateTimeFormat('ru-RU', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})

const monthYear = new Intl.DateTimeFormat('ru-RU', {
  month: 'long',
  year: 'numeric',
})

const published = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
})

export function formatLongDate(iso: string): string {
  const date = parseISODate(iso)
  if (!date) return iso
  return longDate.format(date)
}

export function formatMonthYear(year: number, monthIndex: number): string {
  return monthYear.format(new Date(year, monthIndex, 1))
}

export function formatPublished(iso: string | null): string {
  if (!iso) return 'время не указано'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return 'время не указано'
  return published.format(date)
}

export function greeting(date: Date, name: string): string {
  const hour = date.getHours()
  const hello =
    hour < 5 ? 'Доброй ночи' : hour < 12 ? 'Доброе утро' : hour < 18 ? 'Добрый день' : 'Добрый вечер'
  const trimmed = name.trim()
  return trimmed ? `${hello}, ${trimmed}` : hello
}

export const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']
