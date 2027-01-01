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
