import { word, emblem, insert } from './identity'

export function Wordmark() {
  return <svg viewBox="0 0 404 104" aria-label="CAAR" role="img" fill="currentColor" fillRule="evenodd">
    {word.map(([offset, outline]) => <path key={offset} transform={'translate('+offset+' 0)'} d={outline} />)}
  </svg>
}

export function Mark() {
  return <svg viewBox="0 0 32 33" aria-hidden="true" fill="currentColor">
    <path d={emblem}/><path d={insert}/>
  </svg>
}

export function Star() {
  return <svg viewBox="0 0 100 100" aria-hidden="true" className="star" fill="currentColor">
    {[0,30,60,90,120,150].map(n => <path key={n} transform={'rotate('+n+' 50 50)'} d="M43 0h14v100H43z" />)}
  </svg>
}

const icons = {
  arrow: 'M3 12h18m-8-8 8 8-8 8',
  diagonal: 'M5 19 19 5M6 5h13v13',
  plus: 'M3 12h18M12 3v18',
  close: 'm5 5 14 14M5 19 19 5',
  menu: 'M2 8h20M2 16h20',
  left: 'm15 5-7 7 7 7',
  right: 'm9 5 7 7-7 7',
  user: 'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21a8 7 0 0 1 16 0',
  orbit: 'M7 4h10v10H7zM4 9C-1 11-1 16 11 17.5m-3.5-3.4 3.5 3.4-4 3M20 9c5.5 4 .5 7.5-5.5 8.2',
  records: 'M4 20h16M6 16v-5m6 5V4m6 12V8',
  pause: 'M8 5v14M16 5v14',
  resume: 'm7 4 12 8-12 8Z',
  ccw: 'M3 4v6h6M3 10a9 9 0 1 1 1.3 7',
  find: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM15 15l6 6',
  mic: 'M3 9v6h4l11 5V4L7 9zM7 15l1 5h3l-1-4M21 9q2 3 0 6',
  mail: 'M2 4h20v16H2zM2 5l10 8L22 5',
}
export function Icon({name,size=20}) {
  return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
    <path d={icons[name]}/>
  </svg>
}
