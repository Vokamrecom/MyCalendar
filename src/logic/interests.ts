export const INTERESTS = [
  { id: 'tech', label: 'Технологии', hint: 'софт, гаджеты, сеть' },
  { id: 'science', label: 'Наука', hint: 'исследования и космос' },
  { id: 'sport', label: 'Спорт', hint: 'матчи и турниры' },
  { id: 'business', label: 'Бизнес', hint: 'рынки и компании' },
  { id: 'culture', label: 'Культура', hint: 'сцена, книги, музеи' },
  { id: 'health', label: 'Здоровье', hint: 'медицина и самочувствие' },
  { id: 'travel', label: 'Путешествия', hint: 'города и маршруты' },
  { id: 'society', label: 'Общество', hint: 'города, люди, события' },
  { id: 'games', label: 'Игры', hint: 'видеоигры и индустрия' },
  { id: 'cinema', label: 'Кино', hint: 'фильмы и сериалы' },
] as const

export type InterestId = (typeof INTERESTS)[number]['id']

const INTEREST_IDS = new Set<string>(INTERESTS.map((item) => item.id))

export function isInterestId(value: string): value is InterestId {
  return INTEREST_IDS.has(value)
}

export function interestLabel(id: InterestId): string {
  return INTERESTS.find((item) => item.id === id)?.label ?? id
}
