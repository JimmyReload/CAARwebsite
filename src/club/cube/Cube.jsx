import { useEffect, useRef, useState } from 'react'
import { t } from '../../i18n'
import { Icon } from '../Marks'
import cover from './cover.webp'

const copy = key => t('club.cube.' + key)

export function DisplayCube() {
  const canvas = useRef(null)
  const viewer = useRef(null)
  const [ready, setReady] = useState(false)
  const [paused, setPaused] = useState(() => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? true)

  useEffect(() => {
    let active = true
    const element = canvas.current
    const context = element.getContext('webgl2', {alpha:true, antialias:true})
    if (!context) return
    const preference = matchMedia('(prefers-reduced-motion: reduce)')
    const change = () => setPaused(preference.matches)
    const release = () => {
      active = false
      viewer.current?.dispose()
      viewer.current = null
    }
    const fallback = () => {
      if (!active) return
      setReady(false)
      release()
    }
    preference.addEventListener('change', change)
    element.addEventListener('webglcontextlost', fallback)
    import('./scene').then(({ mountScene }) => {
      if (!active) return
      viewer.current = mountScene(element, context)
      setReady(true)
    }).catch(fallback)
    return () => {
      preference.removeEventListener('change', change)
      element.removeEventListener('webglcontextlost', fallback)
      release()
    }
  }, [])
  useEffect(() => { viewer.current?.setPaused(paused) }, [ready, paused])

  const toggle = paused ? 'resume' : 'pause'
  return <figure className="exhibit">
    <div className="grid-paper" aria-hidden="true"/>
    <div className="cube-view">
      <canvas ref={canvas} className={ready ? 'ready' : undefined} role="img" aria-hidden={!ready}
        aria-label={copy('label')} aria-description={copy('detail')} tabIndex={ready ? 0 : -1}/>
      <img src={cover} alt={ready ? '' : copy('label')} width="1188" height="1188" fetchpriority="high"/>
    </div>
    {ready && <figcaption>
      <span><Icon name="orbit" size={18}/>{copy('drag')}</span>
      <button className="tool" aria-label={copy(toggle)} title={copy(toggle)} onClick={() => setPaused(!paused)}>
        <Icon name={toggle} size={16}/>
      </button>
      <button className="tool" aria-label={copy('reset')} title={copy('reset')} onClick={() => viewer.current?.reset()}>
        <Icon name="ccw" size={17}/>
      </button>
    </figcaption>}
  </figure>
}
