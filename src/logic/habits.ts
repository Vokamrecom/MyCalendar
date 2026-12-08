import { addDays } from './dates'

export function toggleMark(
  marks: Record<string, string[]>,
  habitId: string,
  iso: string,
): Record<string, string[]> {
  const next = new Set(marks[habitId] ?? [])
  if (next.has(iso)) next.delete(iso)
  else next.add(iso)
  return { ...marks, [habitId]: [...next].sort() }
}

export function isMarked(marks: Record<string, string[]>, habitId: string, iso: string): boolean {
  return (marks[habitId] ?? []).includes(iso)
}

export function marksOnDate(marks: Record<string, string[]>, iso: string): number {
  return Object.values(marks).filter((days) => days.includes(iso)).length
}

export function streakEnding(dates: string[], endIso: string): number {
  const set = new Set(dates)
  let count = 0
  let cursor = endIso
  while (set.has(cursor)) {
    count += 1
    cursor = addDays(cursor, -1)
  }
  return count
}

export function dateWindow(endIso: string, count: number): string[] {
  const days: string[] = []
  for (let offset = count - 1; offset >= 0; offset -= 1) {
    days.push(addDays(endIso, -offset))
  }
  return days
}

export function countInWindow(dates: string[], endIso: string, count: number): number {
  const window = new Set(dateWindow(endIso, count))
  return dates.filter((iso) => window.has(iso)).length
}
