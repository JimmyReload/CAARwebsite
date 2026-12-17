import { useEffect, useId, useRef } from 'react'
import { t } from '../i18n'
import { emblem, insert, word } from './identity'
import { attachPass } from './passMotion'

const face = 'M22 0H388Q410 0 410 22V380a13 13 0 0 0 0 26V484Q410 506 388 506H22Q0 506 0 484V406a13 13 0 0 0 0-26V22Q0 0 22 0Z'
const slot = 'M167 34h76a8 8 0 0 1 0 16h-76a8 8 0 0 1 0-16Z'
const bars = '2141131212113124111313221123431122231111342112213211134232121114212311212123132411123212'

function Lettering() {
  return word.map(([x,d]) => <path key={x} transform={'translate('+x+' 0)'} fillRule="evenodd" d={d}/>)
}

// Two strips of woven webbing meet at the metal clasp.
function Strap({weave, back=false}) {
  const angle = back ? -34 : 24
  return <g data-strap={angle} transform={'rotate('+angle+')'}>
    <rect x="-36" y="-1200" width="72" height="1205" rx="5" fill={back ? '#a03012' : '#fb521b'}/>
    <g fill="#141516" transform="translate(-12 -38) rotate(-90) scale(.212 .236)">
      <Lettering/>
      <path transform="translate(466 8) scale(2.7)" d={emblem+insert}/>
      <g transform="translate(606 0)"><Lettering/></g>
    </g>
    <path d="M-36-1200V0H36V-1200Z" fill={weave}/>
    <path d="M-34-1200V0M34-1200V0" stroke="#261610" strokeOpacity=".6" strokeWidth="3"/>
    <path d="M-31-1200V0M31-1200V0" stroke="#ffb195" strokeOpacity=".6" strokeDasharray="4 3"/>
  </g>
}

// Wave print and numbered stub, clipped to the die-cut edge.
function TicketPrint({clip,finish}) {
  let x = 0
  return <g clipPath={clip}>
    <path fill="#ff571c" d="M0 0H410V506H0Z"/>
    <g fill="#141516">
      <g transform="translate(28 83) scale(.875)"><Lettering/></g>
      <text x="30" y="205" fontSize="18" fontWeight="800" textLength="282" lengthAdjust="spacing">PUZZLE HUNT CLUB</text>
      <path d="M333 190h9l-6 15h-9zm14 0h9l-6 15h-9zm14 0h9l-6 15h-9z"/>
      <path d="M28 47h50M28 42h50M28 37h50" stroke="currentColor" strokeWidth="2.4"/>
      <text x="380" y="48" fontFamily="monospace" textAnchor="end" fontSize="17" fontWeight="700">NO. 05</text>
      <g transform="translate(0 22)">
        {Array.from({length:7},(_,i) =>
          <path key={i} transform={'translate(0 '+(i*34)+')'}
            d="M-12 223 C127 137 261 315 426 174 v17 C261 332 127 154 -12 240Z"/>)}
      </g>
      <g transform="translate(298 299) rotate(-4)" fill="#fff9e9">
        {[0,30,60,90,120,150].map(n=><path key={n} transform={'rotate('+n+')'} d="M-12-88H12V88H-12Z"/>)}
      </g>
    </g>
    <path d="M0 393H410V515H0Z" fill="#f4f2e8"/>
    <path d="M0 393H410" stroke="#19191a" strokeWidth="2" strokeDasharray="7 6"/>
    <g fill="#151619" transform="translate(28 416)">
      {Array.from(bars,(size,i) => {
        const start=x
        x+=Number(size)
        return i%2===0 ? <rect key={i} x={start*1.36} width={size*1.36} height="62"/> : null
      })}
    </g>
    <g fill="#18191a" transform="translate(299 417)">
      <text fontSize="25" fontWeight="900" y="25" letterSpacing="-1">ADMIT</text>
      <text fontSize="38" fontWeight="900" y="61" letterSpacing="-2">ONE</text>
    </g>
    <path d={face} fill={finish}/>
    <path d={face} stroke="#fff" strokeOpacity=".38" strokeWidth="3" fill="none"/>
  </g>
}

