import { useEffect, useMemo, useRef, useState } from 'react'
import { formatPublished } from '../logic/dates'
import { interestLabel, type InterestId } from '../logic/interests'
import { feedbackCounts, rankArticles } from '../logic/rank'
import type { FeedbackValue, NewsResponse, RankedArticle } from '../types'

type Props = {
  interests: InterestId[]
  birthReady: boolean
  feedback: Record<string, FeedbackValue>
  notice: string | null
  onFeedback: (next: Record<string, FeedbackValue>) => void
  onReset: () => void
}

function topicLines(articles: RankedArticle[], feedback: Record<string, FeedbackValue>, mark: FeedbackValue) {
  const counts = new Map<InterestId, number>()
  for (const article of articles) {
    if (feedback[article.id] !== mark) continue
    for (const tag of article.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1)
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1])
}

export function NewsBoard({ interests, birthReady, feedback, notice, onFeedback, onReset }: Props) {
  const [data, setData] = useState<NewsResponse | null>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [networkError, setNetworkError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [shifts, setShifts] = useState<Record<string, number>>({})
  const previous = useRef<{ key: string; pos: Map<string, number> } | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    setStatus('loading')
    setNetworkError('')
    const refresh = reloadKey > 0 ? '?refresh=1' : ''
    fetch(`/api/news${refresh}`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error(`Сервер лент ответил ${response.status}`)
        return (await response.json()) as NewsResponse
      })
      .then((body) => {
        if (!active) return
        setData(body)
        setStatus('ready')
      })
      .catch((error: unknown) => {
        if (!active || (error instanceof DOMException && error.name === 'AbortError')) return
        const raw = error instanceof Error ? error.message : ''
        const friendly = /failed to fetch|networkerror|load failed/i.test(raw)
          ? 'Сервер лент не ответил.'
          : raw || 'Сервер лент не ответил.'
        setNetworkError(friendly)
        setStatus('error')
      })
    return () => {
      active = false
      controller.abort()
    }
  }, [reloadKey])

  const ranked = useMemo(
    () => rankArticles(data?.articles ?? [], interests, feedback),
    [data, interests, feedback],
  )

  useEffect(() => {
    const positions = new Map(ranked.map((article) => [article.id, article.position]))
    const key = `${interests.join(',')}|${JSON.stringify(feedback)}|${data?.fetchedAt ?? ''}`
    if (previous.current && previous.current.key !== key && previous.current.pos.size > 0) {
      const next: Record<string, number> = {}
      for (const [id, position] of positions) {
        const was = previous.current.pos.get(id)
        if (was != null && was !== position) next[id] = was - position
      }
      setShifts(next)
    }
    previous.current = { key, pos: positions }
  }, [ranked, interests, feedback, data?.fetchedAt])

  const counts = feedbackCounts(feedback)
  const failed = data?.sources.filter((source) => !source.ok) ?? []
  const visible = ranked.filter((article, index) => index < 18 || feedback[article.id])
  const raised = topicLines(ranked, feedback, 'up')
  const lowered = topicLines(ranked, feedback, 'down')

  function mark(articleId: string, value: FeedbackValue) {
    const next = { ...feedback }
    if (next[articleId] === value) delete next[articleId]
    else next[articleId] = value
    onFeedback(next)
  }

  return (
    <section className="tile tile-news" aria-labelledby="news-title">
      <p className="kicker">Новости</p>
      <div className="tile-head">
        <h2 id="news-title">Подборка из открытых лент</h2>
        <button type="button" className="btn" onClick={() => setReloadKey((value) => value + 1)}>
          Обновить
        </button>
      </div>
      <p className="news-banner">
        Заголовки, источники и ссылки приходят из живых лент. Страница не дописывает новости и не
        подменяет их сгенерированным текстом.
      </p>

      <div className="influence" aria-live="polite">
        <h3>Что влияет на порядок</h3>
        <ul>
          <li>
            Интересы профиля:{' '}
            {interests.length > 0 ? interests.map(interestLabel).join(', ') : 'не выбраны, тематический вес выключен'}.
          </li>
          <li>
            Адаптация: {counts.up} «интересно», {counts.down} «не интересно».
            {raised.length > 0
              ? ` Подняты темы: ${raised.map(([id, count]) => `${interestLabel(id)} (${count})`).join(', ')}.`
              : ''}
            {lowered.length > 0
              ? ` Опущены темы: ${lowered.map(([id, count]) => `${interestLabel(id)} (${count})`).join(', ')}.`
              : ''}
          </li>
          <li>Свежесть публикации: материалы последних часов идут выше при прочих равных.</li>
          <li>
            {birthReady
              ? 'Дата рождения проверена. Возраст и знак зодиака на порядок ленты не влияют.'
              : 'Дата рождения пустая или не прошла проверку. На порядок ленты она и так не влияет.'}
            {' '}Привычки, карта и кубик в расчёте не участвуют.
          </li>
        </ul>
        <button type="button" className="btn" onClick={onReset} disabled={counts.up + counts.down === 0}>
          Сбросить адаптацию
        </button>
        {notice ? <p className="message accent">{notice}</p> : null}
      </div>

      {status === 'loading' ? (
        <div className="skeleton-stack" aria-live="polite">
          <p>Загружаем ленты источников…</p>
          <span className="skeleton" />
          <span className="skeleton short" />
          <span className="skeleton" />
          <span className="skeleton short" />
        </div>
      ) : null}

      {status === 'error' ? (
        <div className="empty error-box" role="alert">
          <p>Источник новостей недоступен. {networkError}</p>
          <p>Выдуманные заголовки вместо ленты не показываются.</p>
          <button type="button" className="btn primary" onClick={() => setReloadKey((value) => value + 1)}>
            Повторить
          </button>
        </div>
      ) : null}

      {status === 'ready' && data && !data.ok ? (
        <div className="empty error-box" role="alert">
          <p>{data.error ?? 'Источники новостей недоступны.'}</p>
          <ul className="source-fails">
            {data.sources.map((source) => (
              <li key={source.id}>
                {source.title}: {source.error ?? 'нет ответа'}
              </li>
            ))}
          </ul>
          <button type="button" className="btn primary" onClick={() => setReloadKey((value) => value + 1)}>
            Повторить
          </button>
        </div>
      ) : null}

      {status === 'ready' && data?.ok ? (
        <>
          {failed.length > 0 ? (
            <p className="message warn">
              Часть источников недоступна: {failed.map((source) => `${source.title} (${source.error})`).join(', ')}.
              Остальные материалы настоящие.
            </p>
          ) : (
            <p className="fine">
              Все выбранные источники ответили
              {data.fromCache ? ', показан сохранённый на 10 минут ответ сервера' : ''}.
            </p>
          )}
          <ul className="source-pills">
            {data.sources.map((source) => (
              <li key={source.id} className={source.ok ? 'ok' : 'bad'}>
                {source.title}
                {source.ok ? ` · ${source.count}` : ' · нет'}
              </li>
            ))}
          </ul>
          {visible.length === 0 ? (
            <p className="empty">Источники ответили, но пригодных материалов в лентах не оказалось.</p>
          ) : (
            <ol className="articles">
              {visible.map((article) => {
                const shift = shifts[article.id] ?? 0
                const sunk = article.position > 18
                return (
                  <li key={article.id} className={sunk ? 'article sunk' : 'article'}>
                    <div className="article-top">
                      <span className="position">{article.position}</span>
                      <a href={article.url} target="_blank" rel="noreferrer">
                        {article.title}
                      </a>
                      {shift !== 0 ? (
                        <span className={shift > 0 ? 'shift up' : 'shift down'}>
                          {shift > 0 ? `↑${shift}` : `↓${Math.abs(shift)}`}
                        </span>
                      ) : null}
                    </div>
                    <p className="meta">
                      <span className="source">{article.source}</span>
                      <span>{formatPublished(article.publishedAt)}</span>
                      <span>{article.tags.map(interestLabel).join(', ')}</span>
                    </p>
                    {article.summary ? <p className="summary">{article.summary}</p> : null}
                    <div className="article-actions">
                      <button
                        type="button"
                        className="btn up"
                        aria-pressed={feedback[article.id] === 'up'}
                        onClick={() => mark(article.id, 'up')}
                      >
                        Интересно
                      </button>
                      <button
                        type="button"
                        className="btn down"
                        aria-pressed={feedback[article.id] === 'down'}
                        onClick={() => mark(article.id, 'down')}
                      >
                        Не интересно
                      </button>
                    </div>
                    <details>
                      <summary>Почему материал на {article.position} месте</summary>
                      <ul className="factors">
                        {article.factors.map((factor) => (
                          <li key={factor.label}>
                            <span className={factor.delta > 0 ? 'delta pos' : factor.delta < 0 ? 'delta neg' : 'delta'}>
                              {factor.delta > 0 ? `+${factor.delta}` : factor.delta}
                            </span>
                            {factor.label}
                          </li>
                        ))}
                      </ul>
                    </details>
                  </li>
                )
              })}
            </ol>
          )}
        </>
      ) : null}
    </section>
  )
}
