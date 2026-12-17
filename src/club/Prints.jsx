import { useId } from 'react'
import { emblem, insert } from './identity'

// Vector posters for the three club stories and events without a cover.
// Use a unique pattern id for every instance, including when several appear in a list.
export function Print({index}) {
  const id = 'tile' + useId().replace(/:/g,'')
  const pattern = index % 3
  return <svg className={'club-print plate-'+pattern} aria-hidden="true" viewBox="0 0 400 170" preserveAspectRatio="xMidYMid slice">
    {pattern===0 && <>
      <g fill="none" stroke="currentColor" strokeWidth="8">
        {Array.from({length:13},(_,n)=><circle key={n} cx="244" cy="116" r={38+n*15}/>)}
      </g>
      <circle cx="244" cy="116" r="18" fill="var(--paper)"/>
      <g transform="translate(85,55)" fill="var(--paper)">
        {[0,30,60,90,120,150].map(n=><path key={n} d="M-9-67H9V67H-9Z" transform={'rotate('+n+')'}/>)}
      </g>
    </>}
    {pattern===1 && <>
      <defs><pattern id={id} width="68" height="68" patternUnits="userSpaceOnUse">
        <path fill="currentColor" d="M0 0h34v34H0zM34 34h34v34H34z"/>
      </pattern></defs>
      <path d="M-100 -90H500V270H-100Z" fill={'url(#'+id+')'} transform="rotate(-12 200 85) skewX(-18)"/>
      <circle fill="var(--signal)" cx="204" cy="85" r="69"/>
      <g transform="translate(164 44)scale(2.5)" fill="var(--ink)"><path d={emblem}/><path d={insert}/></g>
    </>}
    {pattern===2 && <>
      <g transform="translate(145,112) rotate(-29)" fill="none" strokeWidth="13">
        {Array.from({length:11},(_,n)=><rect key={n} x={n*14-175} y={-n*8-34} rx="33" width="216" height="91" stroke={n>6?'var(--signal)':'currentColor'}/>)}
      </g>
      <path fill="var(--paper)" d="M248 119 319 48h-50V24h94v94h-24V65l-73 72z"/>
    </>}
  </svg>
}
