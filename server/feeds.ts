import type { InterestId } from '../src/logic/interests.ts'

export type FeedSource = {
  id: string
  title: string
  url: string
  category: InterestId
}

export const FEEDS: FeedSource[] = [
  { id: 'lenta', title: 'Лента.ру', url: 'https://lenta.ru/rss/news', category: 'society' },
  { id: 'ria', title: 'РИА Новости', url: 'https://ria.ru/export/rss2/index.xml', category: 'society' },
  { id: 'habr', title: 'Хабр', url: 'https://habr.com/ru/rss/best/daily/', category: 'tech' },
  { id: 'nplus', title: 'N+1', url: 'https://nplus1.ru/rss', category: 'science' },
  { id: 'championat', title: 'Чемпионат', url: 'https://www.championat.com/rss/news/', category: 'sport' },
  { id: 'kommersant', title: 'Коммерсантъ', url: 'https://www.kommersant.ru/RSS/news.xml', category: 'business' },
  { id: 'dtf', title: 'DTF', url: 'https://dtf.ru/rss', category: 'games' },
  { id: 'igromania', title: 'Игромания', url: 'https://www.igromania.ru/rss/news.rss', category: 'games' },
  { id: 'hn', title: 'Hacker News', url: 'https://hnrss.org/frontpage', category: 'tech' },
]
