import { FolioHead, FolioFoot } from './Folio'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api'
import { t } from '../i18n'
import { readHuntsCache, writeHuntsCache, fetchHunts, currentHuntsEpoch } from '../huntsCache'
import { startCompletionPolling as startCompletionPollingImpl } from '../completionPolling'

// 赛事时间展示：上游是 UTC，统一按东八区墙钟显示（服务端已换算，这里再兜一层旧快照）
import { fmtHuntDay as fmtDay } from '../huntTime'

function rangeText(h) {
  const start = fmtDay(h.startAt)
  if (!start) return t('hunts.dateUnknown')
  if (!h.endAt) return start + ' ' + t('hunts.startSuffix')
  return start + ' – ' + fmtDay(h.endAt)
}

function clockOf(ms) {
  const d = new Date(Number(ms) || Date.now())
  return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0')
}

// D1 存的是 UTC 的 'YYYY-MM-DD HH:MM:SS'
function timeAgo(s) {
  const t0 = Date.parse(String(s || '').replace(' ', 'T') + 'Z')
  if (!Number.isFinite(t0)) return ''
  const diff = Math.max(0, (Date.now() - t0) / 1000)
  if (diff < 60) return t('hunts.notif.justNow')
  if (diff < 3600) return t('hunts.notif.minutesAgo', { n: Math.floor(diff / 60) })
  if (diff < 86400) return t('hunts.notif.hoursAgo', { n: Math.floor(diff / 3600) })
  return t('hunts.notif.daysAgo', { n: Math.floor(diff / 86400) })
}

const STATUS_TONE = { running: 'running', ended: 'ended', upcoming: 'upcoming' }

const finished = h => h.completedBy?.some(person => person?.me === true)

