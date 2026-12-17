import { Link } from 'react-router-dom'
import { t } from '../i18n'
import { Icon, Star } from '../club/Marks'
import Mural from '../club/Mural'

const archive = import.meta.env.CAAR_ARCHIVE && !import.meta.env.SSR && new URLSearchParams(location.search).has('archive')

// 每张版画纸上有四幅独立插图。小图和跨栏大图共用原稿。
const plates = {
  key: [1, 0], paper: [1, 1], post: [1, 2], scope: [1, 3],
  print: [2, 0], book: [2, 1], quill: [2, 2], stamp: [2, 3],
}

export function Engraving({ name }) {
  if (!archive) return <Mural variant={name} />
  const [sheet, quadrant] = plates[name]
  return <span aria-hidden="true" className={'engraving sheet-' + sheet + ' quadrant-' + quadrant} />
}

export function Caption({ name }) {
  if (!archive) return null
  const [sheet, quadrant] = plates[name]
  const number = String((sheet - 1) * 4 + quadrant + 2).padStart(2, '0')
  return <figcaption className="engraving-caption">
    {t('folio.figures.' + name)} <i>FIG. {number}</i>
  </figcaption>
}

export function FolioTitle({ section }) {
  const { number, english, title } = t('folio.' + section)
  if (!archive) return <>
    <div className="kicker"><i className="stripes" />{english}</div><h1>{title}</h1>
  </>
  return <>
    <div className="rubric"><b>{number}</b> / {english}</div>
    <h1>{title.slice(0, -2)}<span>{title.slice(-2)}</span></h1>
  </>
}

export function FolioHead({ section, image, children, lead }) {
  return <header className="folio-head">
    <div className="folio-title">
      <FolioTitle section={section} />
      <p>{lead || t('folio.' + section + '.lead')}</p>
    </div>
    {archive && <Engraving name={image} />}
    {children && <aside>{children}</aside>}
  </header>
}

export function FolioFoot() {
  if (!archive) return <footer className="folio-foot">
    <Link to="/"><Icon name="left" size={15}/>{t('club.back')}</Link>
    <Star/>
    <button type="button" onClick={() => {
      document.querySelector('.brand')?.focus({preventScroll:true})
      window.scrollTo({top:0})
    }}>{t('club.top')}<Icon name="arrow" size={16}/></button>
  </footer>
  return <footer className="folio-foot">
    <Link to="/">{t('common.backHome')}</Link>
    <span>CAAR <i className="comet" aria-hidden="true" /> {t('site.name')}</span>
    <button type="button" onClick={() => {
      document.querySelector('.edition .nameplate')?.focus({ preventScroll: true })
      window.scrollTo({ top: 0 })
    }}>{t('folio.top')} ↑</button>
  </footer>
}

export function Byline({ children }) {
  return <div className="byline">{children}</div>
}
