import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { t } from './i18n'

// 版头和版画取自同一张定稿，坐标以原稿像素为单位。
function Plate({ box, label }) {
  return <svg viewBox={box} role="img" aria-label={label} overflow="hidden">
    <image href="/images/edition.webp" width="1585" height="992" />
  </svg>
}

function Jump({ id, children }) {
  const { hash } = useLocation()
  return <Link to={'/#' + id} aria-current={hash === '#' + id ? 'location' : undefined}>{children}</Link>
}

export function EditionHeader({ user, staff, ready, notifUnread }) {
  const { pathname, hash, key } = useLocation()
  useEffect(() => {
    const section = hash && document.getElementById(hash.slice(1))
    const column = section && section.querySelector('.chapter h2')
    const page = pathname === '/member/news' ? 'compose' : pathname.split('/')[1]
    const heading = column?.textContent || t('folio')[page]?.title
    document.title = heading ? heading + ' · ' + t('site.name') : t('site.name')
    if (!section) {
      window.scrollTo({ top: 0, behavior: 'instant' })
      return
    }
    section.querySelector('h2, .nameplate')?.focus({ preventScroll: true })
    section.scrollIntoView({ block: 'start' })
  }, [pathname, hash, key])

  function skipNavigation() {
    const target = document.querySelector('main h1') || document.querySelector('main')
    if (!target) return
    target.tabIndex = -1
    target.focus({ preventScroll: true })
    target.scrollIntoView({ block: 'start' })
  }
  return <header id="top" className="edition">
    <button type="button" className="skip-navigation" onClick={skipNavigation}>{t('nav.skip')}</button>
    <Link to="/" className="nameplate">
      <span>{t('site.name')}<small>PUZZLE HUNT CLUB</small></span>
      <Plate box="488 1 570 118" label="CAAR 首页" />
      <span><small>VOL. 01　/　NO. 01</small>解谜特刊 <em className="comet" aria-hidden="true" /></span>
    </Link>
    <nav aria-label="主导航">
      <Jump id="about">{t('nav.about')}</Jump>
      <NavLink to="/news">{t('nav.news')}</NavLink>
      {['projects','members','faq'].map(id => <Jump key={id} id={id}>{t('nav.' + id)}</Jump>)}
      <NavLink to="/hunts">{t('nav.hunts')}{user && notifUnread > 0 && <sup aria-label={t('hunts.notif.badgeLabel')}>{notifUnread}</sup>}</NavLink>
      <div className={ready ? undefined : 'nav-pending'}>{!ready ? <span aria-hidden="true">{t('nav.login')}</span> : user ? <>
        <NavLink to="/member">{t('nav.memberPanel')}</NavLink>
        {staff && <NavLink to="/admin">{t('nav.adminPanel')}</NavLink>}
        <NavLink to="/account">{t('nav.account')}</NavLink>
      </> : <Link to="/login" aria-current={['/login', '/register'].includes(pathname) ? 'location' : undefined}>{t('nav.login')}</Link>}</div>
    </nav>
  </header>
}

function Column({ id, children }) {
  const s = t('sections.' + id)
  return <section id={id} className="column">
    <header className="chapter">
      <div><small>{s.no}　/　{s.en}</small><h2 tabIndex={-1}>{s.title}</h2></div>
      <span className="ornament" aria-hidden="true" />
    </header>{children}
    {(id === 'members' || id === 'projects') &&
      <div className="chapter-return"><Jump id="top">{t('folio.top')} ↑</Jump></div>}
  </section>
}

