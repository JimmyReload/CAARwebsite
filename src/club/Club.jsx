import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { t } from '../i18n'
import { Icon, Mark, Star, Wordmark } from './Marks'
import { DisplayCube } from './cube/Cube'
import { JoinPass } from './JoinPass'

const sections = ['about','projects','members','news','faq']
const pad = n => String(n).padStart(2,'0')
const club = (name,vars) => t('club.'+name,vars)
const reportHash = event => '#report-' + (event.id || event.year)
const reportIndex = hash => t('projects').findIndex(event => reportHash(event) === hash)

export function ClubHeader({user,staff,ready,notifUnread}) {
  const {pathname,hash,key} = useLocation()
  const [menu, setMenu] = useState(false)
  const [active,setActive] = useState('')
  const toggle = useRef(null)
  const onHome = pathname==='/'
  useEffect(() => {
    setMenu(false)
    // The results list expands and focuses its own anchor after rendering.
    const report = onHome && t('projects')[reportIndex(hash)]
    if (report) {
      document.title = report.title + ' · CAAR'
      return
    }
    const section = hash ? document.getElementById(hash.slice(1)) : null
    const page = pathname === '/member/news' ? 'compose' : pathname.split('/')[1]
    const heading = section?.querySelector('h2') || null
    const title = heading?.textContent || t('folio')[page]?.title
    document.title = (title || t('site.name')) + ' · CAAR'
    if (section && heading) {
      heading.focus({preventScroll:true})
      section.scrollIntoView({block:'start'})
    } else {
      if(hash==='#top') document.querySelector('.brand')?.focus({preventScroll:true})
      window.scrollTo({top:0,behavior:'instant'})
    }
  }, [pathname,hash,key,onHome])
  useEffect(() => {
    if(!onHome) return
    const blocks = [...document.querySelectorAll('.club-section')]
    function spy() {
      const here = blocks.filter(el => el.getBoundingClientRect().top <= innerHeight*.35)
      setActive(here.at(-1)?.id || '')
    }
    spy()
    window.addEventListener('scroll',spy,{passive:true})
    return () => window.removeEventListener('scroll',spy)
  },[onHome])
  useEffect(() => {
    if(!menu) return
    document.querySelector('#main-links a')?.focus({preventScroll:true})
    function escape(e) {
      if(e.key==='Escape'){ setMenu(false); toggle.current?.focus() }
      else if(!e.target.closest('.site-head')) setMenu(false)
    }
    document.addEventListener('keydown',escape)
    document.addEventListener('pointerdown',escape)
    document.addEventListener('focusin',escape)
    return () => {
      document.removeEventListener('keydown',escape)
      document.removeEventListener('pointerdown',escape)
      document.removeEventListener('focusin',escape)
    }
  },[menu])
  return <header id="top" className="site-head">
    <div className="shell head-row">
      <button className="skip" onClick={() => {
        const el = document.querySelector('main h1,main h2,main[tabindex]')
        if(el) {el.tabIndex = -1; el.focus()}
      }}>{t('nav.skip')}</button>
      <Link className="brand" to="/" aria-label={club('brand')}><Mark/><Wordmark/></Link>
      <nav id="main-links" className={'links'+(menu?' opened':'')} aria-label={club('navigation')}>
        <Link aria-current={onHome && !active?'page':undefined} to="/">{club('home')}</Link>
        {sections.map(id => id==='news' ? <NavLink key={id} to="/news">{club('news')}</NavLink>
          : <Link key={id} aria-current={onHome && active===id?'location':undefined} to={'/#'+id}>{club(id)}</Link>)}
        <NavLink to="/hunts">{t('nav.hunts')}<Icon name="diagonal" size={14}/>
          {user && notifUnread>0 && <sup aria-label={t('hunts.notif.badgeLabel')}>{notifUnread}</sup>}
        </NavLink>
        {user && <>
          {staff && <NavLink to="/admin">{t('nav.adminPanel')}</NavLink>}
          <NavLink to="/account">{t('nav.account')}</NavLink>
        </>}
      </nav>
      <div className="session">
        <Link className="account-key" aria-busy={!ready} aria-current={pathname===(user?'/member':'/login')?'page':undefined} to={user?'/member':'/login'}>
          <Icon name="user" size={17}/>{t(user?'nav.memberPanel':'nav.login')}
        </Link>
        <button ref={toggle} className="toggle tool" aria-controls="main-links" aria-expanded={menu}
          aria-label={club(menu?'close':'openMenu')} onClick={() => setMenu(!menu)}>
          <Icon name={menu?'close':'menu'} size={23}/>
        </button>
      </div>
    </div>
  </header>
}

