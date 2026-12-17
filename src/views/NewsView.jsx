import { Byline, FolioHead, FolioFoot } from './Folio'
import { Star } from '../club/Marks'
import { Print } from '../club/Prints'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api from '../api'
import { t } from '../i18n'
import { fmtDateTime } from '../time'
import NewsContent from './NewsContent'

function ArticleCard({ article }) {
  return (
    <article className={article.coverUrl ? 'news-card news-card--cover' : 'news-card'}>
      {article.coverUrl && (
        <Link className="news-card-cover" to={'/news/' + article.id} aria-label={article.title} tabIndex={-1}>
          <img src={article.coverUrl} alt="" loading="lazy" decoding="async" />
        </Link>
      )}
      <div className="news-card-body">
        <div className="news-card-meta"><span>{article.author_name || t('news.author')}</span><time>{fmtDateTime(article.published_at)}</time></div>
        <h2 className="news-card-title"><Link to={'/news/' + article.id}>{article.title}</Link></h2>
        {article.summary && <p className="news-card-summary">{article.summary}</p>}
        {article.excerpt && <div className="news-card-excerpt"><NewsContent value={article.excerpt} /></div>}
        <Link className="news-read-more" to={'/news/' + article.id}>{t('news.readMore')} <span aria-hidden="true">→</span></Link>
      </div>
    </article>
  )
}

export default function NewsView() {
  const { id } = useParams()
  const [list, setList] = useState([])
  const [article, setArticle] = useState(null)
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let alive = true
    setLoading(true)
    setError('')
    if (id) {
      setArticle(null)
      api('/news/' + encodeURIComponent(id))
        .then((d) => { if (alive) setArticle(d.article || null) })
        .catch((err) => { if (alive) setError(err.message) })
        .finally(() => { if (alive) setLoading(false) })
    } else {
      api('/news?page=' + page)
        .then((d) => { if (alive) { setList(d.list || []); setTotal(d.total || 0) } })
        .catch((err) => { if (alive) setError(err.message) })
        .finally(() => { if (alive) setLoading(false) })
    }
    return () => { alive = false }
  }, [id, page, attempt])

  return (
    <main className="folio press">
      {!id ? <FolioHead section="news" image="paper">
        <Byline>{t('folio.pitch')}</Byline>
        <p>{t('news.reviewNotice')}</p>
        <Link className="print-link" to="/member/news">{t('news.memberSubmit')} ↗</Link>
      </FolioHead> : <div className="article-nav">
        <Link to="/news">← {t('news.back')}</Link><span>03　/　{t('news.detailTitle')}</span>
      </div>}

      {error && <div className="auth-msg news-message" role="alert">{error}
        <button className="mini-btn" onClick={() => setAttempt(n => n + 1)}>{t('club.retry')}</button>
      </div>}
      {loading && <div className="news-grid" aria-label={t('news.loading')}>{[1, 2, 3].map((x) => <div className="news-skeleton" key={x} />)}</div>}

      {id && !loading && article && (
        <article className="news-article">
          <div className="news-card-meta"><span>{article.author_name || t('news.author')}</span><time>{fmtDateTime(article.published_at)}</time></div>
          <h1 className="news-article-title">{article.title}</h1>
          {article.summary && <p className="news-article-summary">{article.summary}</p>}
          {article.coverUrl && <img className="news-article-cover" src={article.coverUrl} alt="" decoding="async" />}
          <NewsContent value={article.content} />
          <div className="article-end"><Star/></div>
        </article>
      )}
      {id && !loading && !article && !error && <p className="news-empty">{t('news.notFound')}</p>}

      {!id && !loading && !error && list.length === 0 && (
        <p className="press-empty">{t('folio.noPosts')}</p>
      )}
      {!id && !loading && list.length > 0 && <>
        <Byline>{t('folio.published')}</Byline>
        <div className="news-grid">{list.map((item, i) => <div className="news-item" key={item.id}><span className="news-index">{String((page - 1) * 20 + i + 1).padStart(2, '0')}</span><ArticleCard article={item} /></div>)}</div>
        <div className="news-pagination">
          <span>{t('news.total', { n: total })}</span>
          <div className="btn-row">
            <button className="mini-btn" disabled={page <= 1} onClick={() => { setPage((p) => Math.max(1, p - 1)); window.scrollTo(0, 0) }}>{t('news.previous')}</button>
            <span className="news-page-count">{page}</span>
            <button className="mini-btn" disabled={page * 20 >= total} onClick={() => { setPage((p) => p + 1); window.scrollTo(0, 0) }}>{t('news.next')}</button>
          </div>
        </div>
      </>}
      {!id && page === 1 && <section className="notebook">
        <header><h2>{t('folio.dispatch')}</h2><Link to="/#projects">{t('folio.club')} →</Link></header>
        <div>{t('folio.notes').map((note,i) => <article key={note.date}>
          <Print index={i}/>
          <Byline>{note.date}</Byline>
          <h3>{note.title}</h3><p>{note.text}</p>
        </article>)}</div>
      </section>}
      <FolioFoot />
    </main>
  )
}