export function JoinPass() {
  const svg = useRef(null)
  useEffect(() => attachPass(svg.current), [])
  const id = 'pass'+useId().replace(/:/g,'')
  const paint = name => 'url(#'+id+name+')'
  const steel = paint('steel')
  return <div className="join-pass">
    <svg ref={svg} viewBox="0 0 640 768" role="presentation">
      <defs>
        <clipPath id={id+'card'}><path clipRule="evenodd" d={face+slot}/></clipPath>
        <linearGradient id={id+'sheen'} x2=".89" y2="1">
          <stop stopColor="#fff" stopOpacity=".2"/><stop offset=".25" stopColor="#fff" stopOpacity=".02"/>
          <stop offset=".52" stopColor="#571708" stopOpacity=".06"/><stop offset=".68" stopColor="#ffe9dd" stopOpacity=".15"/>
          <stop offset="1" stopColor="#fff" stopOpacity="0"/>
        </linearGradient>
        <linearGradient id={id+'steel'}>
          {['#525256','#fff','#969698','#e8e8e9','#fbfbfb','#949399','#fff','#55555a'].map((c,n) =>
            <stop key={n} offset={[0,.06,.12,.29,.44,.8,.94,1][n]} stopColor={c}/>)}
        </linearGradient>
        <linearGradient id={id+'hinge'} x2="0" y2="1">
          <stop stopColor="#303135"/><stop offset=".29" stopColor="#e4e5e7"/>
          <stop offset=".5" stopColor="#fafaf6"/><stop offset="1" stopColor="#6a6c72"/>
        </linearGradient>
        <pattern id={id+'weave'} width="4" height="5" patternUnits="userSpaceOnUse">
          <path d="m0 0 4 3M0 5l4-2" stroke="#230b03" opacity=".35" fill="none"/>
          <path d="M0 2l4 3" stroke="#fff" opacity=".22"/>
        </pattern>
      </defs>
      <g className="pass-mount" transform="translate(365 126)">
        <Strap weave={paint('weave')} back/>
        <Strap weave={paint('weave')}/>
        <rect x="-43" y="-18" width="86" height="21" rx="7" fill={paint('hinge')}/>
        <rect x="-36" y="-38" width="72" height="47" rx="6" fill="#202022" stroke="#343436" strokeWidth="2"/>
        <rect x="-31" y="-33" width="62" height="36" rx="4" stroke="#67666a" strokeDasharray="3 3" fill="none"/>
        <path d="M-26 7h52V19l-11 9H-15L-26 19Z" fill={steel}/>
        <rect x="-9" y="23" width="18" height="36" rx="5" fill={steel}/>
        <rect x="-14" y="27" width="28" height="8" rx="3" fill={paint('hinge')}/>
        <g className="pass-swing" role="button" tabIndex={0}
          aria-label={t('club.pass.label')} aria-description={t('club.pass.controls')}>
          <g transform="translate(0 81) rotate(11)">
            <g transform="translate(-205 -42)">
              <path d={face+slot} fill="#74250e" fillRule="evenodd" transform="translate(0 5)"/>
              <TicketPrint clip={paint('card')} finish={paint('sheen')}/>
              <path d={slot} fill="#151517" stroke="#701b084d" strokeWidth="3"/>
              <path className="pass-grip" d={face} fill="transparent"/>
            </g>
            <g transform="rotate(-5)">
              <path d="M-17-49H17L24-36 17 3H-17L-24-36Z" transform="translate(1 5)" fill="#211709" opacity=".35"/>
              <path d="M-17-52H17L22-38 16 2H-16L-22-38Z" fill={steel} stroke="#75777b"/>
              <rect x="-24" y="-47" width="48" height="8" rx="3" fill={paint('hinge')}/>
              <circle cy="-22" r="8.5" fill="#55565b"/>
              <circle cy="-23" r="7" fill={paint('hinge')}/>
              <rect x="-18" y="-6" width="36" height="9" rx="3" fill={paint('hinge')}/>
            </g>
          </g>
        </g>
      </g>
    </svg>
  </div>
}
