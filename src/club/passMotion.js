// 以 SVG 内的铰链为原点。挂带下端可以被拉动，卡片绕铰链独立摆动。
const pin = { x: 365, y: 161 }
const rad = Math.PI / 180
const limit = (value, min, max) => Math.max(min, Math.min(max, value))

export function attachPass(svg) {
  const mount = svg.querySelector('.pass-mount')
  const card = svg.querySelector('.pass-swing')
  const straps = Array.from(svg.querySelectorAll('[data-strap]'))
  const action = svg.closest('.join-main').querySelector('.action')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const events = new AbortController()
  const listen = (node, event, handler) => node.addEventListener(event, handler, { signal:events.signal })

  let x = 0, y = 0, angle = 0, vx = 0, vy = 0, spin = 0
  let frame = 0, previous = 0, grip = null, armed = true, visible = false
  let rise = 126, compact = false, rest = 0

  function paint() {
    mount.setAttribute('transform', 'translate('+(pin.x+x)+' '+(126+y)+')')
    card.setAttribute('transform', 'rotate('+angle/rad+' 0 35)')
    // 两条织带顶端固定在画面上沿，随卡扣的实际位置重新计算斜率。
    for (const strap of straps) {
      const run = rise * Math.tan(Number(strap.dataset.strap)*rad) - x
      strap.setAttribute('transform', 'rotate('+Math.atan2(run,rise+y)/rad+')')
    }
  }

  function settle() {
    cancelAnimationFrame(frame)
    frame = previous = x = y = vx = vy = spin = 0
    angle = rest
    paint()
  }

  function tick(now) {
    frame = 0
    if (grip) return
    if (!visible || reduced.matches || document.hidden) return settle()
    // 限制长帧的积分步长，避免后台恢复或低帧率时弹跳失控。
    let dt = Math.min((now-previous)/1000, .05)
    previous = now
    while (dt > 0) {
      const h = Math.min(dt, 1/120)
      const ax = -128*x - 14*vx
      vx += ax*h
      vy += (-205*y - 18*vy)*h
      spin += (-69*Math.sin(angle-rest) - 4.4*spin + ax/360)*h
      x += vx*h
      y += vy*h
      angle += spin*h
      dt -= h
    }
    if (Math.abs(x)+Math.abs(y)+Math.abs(angle-rest)*350 < .28 &&
        Math.abs(vx)+Math.abs(vy)+Math.abs(spin)*350 < 2.2) return settle()
    paint()
    frame = requestAnimationFrame(tick)
  }
  function resume() {
    if (grip || frame) return
    previous = performance.now()
    frame = requestAnimationFrame(tick)
  }
  function push(direction = -1) {
    if (grip || reduced.matches) return
    spin = direction * (compact ? 2.95 : 4.25)
    vy = 125
    resume()
  }

  function measure() {
    const rect = svg.getBoundingClientRect()
    const scale = Math.min(rect.width/640, rect.height/768)
    if (!scale) return
    rise = 126 + Math.max(0,(rect.height/scale-768)/2)
    compact = scale < .65
    paint()
  }
  const size = new ResizeObserver(measure)
  size.observe(svg)
  measure()
  const entry = new IntersectionObserver(([item]) => {
    visible = item.isIntersecting
    if (!visible) {
      armed = true
      if (!grip) settle()
    } else if (armed && item.intersectionRatio >= .3) {
      armed = false
      push()
    }
  }, {threshold:[0,.3]})
  entry.observe(svg)

  function point(event) {
    return new DOMPoint(event.clientX,event.clientY).matrixTransform(svg.getScreenCTM().inverse())
  }

  listen(card,'pointerdown',e => {
    if (grip || !e.isPrimary || e.button !== 0) return
    const p = point(e)
    card.setPointerCapture(e.pointerId)
    cancelAnimationFrame(frame)
    frame = vx = vy = spin = 0
    grip = {id:e.pointerId, p, rx:p.x-pin.x-x, ry:p.y-pin.y-y, angle, time:e.timeStamp, moved:false}
    card.classList.add('held')
  })

  listen(card,'pointermove',e => {
    if (!grip || e.pointerId !== grip.id) return
    const p = point(e)
    const dx = p.x-grip.p.x, dy = p.y-grip.p.y
    if (!grip.moved && Math.hypot(dx,dy) < 4) return
    grip.moved = true

    // 抓取点离铰链越远，侧拉时产生的转矩越大。旋转后用平移补足手指位移。
    const { rx, ry } = grip
    const torque = (rx*dy - ry*dx) / (rx*rx + ry*ry + 270*270)
    const next = limit(grip.angle+torque,-.72,.53)
    const ca = Math.cos(next-grip.angle), sa = Math.sin(next-grip.angle)
    const left = limit(p.x-pin.x - rx*ca + ry*sa,-162,162)
    const down = limit(p.y-pin.y - rx*sa - ry*ca,-89,109)
    const dt = Math.max(.006,(e.timeStamp-grip.time)/1000)
    const mix = 1-Math.exp(-dt/.032)
    vx += ((left-x)/dt - vx)*mix
    vy += ((down-y)/dt - vy)*mix
    spin += ((next-angle)/dt - spin)*mix
    x = left
    y = down
    angle = next
    grip.time = e.timeStamp
    paint()
  })

  function release(e) {
    if (!grip || (e.pointerId != null && e.pointerId !== grip.id)) return
    const { id, moved, time } = grip
    grip = null
    card.classList.remove('held')
    if (card.hasPointerCapture(id)) card.releasePointerCapture(id)
    // 停住后再松手时消去先前的甩动速度。
    const fade = e.type === 'pointerup' ? Math.exp(-Math.max(0,e.timeStamp-time)/65) : 0
    vx = limit(vx*fade,-950,950)
    vy = limit(vy*fade,-720,720)
    spin = limit(spin*fade,-4.6,4.6)
    if (!moved && e.type === 'pointerup') push()
    resume()
  }
  for (const type of ['pointerup','pointercancel','lostpointercapture']) listen(card,type,release)
  listen(window,'blur',release)
  listen(card,'keydown',e => {
    if (e.key === 'Escape') return release(e)
    if (!['Enter',' ','ArrowLeft','ArrowRight'].includes(e.key)) return
    e.preventDefault()
    if (!e.repeat) push(e.key === 'ArrowLeft' ? 1 : -1)
  })
  listen(card,'click',e => { if (e.detail === 0) push() })
  function straighten() {
    rest = !reduced.matches && action.matches(':hover,:focus-visible') ? -7*rad : 0
    resume()
  }
  for (const type of ['pointerenter','pointerleave','focus','blur']) listen(action,type,straighten)
  listen(reduced,'change',straighten)
  listen(document,'visibilitychange',e => {
    if (document.hidden) {
      release(e)
      settle()
    }
  })
  return () => {
    events.abort()
    entry.disconnect()
    size.disconnect()
    cancelAnimationFrame(frame)
  }
}
