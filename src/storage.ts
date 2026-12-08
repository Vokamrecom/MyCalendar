import { isInterestId } from './logic/interests'
import type { DiceDay, FeedbackValue, Habit, Persisted, TarotDraw } from './types'

export const STORAGE_KEY = 'mycalendar.v1'

export function emptyState(): Persisted {
  return {
    profile: { name: '', birthDate: '', interests: [] },
    habits: [],
    marks: {},
    feedback: {},
    tarot: {},
    dice: {},
  }
}

function isIso(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
}

function cleanHabits(value: unknown): Habit[] {
  if (!Array.isArray(value)) return []
  const seen = new Set<string>()
  const habits: Habit[] = []
  for (const item of value) {
    if (!item || typeof item !== 'object') continue
    const habit = item as Partial<Habit>
    if (typeof habit.id !== 'string' || typeof habit.title !== 'string') continue
    const title = habit.title.trim().slice(0, 60)
    if (!title || seen.has(habit.id)) continue
    seen.add(habit.id)
    habits.push({
      id: habit.id,
      title,
      createdAt: typeof habit.createdAt === 'string' ? habit.createdAt : new Date().toISOString(),
    })
  }
  return habits
}

function cleanMarks(value: unknown, habitIds: Set<string>): Record<string, string[]> {
  if (!value || typeof value !== 'object') return {}
  const marks: Record<string, string[]> = {}
  for (const [habitId, days] of Object.entries(value as Record<string, unknown>)) {
    if (!habitIds.has(habitId) || !Array.isArray(days)) continue
    const unique = [...new Set(days.filter(isIso))].sort()
    if (unique.length > 0) marks[habitId] = unique
  }
  return marks
}

function cleanFeedback(value: unknown): Record<string, FeedbackValue> {
  if (!value || typeof value !== 'object') return {}
  const feedback: Record<string, FeedbackValue> = {}
  for (const [id, mark] of Object.entries(value as Record<string, unknown>)) {
    if (mark === 'up' || mark === 'down') feedback[id] = mark
  }
  return feedback
}

function cleanTarot(value: unknown): Record<string, TarotDraw> {
  if (!value || typeof value !== 'object') return {}
  const tarot: Record<string, TarotDraw> = {}
  for (const [day, draw] of Object.entries(value as Record<string, unknown>)) {
    if (!isIso(day) || !draw || typeof draw !== 'object') continue
    const card = draw as Partial<TarotDraw>
    if (typeof card.cardId !== 'number' || card.cardId < 0 || card.cardId > 21) continue
    tarot[day] = { cardId: card.cardId, at: typeof card.at === 'string' ? card.at : '' }
  }
  return tarot
}

function cleanDice(value: unknown): Record<string, DiceDay> {
  if (!value || typeof value !== 'object') return {}
  const dice: Record<string, DiceDay> = {}
  for (const [day, roll] of Object.entries(value as Record<string, unknown>)) {
    if (!isIso(day) || !roll || typeof roll !== 'object') continue
    const item = roll as Partial<DiceDay>
    if (typeof item.last !== 'number' || item.last < 1 || item.last > 6) continue
    const history = Array.isArray(item.history)
      ? item.history.filter((face) => typeof face === 'number' && face >= 1 && face <= 6).slice(-5)
      : []
    dice[day] = { last: item.last, history, at: typeof item.at === 'string' ? item.at : '' }
  }
  return dice
}

export function sanitize(input: unknown): Persisted {
  const base = emptyState()
  if (!input || typeof input !== 'object') return base
  const source = input as Partial<Persisted>
  const profile = source.profile
  if (profile && typeof profile === 'object') {
    base.profile.name = typeof profile.name === 'string' ? profile.name.slice(0, 40) : ''
    base.profile.birthDate = typeof profile.birthDate === 'string' ? profile.birthDate : ''
    base.profile.interests = Array.isArray(profile.interests)
      ? profile.interests.filter((item): item is Persisted['profile']['interests'][number] =>
          typeof item === 'string' && isInterestId(item),
        )
      : []
  }
  base.habits = cleanHabits(source.habits)
  base.marks = cleanMarks(source.marks, new Set(base.habits.map((habit) => habit.id)))
  base.feedback = cleanFeedback(source.feedback)
  base.tarot = cleanTarot(source.tarot)
  base.dice = cleanDice(source.dice)
  return base
}

export function loadState(): Persisted {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return emptyState()
    return sanitize(JSON.parse(raw))
  } catch {
    return emptyState()
  }
}

export function saveState(state: Persisted): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Хранилище может быть закрыто. Экран остаётся рабочим до конца вкладки.
  }
}
