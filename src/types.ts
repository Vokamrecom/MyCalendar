import type { InterestId } from './logic/interests'

export type FeedbackValue = 'up' | 'down'

export type Habit = {
  id: string
  title: string
  createdAt: string
}

export type TarotDraw = {
  cardId: number
  at: string
}

export type DiceDay = {
  last: number
  history: number[]
  at: string
}

export type Profile = {
  name: string
  birthDate: string
  interests: InterestId[]
}

export type Persisted = {
  profile: Profile
  habits: Habit[]
  marks: Record<string, string[]>
  feedback: Record<string, FeedbackValue>
  tarot: Record<string, TarotDraw>
  dice: Record<string, DiceDay>
}

export type NewsArticle = {
  id: string
  title: string
  url: string
  source: string
  sourceId: string
  tags: InterestId[]
  publishedAt: string | null
  summary: string
}

export type NewsSourceStatus = {
  id: string
  title: string
  ok: boolean
  count: number
  error?: string
}

export type NewsResponse = {
  ok: boolean
  fetchedAt: string
  fromCache: boolean
  sources: NewsSourceStatus[]
  articles: NewsArticle[]
  error?: string
}

export type RankFactor = {
  label: string
  delta: number
}

export type RankedArticle = NewsArticle & {
  score: number
  position: number
  factors: RankFactor[]
}