// 按未压缩的栏高分档。只收紧版面留白，不裁切超长内容。
function usePageFit() {
  const root = useRef(null)
  useLayoutEffect(() => {
    const paper = root.current
    const masthead = document.querySelector('.edition')
    const cover = paper.querySelector('.cover-page')
    const sections = [cover, ...paper.querySelectorAll('.column:not(#projects)')]
    let frame
    function fit() {
      const height = document.documentElement.clientHeight
      const head = masthead.offsetHeight
      for (const el of sections) el.removeAttribute('data-fit')
      const sizes = sections.map(el => el.offsetHeight + (el === cover ? head : 0))
      cover.style.setProperty('--masthead', head + 'px')
      sections.forEach((el, i) => {
        const ratio = sizes[i] / height
        if (el === cover || (ratio >= .5 && ratio <= 1.5)) el.dataset.fit = ratio > 1 ? 'tight' : 'page'
      })
      const overflow = sections.filter(el => el.dataset.fit === 'tight' &&
        el.offsetHeight + (el === cover ? head : 0) > height + 1)
      for (const el of overflow) el.dataset.fit = 'compact'
    }
    function schedule() {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(fit)
    }
    fit()
    window.addEventListener('resize', schedule)
    document.fonts.addEventListener('loadingdone', schedule)
    paper.addEventListener('toggle', schedule, true)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', schedule)
      document.fonts.removeEventListener('loadingdone', schedule)
      paper.removeEventListener('toggle', schedule, true)
    }
  }, [])
  return root
}

function MatchBook() {
  const events = t('projects')
  const [selected, select] = useState(0)
  const current = events[selected]
  return <>
    <p>{t('recordsNote')}</p>
    <div className="match-index">
      {events.map((event, i) =>
        <button key={event.title} type="button" aria-pressed={selected === i}
          onClick={() => select(i)} aria-controls="match-report">
          <small>{event.year}</small><strong>{event.title}</strong>
        </button>)}
    </div>
    <article id="match-report" aria-live="polite">
      <h3>{current.title}</h3>
      <small>{current.year}　/　{current.tag}</small>
      <p>{current.desc}</p>
    </article>
    <Link to="/hunts">{t('nav.hunts')} →</Link>
  </>
}

export function Home() {
  const paper = usePageFit()
  const contact = t('contact')
  const title = t('hero.title1')
  return <main className="gazette" ref={paper}>
    <div className="cover-page">
    <div className="front">
      <div>
        <small>本期封面　/　COVER STORY</small>
        <h1><span>{title.slice(0,3)}</span><br/>{title.slice(3)}</h1>
        <blockquote>
          <p>{t('hero.subtitle')}</p>
          <cite>{t('hero.credit')}</cite>
        </blockquote>
        <Jump id="contact">{t('hero.cta')}　↗</Jump>
      </div>
      <figure>
        <Plate box="655 184 885 565" label="黑猫沿不同方向走过悬空的阶梯，红线把门和钥匙连在一起" />
        <figcaption>图 01　/　不可能的楼梯 <i>FIG. 01</i></figcaption>
      </figure>
    </div>
    <div className="contents">{['about','projects','members'].map((id,i) =>
      <Jump key={id} id={id}><small>0{i+1} / <span className="ornament" aria-hidden="true" /></small><h2>{t('sections.'+id+'.title')}</h2>
        <p>{t('edition.leads')[i]} <span aria-hidden="true">→</span></p></Jump>)}</div>
    </div>
    <Column id="about">
      <div className="story">
        <div>{t('about.intro').map(p => <p key={p}>{p}</p>)}</div>
        <aside><img src={t('about.image')} alt="中不正协会徽" width="128" height="128" loading="lazy"/>
          {t('about.stats').map(s => <p key={s.label}><b>{s.value}</b>{s.label}</p>)}
        </aside>
      </div>
    </Column>
    <Column id="projects">
      <MatchBook />
    </Column>
    <Column id="members">
      <p>{t('membersNote')}</p>
      <div className="dispatch people">{t('members').map(m => <article key={m.name}>
        <img src={m.avatar} width="65" height="65" alt="" loading="lazy"/><h3>{m.name}</h3><small>{m.role}</small><p>{m.desc}</p>
      </article>)}</div>
    </Column>
    <Column id="faq">{t('faqs').map(f => <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>)}</Column>
    <Column id="contact">
      {contact.note.split('\n').map(line => <p key={line}>{line}</p>)}
      <a href={contact.joinUrl} target="_blank" rel="noreferrer">{contact.joinLabel} ↗</a>
      <p>{contact.labels.email}　<a href={'mailto:'+contact.email}>{contact.email}</a></p>
      <details><summary>{t('privacy.title')}</summary><p>{t('privacy.body')}</p></details>
      <footer><span>{contact.footer}</span><Jump id="top">回到报头 ↑</Jump></footer>
    </Column>
  </main>
}
