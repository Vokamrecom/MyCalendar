import { interestLabel, type InterestId } from './interests'
import type { FeedbackValue, NewsArticle, RankedArticle, RankFactor } from '../types'

function freshness(iso: string | null, now: number): RankFactor {
  if (!iso) return { label: 'Время публикации неизвестно', delta: 2 }
  const time = new Date(iso).getTime()
  if (Number.isNaN(time)) return { label: 'Время публикации неизвестно', delta: 2 }
  const hours = Math.max(0, (now - time) / 36e5)
  if (hours < 6) return { label: 'Очень свежая публикация, меньше 6 часов', delta: 22 }
  if (hours < 24) return { label: 'Опубликовано за последние сутки', delta: 16 }
  if (hours < 72) return { label: 'Опубликовано за последние трое суток', delta: 8 }
  return { label: 'Публикация старше трёх суток', delta: 0 }
}

function withoutSelf(count: number, includeSelf: boolean): number {
  return Math.max(0, count - (includeSelf ? 1 : 0))
}

export function rankArticles(
  articles: NewsArticle[],
  interests: InterestId[],
  feedback: Record<string, FeedbackValue>,
  now = Date.now(),
): RankedArticle[] {
  const interestSet = new Set(interests)
  const upByTag = new Map<InterestId, number>()
  const downByTag = new Map<InterestId, number>()
  const upBySource = new Map<string, number>()
  const downBySource = new Map<string, number>()

  for (const article of articles) {
    const mark = feedback[article.id]
    if (!mark) continue
    const tags = mark === 'up' ? upByTag : downByTag
    const sources = mark === 'up' ? upBySource : downBySource
    for (const tag of article.tags) tags.set(tag, (tags.get(tag) ?? 0) + 1)
    sources.set(article.sourceId, (sources.get(article.sourceId) ?? 0) + 1)
  }

  const ranked = articles.map((article) => {
    const factors: RankFactor[] = []
    let score = 0
    const mark = feedback[article.id]
    const fresh = freshness(article.publishedAt, now)
    score += fresh.delta
    factors.push(fresh)

    if (interests.length === 0) {
      factors.push({
        label: 'Интересы в профиле не выбраны, тематический вес не применяется',
        delta: 0,
      })
    } else {
      const matched = article.tags.filter((tag) => interestSet.has(tag))
      if (matched.length > 0) {
        const delta = 36 + (matched.length - 1) * 6
        score += delta
        factors.push({
          label: `Тема совпала с интересами: ${matched.map(interestLabel).join(', ')}`,
          delta,
        })
      } else {
        score -= 18
        factors.push({ label: 'Тема не совпала ни с одним выбранным интересом', delta: -18 })
      }
    }

    if (mark === 'up') {
      score += 45
      factors.push({ label: 'Ваша отметка «интересно» на этом материале', delta: 45 })
    } else if (mark === 'down') {
      score -= 60
      factors.push({ label: 'Ваша отметка «не интересно» на этом материале', delta: -60 })
    }

    for (const tag of article.tags) {
      const upCount = withoutSelf(upByTag.get(tag) ?? 0, mark === 'up')
      if (upCount > 0) {
        const delta = Math.min(24, upCount * 10)
        score += delta
        factors.push({
          label: `Похожие материалы темы «${interestLabel(tag)}» отмечены как интересные (${upCount})`,
          delta,
        })
      }
      const downCount = withoutSelf(downByTag.get(tag) ?? 0, mark === 'down')
      if (downCount > 0) {
        const delta = -Math.min(28, downCount * 12)
        score += delta
        factors.push({
          label: `Похожие материалы темы «${interestLabel(tag)}» отмечены как неинтересные (${downCount})`,
          delta,
        })
      }
    }

    const upSource = withoutSelf(upBySource.get(article.sourceId) ?? 0, mark === 'up')
    if (upSource > 0) {
      const delta = Math.min(12, upSource * 6)
      score += delta
      factors.push({
        label: `Другие материалы источника «${article.source}» отмечены как интересные (${upSource})`,
        delta,
      })
    }
    const downSource = withoutSelf(downBySource.get(article.sourceId) ?? 0, mark === 'down')
    if (downSource > 0) {
      const delta = -Math.min(16, downSource * 8)
      score += delta
      factors.push({
        label: `Другие материалы источника «${article.source}» отмечены как неинтересные (${downSource})`,
        delta,
      })
    }

    return { ...article, score, factors, position: 0 }
  })

  ranked.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score
    const aTime = a.publishedAt ? new Date(a.publishedAt).getTime() : 0
    const bTime = b.publishedAt ? new Date(b.publishedAt).getTime() : 0
    if (bTime !== aTime) return bTime - aTime
    return a.title.localeCompare(b.title, 'ru')
  })

  return ranked.map((article, index) => ({ ...article, position: index + 1 }))
}

export function feedbackCounts(feedback: Record<string, FeedbackValue>): { up: number; down: number } {
  let up = 0
  let down = 0
  for (const value of Object.values(feedback)) {
    if (value === 'up') up += 1
    else if (value === 'down') down += 1
  }
  return { up, down }
}