function Hero() {
  return <div className="stage">
    <div className="shell hero">
      <div className="intro">
        <div className="kicker"><i className="stripes"/>{club('tagline')}</div>
        <h1><span className="title-name">{club('name')}</span><span className="title-mark"><Wordmark/><Star/></span></h1>
        <p>{club('lead')}<br/>{club('sub')}</p>
        <div className="hero-actions">
          <Link to="/#contact" className="action hot">{club('join')}<Icon name="diagonal" size={20}/></Link>
          <Link to="/#projects" className="action outline"><Icon name="records" size={20}/>{club('projects')}</Link>
        </div>
      </div>
      <DisplayCube/>
    </div>
  </div>
}

function Reports() {
  const items=t('projects')
  const {hash} = useLocation()
  const [active,select] = useState(() => Math.max(0,reportIndex(hash)))
  const event=items[active]
  function next(delta){select((active+delta+items.length)%items.length)}
  return <aside className="shell bulletin" aria-label={club('report')}>
    <strong><Icon name="mic"/>{club('report')}</strong>
    <Link to={'/'+reportHash(event)} aria-label={club('read')+' '+event.title}>
      <span key={active} aria-live="polite"><time>{event.year}</time><b>{event.title}</b></span>
      <Icon name="diagonal" size={18}/>
    </Link>
    <div className="pager">
      <span>{pad(active+1)} <em>/ {pad(items.length)}</em></span>
      <button className="tool" aria-label={club('previous')} onClick={() => next(-1)}><Icon name="left" size={17}/></button>
      <button className="tool" aria-label={club('next')} onClick={() => next(1)}><Icon name="right" size={17}/></button>
    </div>
  </aside>
}

function Heading({id,title}) {
  const info=t('sections.'+id)
  return <div className="chapter-title">
    <small className="kicker"><i className="stripes"/>{info.no} / {info.en}</small>
    <h2 tabIndex="-1">{club(title)}</h2>
  </div>
}

function About() {
  const [more,expand] = useState(false)
  return <section id="about" className="club-section shell">
    <Heading id="about" title="history"/>
    <div className="story-copy">
      {t('about.intro').slice(0,more ? undefined:2).map(p=><p key={p}>{p}</p>)}
      <button className="text-button" aria-expanded={more} onClick={() => expand(!more)}>
        {club(more?'less':'more')}<Icon name="right" size={16}/></button>
    </div>
    <ul className="facts" aria-label={club('counts')}>
      {t('about.stats').map(s => <li key={s.label}><b>{s.value}</b>{s.label}</li>)}
    </ul>
  </section>
}

function Results() {
  const {hash,key} = useLocation()
  const [selected,pick] = useState(null)
  const [query,setQuery] = useState('')
  const [all,setAll] = useState(false)
  const items=t('projects')
  const normalized = query.trim().toLowerCase()
  const list=items.map((event,i)=>({...event,i})).filter(e=>
    [e.year,e.title,e.desc,e.tag].join(' ').toLowerCase().includes(normalized))
  useLayoutEffect(() => {
    const index = reportIndex(hash)
    if(index < 0) return
    setQuery('')
    pick(index)
    setAll(index>=5)
    const frame = requestAnimationFrame(() => {
      const row = document.getElementById('record-'+index)
      row?.focus({preventScroll:true})
      row?.parentElement.scrollIntoView({block:'center'})
    })
    return () => cancelAnimationFrame(frame)
  }, [hash,key])
  return <section id="projects" className="club-section shell">
    <div className="section-top">
      <Heading id="projects" title="archive"/>
      <label className="find"><Icon name="find"/><input type="search" value={query}
        placeholder={club('search')} aria-label={club('search')} onChange={e=>setQuery(e.target.value)}/></label>
    </div>
    <p className="meta-copy">{t('recordsNote')}</p>
    <div className="result-list">
      {list.slice(0,all || normalized ? undefined:5).map(event =>
        <article key={event.i}>
          <button id={'record-'+event.i} onClick={()=>pick(selected===event.i?null:event.i)} aria-expanded={selected===event.i}>
            <time>{event.year}</time><b>{event.title}</b><span>{event.tag}</span><Icon name="plus"/>
          </button>
          {selected===event.i && <p>{event.desc}</p>}
        </article>)}
      {!list.length && <p className="no-matches">{club('empty')}
        <button className="text-button" onClick={()=>setQuery('')}>{club('clear')}</button></p>}
    </div>
    <div className="record-actions">
      {!normalized && items.length>5 && <button className="text-button" aria-expanded={all} onClick={()=>setAll(!all)}>
        {club(all?'collapse':'all',{count:items.length})}<Icon name="right" size={16}/></button>}
      <Link className="text-button" to="/hunts">{t('nav.hunts')}<Icon name="diagonal" size={16}/></Link>
    </div>
  </section>
}

