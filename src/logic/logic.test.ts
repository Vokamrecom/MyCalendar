import { describe, expect, it } from 'vitest'
import { tagsFor } from './classify'
import { addDays, fullYears, toISODate, validateBirthDate } from './dates'
import { dailyHoroscope, dailyIntention } from './entertainment'
import { isMarked, streakEnding, toggleMark } from './habits'
import { rankArticles } from './rank'
import { parseFeed } from './rss'
import { zodiacByDate } from './zodiac'
import type { NewsArticle } from '../types'

describe('дата рождения и возраст', () => {
  it('отклоняет пустую, несуществующую, слишком раннюю и будущую дату', () => {
    expect(validateBirthDate('', '2026-12-08')).toMatch(/Укажите/)
    expect(validateBirthDate('2025-02-29', '2026-12-08')).toMatch(/не существует/)
    expect(validateBirthDate('1899-12-31', '2026-12-08')).toMatch(/1900/)
    expect(validateBirthDate('2026-12-09', '2026-12-08')).toMatch(/будущем/)
    expect(validateBirthDate('2024-02-29', '2026-12-08')).toBeNull()
  })

  it('считает полные годы и не сдвигает день из-за часового пояса', () => {
    expect(fullYears('1990-12-08', '2026-12-08')).toBe(36)
    expect(fullYears('1990-12-08', '2026-12-07')).toBe(35)
    expect(fullYears('2000-01-01', '2025-12-31')).toBe(25)
    expect(toISODate(new Date(2026, 11, 8))).toBe('2026-12-08')
  })
})

describe('знак зодиака', () => {
  it('держит границы знаков', () => {
    expect(zodiacByDate('2000-01-19')?.id).toBe('capricorn')
    expect(zodiacByDate('2000-01-20')?.id).toBe('aquarius')
    expect(zodiacByDate('2000-12-21')?.id).toBe('sagittarius')
    expect(zodiacByDate('2000-12-22')?.id).toBe('capricorn')
    expect(zodiacByDate('2024-02-29')?.id).toBe('pisces')
    expect(zodiacByDate('2025-02-29')).toBeNull()
  })
})

describe('привычки', () => {
  it('отметка относится только к выбранному дню', () => {
    const once = toggleMark({}, 'water', '2026-12-08')
    expect(isMarked(once, 'water', '2026-12-08')).toBe(true)
    expect(isMarked(once, 'water', '2026-12-07')).toBe(false)
    const cleared = toggleMark(once, 'water', '2026-12-08')
    expect(isMarked(cleared, 'water', '2026-12-08')).toBe(false)
  })

  it('серия идёт назад от выбранного дня', () => {
    const dates = ['2026-12-06', '2026-12-07', '2026-12-08']
    expect(streakEnding(dates, '2026-12-08')).toBe(3)
    expect(streakEnding(dates, '2026-12-07')).toBe(2)
    expect(streakEnding(dates, '2026-12-09')).toBe(0)
    expect(addDays('2026-12-08', -1)).toBe('2026-12-07')
  })
})

describe('новости', () => {
  const now = new Date('2026-12-08T09:00:00Z').getTime()
  const articles: NewsArticle[] = [
    {
      id: 'sport',
      title: 'Матч тура',
      url: 'https://example.com/sport',
      source: 'Чемпионат',
      sourceId: 'championat',
      tags: ['sport'],
      publishedAt: '2026-12-08T08:00:00Z',
      summary: '',
    },
    {
      id: 'science',
      title: 'Телескоп увидел планету',
      url: 'https://example.com/science',
      source: 'N+1',
      sourceId: 'nplus',
      tags: ['science'],
      publishedAt: '2026-12-08T08:30:00Z',
      summary: '',
    },
  ]

  it('меняет порядок, когда меняются интересы', () => {
    const sportFirst = rankArticles(articles, ['sport'], {}, now).map((item) => item.id)
    const scienceFirst = rankArticles(articles, ['science'], {}, now).map((item) => item.id)
    expect(sportFirst).toEqual(['sport', 'science'])
    expect(scienceFirst).toEqual(['science', 'sport'])
  })

  it('отметка «не интересно» опускает материал и объясняется', () => {
    const ranked = rankArticles(articles, ['sport'], { sport: 'down' }, now)
    expect(ranked.map((item) => item.id)).toEqual(['science', 'sport'])
    const sport = ranked.find((item) => item.id === 'sport')
    expect(sport?.factors.some((factor) => factor.label.includes('не интересно') && factor.delta < 0)).toBe(true)
  })

  it('отметка «интересно» поднимает похожую тему', () => {
    const extra: NewsArticle = {
      ...articles[0],
      id: 'sport-2',
      title: 'Второй матч',
      url: 'https://example.com/sport-2',
    }
    const pool = [articles[0], extra]
    const plain = rankArticles(pool, ['sport'], {}, now).find((item) => item.id === 'sport-2')
    const boosted = rankArticles(pool, ['sport'], { sport: 'up' }, now).find((item) => item.id === 'sport-2')
    expect(boosted?.factors.some((factor) => factor.label.includes('интересные'))).toBe(true)
    expect(boosted?.score ?? 0).toBeGreaterThan(plain?.score ?? 0)
  })

  it('размечает темы по тексту и не теряет категорию источника', () => {
    expect(tagsFor('Учёные нашли планету у другой звезды', 'society')).toContain('science')
    expect(tagsFor('Учёные нашли планету у другой звезды', 'society')).toContain('society')
  })

  it('читает rss и не выдумывает материал без заголовка', () => {
    const xml = `<?xml version="1.0"?>
      <rss><channel>
        <item>
          <title><![CDATA[Реальный заголовок]]></title>
          <link>https://example.com/a</link>
          <pubDate>Mon, 08 Dec 2026 09:00:00 GMT</pubDate>
          <description><![CDATA[<p>Короткий текст</p>]]></description>
        </item>
        <item><title> </title><link>https://example.com/empty</link></item>
      </channel></rss>`
    const parsed = parseFeed(xml, 'lenta', 'Лента.ру', 'society')
    expect(parsed).toHaveLength(1)
    expect(parsed[0].title).toBe('Реальный заголовок')
    expect(parsed[0].summary).toBe('Короткий текст')
    expect(parsed[0].url).toBe('https://example.com/a')
  })
})

describe('развлекательные тексты', () => {
  it('для одной даты и знака остаются теми же', () => {
    expect(dailyHoroscope('2026-12-08', 'Стрелец')).toBe(dailyHoroscope('2026-12-08', 'Стрелец'))
    expect(dailyIntention('2026-12-08', null)).toMatch(/не задана/)
    expect(dailyHoroscope('2026-12-08', 'Стрелец')).toMatch(/Стрелец/)
    expect(dailyHoroscope('2026-12-08', 'Стрелец')).toMatch(/игровой|локально|развлекательн|новости/i)
  })
})
