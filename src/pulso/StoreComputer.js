import salesArt from './SalesMonitor.svg'

export { salesArt }
export const cursorPath = 'M0 0L12 72 30 55 49 87 65 78 46 46 72 44Z'

// Use the actual monitor surface, so the frame and anything in front of it
// occlude the artwork in both the overhead and walk-through cameras.
export function installMonitor(T, model, image, motion, redraw) {
  const bars = new Set(['Ocean blue', 'Steel blue', 'Neptune', 'Chrome'])
  for (const part of model.getObjectByName('Fixed').children) {
    if (bars.has(part.material?.name)) part.visible = false
  }
  const canvas = globalThis.document.createElement('canvas')
  canvas.width = 600
  canvas.height = 360
  const context = canvas.getContext('2d')
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  const screen = new T.Mesh(
    new T.PlaneGeometry(1.231, .734),
    new T.MeshBasicMaterial({map: texture, toneMapped: false})
  )
  // Slightly in front of the tilted glass on the original register.
  screen.position.set(.181, 2.883, 3.7953)
  screen.rotation.x = -Math.PI / 15
  model.add(screen)

  const cursor = new globalThis.Path2D(cursorPath)
  let lastFrame = -1, timer
  function paint(frame) {
    if (frame === lastFrame) return
    lastFrame = frame
    context.drawImage(image, 0, 0, 600, 360)
    const approach = Math.min(1, frame / 5, (16 - frame) / 6)
    const scale = 1 - .16 * Math.max(0, 1 - Math.abs(frame - 7) / 2)
    if (frame >= 7) {
      const progress = (frame - 7) / 9
      context.strokeStyle = 'rgba(255,255,255,' + (1 - progress) + ')'
      context.lineWidth = 11
      context.beginPath()
      context.arc(464, 239, 14 + 60 * progress, 0, Math.PI * 2)
      context.stroke()
    }
    context.save()
    context.translate(512 - 48 * approach, 259 - 20 * approach)
    context.scale(scale, scale)
    context.lineJoin = 'round'
    context.lineWidth = 12
    context.strokeStyle = '#071d39'
    context.stroke(cursor)
    context.fillStyle = '#fff'
    context.fill(cursor)
    context.restore()
    texture.needsUpdate = true
  }

  // One short tap every four seconds. The rest of the time the renderer
  // stays idle. Three only calls this for a screen in the camera frustum.
  const eye = new T.Vector3()
  screen.onBeforeRender = (_, scene, camera) => {
    globalThis.clearTimeout(timer)
    if (screen.worldToLocal(eye.copy(camera.position)).z <= 0) return
    if (motion.matches) return paint(0)
    const ms = globalThis.performance.now() % 4000
    const frame = Math.floor(ms / 75)
    paint(frame < 16 ? frame : 0)
    timer = globalThis.setTimeout(redraw, (frame < 16 ? (frame + 1) * 75 : 4000) - ms)
  }
  texture.addEventListener('dispose', () => globalThis.clearTimeout(timer))
  return screen
}

// Pulso 14.6 batches the register, payment terminal and counter with the room
// by material. Use the nearest visible surface in either camera, then test its
// position in the original store coordinates. The stock totals are at z > 5.98.
export function hitsComputer(ray, model, productHit) {
  const scenery = model.children.filter(part => part.visible && part.userData.slot === undefined)
  const hit = ray.intersectObjects(scenery, true)[0]
  if (!hit || (productHit && productHit.distance <= hit.distance)) return false

  const {x, y, z} = model.worldToLocal(hit.point.clone())
  return x >= -1.095 && x <= 2.397 && z >= 2.936 && z <= 4.508 && y > .9 && y < 3.284
}

// Projected outline of the same counter on the 1620 × 857 Fixed layer.
// Coordinates are in the SVG viewBox after undoing pan and zoom.
const outline = [
  [679,588], [696,558], [708,553], [721,553], [723,522], [727,518],
  [799,528], [801,531], [800,564], [855,570], [885,575], [894,580],
  [897,587], [896,594], [889,608], [888,647], [873,673], [863,679],
  [855,681], [701,659], [688,648], [688,603], [682,599], [679,594],
]

export function hitsFlatComputer(x, y) {
  let inside = false
  let [ax, ay] = outline.at(-1)
  for (const [bx, by] of outline) {
    if ((ay > y) !== (by > y) && x < ax + (y - ay) * (bx - ax) / (by - ay)) inside = !inside
    ax = bx
    ay = by
  }
  return inside
}
