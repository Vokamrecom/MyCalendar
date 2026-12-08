import { XMLParser } from 'fast-xml-parser'
import { tagsFor } from './classify'
import type { InterestId } from './interests'
import type { NewsArticle } from '../types'

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  textNodeName: '#text',
  trimValues: true,
  isArray: (name) => name === 'item' || name === 'entry' || name === 'link',
})

export function stripHtml(value: string): string {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim()
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  return value as Record<string, unknown>
}

function textOf(value: unknown): string {
  if (typeof value === 'string' || typeof value === 'number') return String(value)
  if (Array.isArray(value)) return textOf(value[0])
  const record = asRecord(value)
  if (!record) return ''
  if (typeof record['#text'] === 'string') return record['#text']
  if (typeof record['@_href'] === 'string') return record['@_href']
  return ''
}

function linkOf(value: unknown): string {
  const list = Array.isArray(value) ? value : [value]
  for (const item of list) {
    const record = asRecord(item)
    const href = record?.['@_href']
    const rel = record?.['@_rel']
    if (typeof href === 'string' && href.startsWith('http') && (rel == null || rel === 'alternate')) {
      return href
    }
  }
  for (const item of list) {
    const href = textOf(item).trim()
    if (href.startsWith('http')) return href
  }
  return ''
}

function publishedOf(record: Record<string, unknown>): string | null {
  const raw =
    textOf(record.pubDate) ||
    textOf(record.published) ||
    textOf(record.updated) ||
    textOf(record['dc:date'])
  if (!raw) return null
  const time = new Date(raw).getTime()
  if (Number.isNaN(time)) return null
  return new Date(time).toISOString()
}

function itemsOf(parsed: Record<string, unknown>): Record<string, unknown>[] {
  const rss = asRecord(parsed.rss)
  const channel = rss ? asRecord(rss.channel) : null
  const atom = asRecord(parsed.feed)
  const raw = channel?.item ?? atom?.entry ?? []
  const list = Array.isArray(raw) ? raw : [raw]
  return list.filter((item): item is Record<string, unknown> => Boolean(asRecord(item)))
}

export function parseFeed(xml: string, sourceId: string, source: string, category: InterestId, limit = 12): NewsArticle[] {
  const parsed = parser.parse(xml) as Record<string, unknown>
  const articles: NewsArticle[] = []
  const seen = new Set<string>()
  for (const item of itemsOf(parsed)) {
    const title = stripHtml(textOf(item.title))
    const url = linkOf(item.link) || linkOf(item.guid) || linkOf(item.id)
    if (!title || !url.startsWith('http') || seen.has(url)) continue
    seen.add(url)
    const summarySource = textOf(item.description) || textOf(item.summary) || textOf(item['content:encoded'])
    const summary = stripHtml(summarySource).slice(0, 240)
    articles.push({
      id: url,
      title,
      url,
      source,
      sourceId,
      tags: tagsFor(`${title} ${summary}`, category),
      publishedAt: publishedOf(item),
      summary,
    })
    if (articles.length >= limit) break
  }
  return articles
}
