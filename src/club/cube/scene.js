import {
  AmbientLight, CanvasTexture, DirectionalLight, Group, Mesh, MeshStandardMaterial,
  PerspectiveCamera, PMREMGenerator, Scene, SRGBColorSpace, WebGLRenderer,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { plasticAt, printAt, paintFace } from './print'

const home = [.48,-.72,.17]
const clampPitch = a => Math.max(-1.45, Math.min(1.45, a))

export function mountScene(canvas, context) {
  const renderer = new WebGLRenderer({canvas, context, alpha:true, antialias:true})
  const scene = new Scene()
  const camera = new PerspectiveCamera(22, 1, .1, 60)
  camera.position.z = 13.55
  const light = new DirectionalLight(0xfffbf2, 2.05)
  light.position.set(-4.5,4.5,5.6)
  renderer.shadowMap.enabled = true
  light.castShadow = true
  light.shadow.mapSize.set(1024,1024)
  light.shadow.normalBias = .018
  light.shadow.bias = -.00018
  light.shadow.radius = 7
  const fill = new DirectionalLight(0xffffff,.45)
  fill.position.set(2,1,-3)
  const studio = new RoomEnvironment()
  const pmrem = new PMREMGenerator(renderer)
  const env = pmrem.fromScene(studio, .03, .1, 100)
  scene.environment = env.texture
  scene.environmentIntensity = .43
  studio.dispose()
  pmrem.dispose()
  const model = new Group()
  scene.add(light, fill, new AmbientLight(0xf3f5ff,.16), model)

  const shell = new RoundedBoxGeometry(.984,.984,.984,5,.097)
  const inner = new MeshStandardMaterial({color:0x171718,roughness:.5})
  const materials = new Map()
  // 固定展示造型。所有小块与顶部的错位角一起随模型转动。
  const top = new Group()
  top.rotation.y = -.37
  model.add(top)
  for (let x=-1; x<=1; x++) for (let y=-1; y<=1; y++) for (let z=-1; z<=1; z++) {
    if (!x && !y && !z) continue
    const pos = [x,y,z]
    const plastic = plasticAt(pos)
    const sides = Array.from({length:6},(_,f) => {
      if(pos[f >> 1] !== (f%2 ? -1:1)) return inner
      const symbol = printAt(pos,f)
      const id = plastic+symbol
      if(!materials.has(id)){
        const map = new CanvasTexture(paintFace(plastic,symbol))
        map.colorSpace = SRGBColorSpace
        map.anisotropy = Math.min(4,renderer.capabilities.getMaxAnisotropy())
        materials.set(id,new MeshStandardMaterial({map,roughness:.46,metalness:.04}))
      }
      return materials.get(id)
    })
    const block = new Mesh(shell,sides)
    block.castShadow = block.receiveShadow = true
    block.position.set(x,y,z)
    const parent = y===1 ? top : model
    parent.add(block)
  }

  const events = new AbortController()
  const { signal } = events
  const angles = [...home]
  let frame = 0, last = 0, phase = 0
  let paused = true, visible = true, pointer = null
  let dirty = true

  function draw(now) {
    frame = 0
    if (!visible || document.hidden) return
    const auto = !paused && !pointer
    const elapsed = now-last
    // Idle motion is deliberately slower than pointer updates.
    if (dirty || (auto && elapsed >= 31)) {
      if (auto && last) phase += Math.min(elapsed, 80)*.00048
      last = now
      dirty = false
      const side = Math.min(1400, Math.max(1, Math.round(canvas.clientWidth * Math.min(2,Math.max(1.65,devicePixelRatio)))))
      if (canvas.width !== side || canvas.height !== side) renderer.setSize(side,side,false)
      model.rotation.set(angles[0]+.045*Math.sin(.8*phase), angles[1]+.20*Math.sin(phase), angles[2], 'ZXY')
      renderer.render(scene,camera)
    }
    if (auto) frame = requestAnimationFrame(draw)
  }

  function invalidate() {
    dirty = true
    if (!frame && !signal.aborted) frame = requestAnimationFrame(draw)
  }
  const size = new ResizeObserver(invalidate)
  const inView = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible) invalidate()
  })
  size.observe(canvas)
  inView.observe(canvas)
  document.addEventListener('visibilitychange', invalidate, {signal})

  canvas.addEventListener('pointerdown', e => {
    if (pointer || e.button !== 0) return
    pointer = {id:e.pointerId, x:e.clientX, y:e.clientY, pitch:angles[0], yaw:angles[1], dragged:false}
    canvas.setPointerCapture(e.pointerId)
  }, {signal})
  canvas.addEventListener('pointermove', e => {
    if (pointer?.id !== e.pointerId) return
    const dx = e.clientX-pointer.x, dy = e.clientY-pointer.y
    // Ignore click jitter and leave vertical touch swipes to the page.
    if (!pointer.dragged && (Math.hypot(dx,dy)<4 ||
      (e.pointerType === 'touch' && Math.abs(dy) > Math.abs(dx)))) return
    pointer.dragged = true
    const sensitivity = 4.8/Math.max(230,canvas.clientWidth)
    angles[1] = pointer.yaw + dx*sensitivity
    angles[0] = clampPitch(pointer.pitch + dy*sensitivity)
    invalidate()
  }, {signal})
  canvas.addEventListener('lostpointercapture', () => {
    pointer = null
    if (!paused) invalidate()
  }, {signal})
  canvas.addEventListener('keydown', e => {
    const delta = {ArrowLeft:[-.25,0], ArrowRight:[.25,0], ArrowUp:[0,-.24], ArrowDown:[0,.24]}[e.key]
    if (!delta) return
    e.preventDefault()
    angles[1] += delta[0]
    angles[0] = clampPitch(angles[0]+delta[1])
    invalidate()
  }, {signal})
  draw(performance.now())
  return {
    setPaused(value) {
      paused = value
      last = 0
      invalidate()
    },
    reset() {
      angles.splice(0,3,...home)
      last = phase = 0
      invalidate()
    },
    dispose() {
      events.abort()
      size.disconnect()
      inView.disconnect()
      cancelAnimationFrame(frame)
      inner.dispose()
      shell.dispose()
      for (const m of materials.values()) { m.map.dispose(); m.dispose() }
      light.shadow.dispose()
      env.dispose()
      renderer.dispose()
      if (!context.isContextLost()) renderer.forceContextLoss()
    },
  }
}
