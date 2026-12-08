import express from 'express'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { FEEDS } from './feeds.ts'
import { parseFeed } from '../src/logic/rss.ts'
import type { NewsArticle, NewsResponse, NewsSourceStatus } from '../src/types.ts'

const PORT = Number(process.env.PORT ?? 8787)
const TTL_MS = 10 * 60 * 1000
const app = express()

let cache: { at: number; body: NewsResponse } | null = null

async function loadFeed(feed: (typeof FEEDS)[number]): Promise<{ status: NewsSourceStatus; articles: NewsArticle[] }> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 8000)
  try {
    const response = await fetch(feed.url, {
      signal: controller.signal,
      headers: {
        Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml, */*',
        'User-Agent': 'MyCalendar/1.0 (personal dashboard)',
      },
      redirect: 'follow',
    })
    if (!response.ok) {
      return {
        status: { id: feed.id, title: feed.title, ok: false, count: 0, error: `HTTP ${response.status}` },
        articles: [],
      }
    }
    const xml = await response.text()
    if (xml.length > 2_000_000) {
      return {
        status: { id: feed.id, title: feed.title, ok: false, count: 0, error: 'Слишком большой ответ' },
        articles: [],
      }
    }
    const articles = parseFeed(xml, feed.id, feed.title, feed.category)
    if (articles.length === 0) {
      return {
        status: { id: feed.id, title: feed.title, ok: false, count: 0, error: 'В ленте нет материалов' },
        articles: [],
      }
    }
    return {
      status: { id: feed.id, title: feed.title, ok: true, count: articles.length },
      articles,
    }
  } catch (error) {
    const message = error instanceof Error && error.name === 'AbortError' ? 'Таймаут' : 'Источник не ответил'
    return {
      status: { id: feed.id, title: feed.title, ok: false, count: 0, error: message },
      articles: [],
    }
  } finally {
    clearTimeout(timer)
  }
}

async function loadNews(): Promise<NewsResponse> {
  const results = await Promise.all(FEEDS.map(loadFeed))
  const sources = results.map((result) => result.status)
  const seen = new Set<string>()
  const articles: NewsArticle[] = []
  for (const result of results) {
    for (const article of result.articles) {
      if (seen.has(article.id)) continue
      seen.add(article.id)
      articles.push(article)
    }
  }
  const ok = articles.length > 0
  return {
    ok,
    fetchedAt: new Date().toISOString(),
    fromCache: false,
    sources,
    articles,
    error: ok ? undefined : 'Все источники новостей недоступны. Выдуманные материалы не подставляются.',
  }
}

app.get('/api/health', (_request, response) => {
  response.json({ ok: true })
})

app.get('/api/news', async (request, response) => {
  const refresh = request.query.refresh === '1'
  if (!refresh && cache && Date.now() - cache.at < TTL_MS) {
    response.json({ ...cache.body, fromCache: true })
    return
  }
  try {
    const body = await loadNews()
    if (body.ok) cache = { at: Date.now(), body }
    response.json(body)
  } catch {
    response.status(502).json({
      ok: false,
      fetchedAt: new Date().toISOString(),
      fromCache: false,
      sources: [],
      articles: [],
      error: 'Сервер лент не смог собрать ответ. Выдуманные новости не показываются.',
    } satisfies NewsResponse)
  }
})

if (process.argv.includes('--static')) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist')
  app.use(express.static(root))
  app.get(/^(?!\/api).*/, (_request, response) => {
    response.sendFile(path.join(root, 'index.html'))
  })
}

app.listen(PORT, '127.0.0.1', () => {
  console.log(`news api http://127.0.0.1:${PORT}`)
})