export function HuntCard({ hunt, pending, onToggle }) {
  const [thumbFailed, setThumbFailed] = useState(false)
  const [completedExpanded, setCompletedExpanded] = useState(false)
  const hasThumb = hunt.thumb && !thumbFailed
  const status = STATUS_TONE[hunt.status] || ''
  const statusLabel = status ? t('hunts.status.' + status) : t('hunts.longTerm')
  const [expanded, setExpanded] = useState(false)
  const shown = expanded ? hunt.interested : hunt.interested.slice(0, 5)
  const rest = hunt.interested.length - shown.length
  const allCompletedNames = Array.isArray(hunt.completedBy) ? hunt.completedBy : []
  const completedNames = completedExpanded ? allCompletedNames : allCompletedNames.slice(0, 4)
  const completedNamesText = allCompletedNames.map((person) => person.name).filter(Boolean).join('、')
  // 完赛与参赛意向是独立状态。
  const selfFinished = finished(hunt)

  return (
    <article id={'hunt-' + hunt.id} className={'hunt' + (hunt.mine ? ' hunt--mine' : '') + (selfFinished ? ' hunt--done' : '') + (hunt.missing ? ' hunt--missing' : '')}>
      <header className={hasThumb ? 'hunt-cover' : 'hunt-thumb-fallback'}>
        {hasThumb && (
          <a className="hunt-thumb" href={hunt.url} target="_blank" rel="noreferrer" tabIndex={-1} aria-hidden="true">
            <img src={hunt.thumb} alt="" loading="lazy" decoding="async" onError={() => setThumbFailed(true)} />
          </a>
        )}
        <span className={'hunt-badge' + (status ? ' hunt-badge--' + status : '')}>{statusLabel}</span>
        {selfFinished && <span className="clear-seal">{t('hunts.cleared')}</span>}
      </header>

      <div className="hunt-body">
        <div className="hunt-meta">
          {!hunt.missing && <span>{hunt.type === 'long_term' ? t('hunts.longTerm') : t('hunts.regular')}</span>}
          {hunt.rating > 0 && <span>★ {hunt.rating.toFixed(1)}</span>}
          {hunt.lang === 'zh-CN' && <span>中文</span>}
          {hunt.external && <span>EXTERNAL</span>}
        </div>

        <h3 className="hunt-title">
          <a href={hunt.url} target="_blank" rel="noreferrer">{hunt.title}</a>
        </h3>
        <p className="hunt-date">{rangeText(hunt)}</p>
        {hunt.missing && <p className="hunt-note">{t('hunts.missing')}</p>}
        {hunt.summary && (hunt.summary.length > 44
          ? <details className="hunt-description"><summary>{t('hunts.details')}</summary><p className="hunt-summary">{hunt.summary}</p></details>
          : <p className="hunt-summary">{hunt.summary}</p>)}
        {hunt.tags.length > 0 && (
          <div className="hunt-tags">{hunt.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>
        )}

        <div className="hunt-people">
          {hunt.interested.length === 0 && <span className="hunt-nobody">{t('hunts.nobodyYet')}</span>}
          {hunt.interested.length > 0 && <span className="hunt-people__label">{t('hunts.interestedLabel')}</span>}
          {shown.map((p, i) => (
            <span key={i} className={'hunt-person' + (p.me ? ' hunt-person--me' : '')}>
              {p.me ? t('hunts.me') : p.name}
            </span>
          ))}
          {hunt.interested.length > 5 && <button className="hunt-person hunt-completed__toggle" type="button"
            aria-expanded={expanded} aria-label={expanded ? t('hunts.completedCollapse') : t('hunts.expandInterested',{n:rest})}
            onClick={() => setExpanded(!expanded)}>
            {expanded ? t('hunts.completedCollapse') : t('hunts.more',{n:rest})}
          </button>}
        </div>
        {completedNames.length > 0 && (
          <p className="hunt-completed" title={t('hunts.completedBy', { names: completedNamesText })}>
            <span className="hunt-completed__label">{t('hunts.completedLabel')}</span>
            {completedNames.map((person) => (
              <span className="hunt-person hunt-person--finished" key={person.name}>
                {person.name}
              </span>
            ))}
            {allCompletedNames.length > 4 && (
              <button
                type="button"
                className="hunt-person hunt-person--more hunt-completed__toggle"
                aria-expanded={completedExpanded}
                aria-label={completedExpanded
                  ? t('hunts.completedCollapse')
                  : t('hunts.completedExpand', { n: allCompletedNames.length - 4 })}
                onClick={() => setCompletedExpanded((expanded) => !expanded)}
              >
                {completedExpanded ? t('hunts.completedCollapse') : t('hunts.more', { n: allCompletedNames.length - 4 })}
              </button>
            )}
          </p>
        )}

        <div className="hunt-seals">
        <button
          type="button"
          title={hunt.mine ? t('hunts.marked') : t('hunts.mark')}
          aria-busy={pending}
          className={'hunt-toggle' + (hunt.mine ? ' on' : '')}
          aria-pressed={hunt.mine}
          disabled={pending}
          onClick={() => onToggle(hunt)}
        >
          <span>{pending ? t('hunts.marking') : hunt.mine ? t('hunts.marked') : t('hunts.mark')}</span>
        </button>
        </div>
      </div>
    </article>
  )
}

const EMPTY = { list: [], mineCount: 0, updatedAt: 0, total: 0 }

export function markAllHuntNotificationsRead() {
  return api('/notifications/read', { method: 'POST', body: {} })
}

export function normalizeHuntsResponse(d) {
  return {
    list: d.list || [],
    mineCount: d.mineCount || 0,
    updatedAt: d.updatedAt || 0,
    total: d.total || 0,
    completionsPending: d.completionsPending === true
  }
}

export function applyHuntsResponse(d, commit, setCompletionsPending) {
  const next = normalizeHuntsResponse(d)
  commit(next)
  setCompletionsPending(next.completionsPending)
  return next
}

export function startCompletionPolling({ userId, ...options }) {
  if (!userId) return () => {}
  return startCompletionPollingImpl({ baseDelayMs: 1000, ...options })
}

// 只改动一张卡的标记状态，mineCount 由列表重算，避免并发点击时计数漂移
function withMine(data, huntId, mine, myName) {
  const list = data.list.map((h) => {
    if (h.id !== huntId) return h
    const others = h.interested.filter((p) => !p.me)
    return { ...h, mine, interested: mine ? others.concat({ name: myName, me: true }) : others }
  })
  return { ...data, list, mineCount: list.filter((h) => h.mine).length }
}

export default function HuntsView({ user, onNotifRead }) {
  const userId = user && user.id
  // 命中预加载缓存时首帧就有内容，loading 只留给真正没数据的首次访问
  const [data, setData] = useState(() => readHuntsCache(userId) || EMPTY)
  const [loading, setLoading] = useState(() => !readHuntsCache(userId))
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('all')
  const [q, setQ] = useState('')
  const [pending, setPending] = useState(() => new Set())
  const [busy, setBusy] = useState(false)
  const [notifs, setNotifs] = useState([])
  const [notifUnread, setNotifUnread] = useState(0)
  const [feedSource, setFeedSource] = useState('')
  const [completionsPending, setCompletionsPending] = useState(() => !!readHuntsCache(userId)?.completionsPending)
  const dataRef = useRef(data)
  /* 账号代次 + 请求序号：换账号或连点「刷新」时，只有最新一次请求的响应能落地。
     否则慢的旧响应/上一个账号的响应会覆盖更新后的列表（审计「赛事请求旧响应覆盖新数据」）。 */
  const genRef = useRef(0)
  const seqRef = useRef(0)
  const userIdRef = useRef(userId)

  const myName = (user && (user.nickname || user.username)) || t('hunts.me')

  const commit = (next) => {
    dataRef.current = next
    setData(next)
    writeHuntsCache(userId, next)
  }

  /* 换账号：先把上一个账号的列表与动态清掉，再用当前账号自己的缓存占位 */
  useEffect(() => {
    genRef.current += 1
    seqRef.current += 1
    userIdRef.current = userId
    const cached = userId ? readHuntsCache(userId) : null
    const next = cached || EMPTY
    dataRef.current = next
    setData(next)
    setLoading(!cached)
    setBusy(false)
    setError('')
    setNotifs([])
    setNotifUnread(0)
    setCompletionsPending(!!cached?.completionsPending)
  }, [userId])

  const load = useCallback(async (force) => {
    if (!userId) return
    const seq = ++seqRef.current
    const gen = genRef.current
    const ep = currentHuntsEpoch()
    if (force || !dataRef.current.list.length) setBusy(true)
    setError('')
    try {
      const d = await fetchHunts(userId, force)
      // null = 身份已切换/登出；seq 落后 = 已被更新的一次请求取代：都不许覆盖当前数据
      if (!d || seq !== seqRef.current || gen !== genRef.current || ep !== currentHuntsEpoch() || userId !== userIdRef.current) return
      applyHuntsResponse(d, commit, setCompletionsPending)
      setFeedSource(d.source || '')
    } catch (err) {
      if (seq === seqRef.current && gen === genRef.current) setError(err.message || t('hunts.loadFailed'))
    } finally {
      if (seq === seqRef.current && gen === genRef.current) {
        setLoading(false)
        setBusy(false)
      }
    }
  }, [userId])

  useEffect(() => { load(false) }, [load])

  // Worker 在 /hunts 中标记 pending 时，通过轻量端点短轮询快照；缓存完成或进入退避后停止。
  // Worker 只在 profile 请求成功后才清 pending；provider 故障继续展示 stale 数据但不高频重试。
  useEffect(() => {
    if (!userId || !completionsPending) return
    const gen = genRef.current
    return startCompletionPolling({
      userId,
      isCurrent: () => gen === genRef.current && userId === userIdRef.current,
      request: () => api('/hunts/completions'),
      onResult: (result) => {
        const byHunt = result.byHunt && typeof result.byHunt === 'object' ? result.byHunt : {}
        const base = dataRef.current
        commit({
          ...base,
          list: base.list.map((hunt) => ({
            ...hunt,
            completedBy: byHunt['id:' + hunt.id] || byHunt['slug:' + String(hunt.slug || '').toLowerCase()] || []
          })),
          completionsPending: result.pending === true
        })
        if (result.pending !== true) setCompletionsPending(false)
      },
      onError: () => setCompletionsPending(false)
    })
  }, [userId, completionsPending])

  // 动态：别人标记了我已标记的 hunt
  useEffect(() => {
    if (!userId) return
    const gen = genRef.current
    let alive = true
    api('/notifications')
      .then((d) => {
        if (!alive || gen !== genRef.current || userId !== userIdRef.current) return
        setNotifs(d.list || [])
        setNotifUnread(d.unread || 0)
      })
      .catch(() => {})
    return () => { alive = false }
  }, [userId])

  const markAllRead = async () => {
    try {
      await markAllHuntNotificationsRead()
      setNotifs((old) => old.map((n) => ({ ...n, read_at: n.read_at || 'read' })))
      setNotifUnread(0)
      if (onNotifRead) onNotifRead()
    } catch (err) {
      setError(err.message)
    }
  }

  // 点动态跳到对应卡片：先复位筛选与搜索，等重渲染后再滚动
  const focusHunt = (huntId) => {
    setFilter('all')
    setQ('')
    setTimeout(() => {
      const el = document.getElementById('hunt-' + huntId)
      if (!el) return
      el.scrollIntoView({ block: 'center' })
      el.classList.add('hunt--flash')
      setTimeout(() => el.classList.remove('hunt--flash'), 1400)
    }, 90)
  }

  const toggle = async (hunt) => {
    if (pending.has(hunt.id)) return
    const gen = genRef.current
    const uid = userId
    const next = !hunt.mine
    setPending((old) => new Set(old).add(hunt.id))
    setError('')
    // 先改本地状态，请求失败只回滚这一张卡
    commit(withMine(dataRef.current, hunt.id, next, myName))
    try {
      await api('/hunts/interest', { method: 'POST', body: { hunt_id: hunt.id, interested: next } })
    } catch (err) {
      // 期间换了账号：不回滚、不报错，那个卡片的本地状态已经不属于当前列表
      if (gen !== genRef.current || uid !== userIdRef.current) return
      commit(withMine(dataRef.current, hunt.id, !next, myName))
      setError(err.message)
    } finally {
      if (gen === genRef.current) {
        setPending((old) => { const s = new Set(old); s.delete(hunt.id); return s })
      }
    }
  }

  const filtered = useMemo(() => {
    const key = q.trim().toLowerCase()
    return data.list.filter(h => {
      if (filter === 'done' && !finished(h)) return false
      if (filter === 'running' && h.status !== 'running') return false
      if (filter === 'mine' && !h.mine) return false
      if (filter === 'open' && h.status === 'ended') return false
      if (!key) return true
      return (
        h.title.toLowerCase().includes(key) ||
        h.summary.toLowerCase().includes(key) ||
        h.tags.some((tag) => String(tag).toLowerCase().includes(key)) ||
        h.authors.some((name) => String(name).toLowerCase().includes(key))
      )
    })
  }, [data.list, filter, q])

  const peopleCount = useMemo(() => {
    const names = new Set()
    for (const h of data.list) for (const p of h.interested) names.add(p.name)
    return names.size
  }, [data.list])

  const filters = [
    { key: 'all', label: t('hunts.filterAll'), n: data.list.length },
    { key: 'mine', label: t('hunts.filterMine'), n: data.mineCount },
    { key: 'open', label: t('hunts.filterOpen'), n: data.list.filter((h) => h.status !== 'ended').length },
    { key: 'running', label: t('hunts.status.running'), n: data.list.filter(h => h.status === 'running').length },
    { key: 'done', label: t('hunts.filterDone'), n: data.list.filter(finished).length }
  ]

  return (
    <main className="folio races">
      <FolioHead section="hunts" image="scope">
        <dl className="scoreboard">
          {[[t('folio.events'), data.total], [t('folio.marked'), data.mineCount], [t('folio.participants'), peopleCount]].map(([key, n]) =>
            <div key={key}><dt>{key}</dt><dd>{loading || (!data.updatedAt && error) ? '—' : n}</dd></div>)}
        </dl>
      </FolioHead>

      <section className="hunt-board">
        <p className="hunt-summary-line">
          {data.updatedAt > 0 && <span className="hunt-updated">{t('hunts.updatedAt', { time: clockOf(data.updatedAt) })}</span>}
          {completionsPending && <span className="hunt-completions-pending">{t('hunts.completionPending')}</span>}
          {feedSource === 'stale-timeout' && <span className="hunt-slow">{t('hunts.refreshSlow')}</span>}
        </p>

        {notifs.length > 0 && (
          <section className="notif" aria-live="polite">
            <div className="notif-head">
              <span className="notif-kicker">{t('hunts.notif.title')}</span>
              {notifUnread > 0 && <span className="notif-count">{t('hunts.notif.unread', { n: notifUnread })}</span>}
              {notifUnread > 0 && (
                <button type="button" className="mini-btn notif-read" onClick={markAllRead}>{t('hunts.notif.markAllRead')}</button>
              )}
            </div>
            <ul className="notif-list">
              {notifs.slice(0, 4).map((n) => (
                <li key={n.id} className={'notif-item' + (n.read_at ? '' : ' notif-item--new')}>
                  <button type="button" onClick={() => focusHunt(n.hunt_id)}>
                    <span className="notif-text">{t('hunts.notif.body', { name: n.actor_name, hunt: n.hunt_title })}</span>
                    <span className="notif-time">{timeAgo(n.created_at)}</span>
                  </button>
                </li>
              ))}
            </ul>
            {notifs.length > 4 && <p className="notif-more">{t('hunts.notif.more', { n: notifs.length - 4 })}</p>}
          </section>
        )}

        <div className="hunt-bar">
          <input
            className="hunt-search"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t('hunts.searchPlaceholder')}
            aria-label={t('hunts.searchPlaceholder')}
          />
          <div className="hunt-filters">
            {filters.map((f) => (
              <button
                key={f.key}
                type="button"
                data-filter={f.key} className={'hunt-filter' + (filter === f.key ? ' on' : '')}
                onClick={() => setFilter(f.key)}
                aria-pressed={filter === f.key}
              >
                {f.label} <b>{f.n}</b>
              </button>
            ))}
          </div>
          <button type="button" className="mini-btn" onClick={() => load(true)} disabled={busy}>
            {busy ? t('hunts.loading') : t('hunts.refresh')}
          </button>
        </div>

        {error && <p className="auth-msg" role="alert">{error}</p>}

        {loading && <p className="panel-empty">{t('hunts.loading')}</p>}

        {!loading && !data.list.length && <div className="no-feed">
          <p>{t('folio.noFeed')}</p><Link to="/#projects">{t('folio.club')} →</Link>
        </div>}
        {!loading && data.list.length > 0 && filtered.length === 0 && (
          <p className="panel-empty">{filter === 'mine' && !q ? t('hunts.emptyMine') : t('hunts.empty')}</p>
        )}

        <div className="hunt-grid">
          {filtered.map((hunt) => (
            <HuntCard key={hunt.id} hunt={hunt} pending={pending.has(hunt.id)} onToggle={toggle} />
          ))}
        </div>
      </section>
      <FolioFoot />
    </main>
  )
}
