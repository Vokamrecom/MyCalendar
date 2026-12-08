export type ZodiacSign = {
  id: string
  name: string
  symbol: string
  range: string
  from: [number, number]
  to: [number, number]
}

export const ZODIAC: ZodiacSign[] = [
  { id: 'capricorn', name: 'Козерог', symbol: '♑', range: '22 декабря — 19 января', from: [12, 22], to: [1, 19] },
  { id: 'aquarius', name: 'Водолей', symbol: '♒', range: '20 января — 18 февраля', from: [1, 20], to: [2, 18] },
  { id: 'pisces', name: 'Рыбы', symbol: '♓', range: '19 февраля — 20 марта', from: [2, 19], to: [3, 20] },
  { id: 'aries', name: 'Овен', symbol: '♈', range: '21 марта — 19 апреля', from: [3, 21], to: [4, 19] },
  { id: 'taurus', name: 'Телец', symbol: '♉', range: '20 апреля — 20 мая', from: [4, 20], to: [5, 20] },
  { id: 'gemini', name: 'Близнецы', symbol: '♊', range: '21 мая — 20 июня', from: [5, 21], to: [6, 20] },
  { id: 'cancer', name: 'Рак', symbol: '♋', range: '21 июня — 22 июля', from: [6, 21], to: [7, 22] },
  { id: 'leo', name: 'Лев', symbol: '♌', range: '23 июля — 22 августа', from: [7, 23], to: [8, 22] },
  { id: 'virgo', name: 'Дева', symbol: '♍', range: '23 августа — 22 сентября', from: [8, 23], to: [9, 22] },
  { id: 'libra', name: 'Весы', symbol: '♎', range: '23 сентября — 22 октября', from: [9, 23], to: [10, 22] },
  { id: 'scorpio', name: 'Скорпион', symbol: '♏', range: '23 октября — 21 ноября', from: [10, 23], to: [11, 21] },
  { id: 'sagittarius', name: 'Стрелец', symbol: '♐', range: '22 ноября — 21 декабря', from: [11, 22], to: [12, 21] },
]

function inRange(month: number, day: number, sign: ZodiacSign): boolean {
  const value = month * 100 + day
  const start = sign.from[0] * 100 + sign.from[1]
  const end = sign.to[0] * 100 + sign.to[1]
  if (start <= end) return value >= start && value <= end
  return value >= start || value <= end
}

export function zodiacByDate(birthIso: string): ZodiacSign | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthIso)
  if (!match) return null
  const month = Number(match[2])
  const day = Number(match[3])
  const probe = new Date(Number(match[1]), month - 1, day)
  if (probe.getMonth() !== month - 1 || probe.getDate() !== day) return null
  return ZODIAC.find((sign) => inRange(month, day, sign)) ?? null
}