function People() {
  const members=t('members')
  const [active,select] = useState(0)
  const person=members[active]
  return <section id="members" className="club-section shell">
    <Heading id="members" title="team"/>
    <p className="meta-copy">{t('membersNote')}</p>
    <div className="roster">
      <div className="member-list">
        {members.map((m,i) => <button key={m.name} onClick={()=>select(i)} aria-pressed={i===active}>
          <img fetchpriority="low" src={m.avatar} alt="" width="36" height="36"/>{m.name}<Icon name="right" size={15}/>
        </button>)}
      </div>
      <article aria-live="polite">
        <div className="kicker">{pad(active+1)} / {pad(members.length)}</div>
        <h3>{person.name}</h3>
        <b>{person.role}</b>
        <p key={active}>{person.desc}</p>
        <div className="pager">
          {[-1,1].map(n=><button key={n} className="tool" aria-label={club(n<0?'prevPerson':'nextPerson')}
            onClick={()=>select((active+n+members.length)%members.length)}><Icon name={n<0?'left':'right'} size={17}/></button>)}
        </div>
        <Star/>
      </article>
    </div>
  </section>
}

function Questions() {
  return <section id="faq" className="club-section shell">
    <Heading id="faq" title="questions"/>
    <div className="answers">{t('faqs').map(f=><details key={f.q}>
      <summary>{f.q}<Icon name="plus" size={19}/></summary><p>{f.a}</p>
    </details>)}</div>
  </section>
}

function Contact() {
  const info=t('contact')
  const [intro, notice] = info.note.split('\n')
  // 让短句尽量整体换行，避免在「问卷」这类双字词中间断开。
  const phrases = (line, boundary) => line.split(boundary).map((part,i) => <span key={i}>{part}</span>)
  return <section id="contact" className="club-section">
    <div className="shell">
      <div className="join-main">
        <Heading id="contact" title="invite"/>
        <JoinPass/>
        <div className="invitation">
          <p>{phrases(intro, /(?<=[，。？、])/u)}</p>
          <div className="join-actions">
            <a className="action hot" href={info.joinUrl} target="_blank" rel="noreferrer">{info.joinLabel}<Icon name="diagonal" size={23}/></a>
            <a className="email" href={'mailto:'+info.email}><Icon name="mail" size={18}/>{info.email}</a>
          </div>
          <p>{phrases(notice, /(?<=。)/u)}</p>
        </div>
      </div>
      <footer>
        <span>{info.footer}</span>
        <details onToggle={event => {
          const panel = event.currentTarget
          if (panel.open) panel.querySelector('p').scrollIntoView({block:'nearest'})
        }}>
          <summary>{t('privacy.title')}<Icon name="plus" size={16}/></summary>
          <p>{t('privacy.body')}</p>
        </details>
        <Link to="/#top">{club('top')} <Icon name="arrow" size={16}/></Link>
      </footer>
    </div>
  </section>
}

export function Home() {
  return <main className="club-home">
    <div className="welcome">
      <Hero/>
      <Reports/>
    </div>
    <About/>
    <Results/>
    <People/>
    <Questions/>
    <Contact/>
  </main>
}
