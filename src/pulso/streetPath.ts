type Point = [number, number];
type Vertex = { x: number; z: number; links: Vertex[]; cost: number; estimate: number; prev?: Vertex };
type Edge = { x: number; z: number; dx: number; dz: number; layer: number; cuts: Vertex[] };

const SCALE = 800; // Local east/south metres per scene unit.
const MAX_SNAP = 80;
const distance = (a: Vertex, b: Vertex) => Math.hypot(a.x - b.x, a.z - b.z);

// A visual reference on the offline map. Its linework has no traffic, turns or one-way data.
export function streetPath(roads: number[][][], from: Point, to: Point): Point[] {
  const [sx, sz] = [from[0] * SCALE, from[1] * SCALE];
  const [tx, tz] = [to[0] * SCALE, to[1] * SCALE];
  const direct = Math.hypot(tx - sx, tz - sz);
  if (!Number.isFinite(direct) || direct < 1) return [];

  // Keep only a corridor around this pair. Bound the work even in dense neighbourhoods.
  const margin = Math.min(1200, 400 + direct * .15);
  const left = Math.min(sx, tx) - margin, right = Math.max(sx, tx) + margin;
  const top = Math.min(sz, tz) - margin, bottom = Math.max(sz, tz) + margin;
  const edges: Edge[] = [];
  for (const [layer, paths] of roads.entries()) for (const line of paths) {
    for (let i = 2; i + 1 < line.length; i += 2) {
      let x = line[i - 2]!, z = line[i - 1]!, u = line[i]!, v = line[i + 1]!;
      if (Math.min(x, u) > right || Math.max(x, u) < left || Math.min(z, v) > bottom || Math.max(z, v) < top) continue;
      if (!Number.isFinite(x + z + u + v) || (x === u && z === v)) continue;
      if (x > u) { [x, u] = [u, x]; [z, v] = [v, z]; }
      const dx = u - x, dz = v - z;
      const offset = Math.abs((x - sx) * (tz - sz) - (z - sz) * (tx - sx)) / direct;
      if (offset > margin + Math.hypot(dx, dz)) continue;
      if (edges.length >= 6000) return [];
      edges.push({ x, z, dx, dz, layer, cuts: [] });
    }
  }

  const vertices = new Map<string, Vertex>();
  function cut(edge: Edge, fraction: number) {
    const x = edge.x + edge.dx * fraction, z = edge.z + edge.dz * fraction;
    // Round the lookup key only, so a crossing shared by several lines has one vertex.
    const key = Math.round(x * 1000) + ',' + Math.round(z * 1000);
    let vertex = vertices.get(key);
    if (!vertex) {
      vertex = { x, z, links: [], cost: Infinity, estimate: Infinity };
      vertices.set(key, vertex);
    }
    edge.cuts.push(vertex);
    return vertex;
  }
  function snap(x: number, z: number) {
    let best = MAX_SNAP, segment: Edge | undefined, fraction = 0;
    for (const e of edges) {
      const t = Math.min(1, Math.max(0, ((x - e.x) * e.dx + (z - e.z) * e.dz) / (e.dx ** 2 + e.dz ** 2)));
      const gap = Math.hypot(e.x + t * e.dx - x, e.z + t * e.dz - z);
      if (gap < best) { best = gap; segment = e; fraction = t; }
    }
    return segment && cut(segment, fraction);
  }
  const start = snap(sx, sz), end = snap(tx, tz);
  if (!start || !end || start === end) return [];

  // The map stores long strokes, often without nodes at intersections. Split at
  // crossings, except on flyovers where only explicit shared vertices are safe.
  edges.sort((a, b) => a.x - b.x);
  let budget = 300000;
  for (let i = 0; i < edges.length; i++) {
    const a = edges[i]!;
    cut(a, 0);
    cut(a, 1);
    for (let j = i + 1; j < edges.length; j++) {
      const b = edges[j]!;
      if (b.x > a.x + a.dx) break;
      if (--budget < 0) return [];
      const det = a.dx * b.dz - a.dz * b.dx;
      if (!det || a.layer >= 4 || b.layer >= 4) continue;
      const x = b.x - a.x, z = b.z - a.z;
      const t = (x * b.dz - z * b.dx) / det, u = (x * a.dz - z * a.dx) / det;
      if (t >= 0 && t <= 1 && u >= 0 && u <= 1) b.cuts.push(cut(a, t));
    }
    a.cuts.sort((p, q) => (p.x - q.x) * a.dx + (p.z - q.z) * a.dz);
    for (let k = 1; k < a.cuts.length; k++) {
      const p = a.cuts[k - 1]!, q = a.cuts[k]!;
      if (p !== q) { p.links.push(q); q.links.push(p); }
    }
  }

  // A* with an admissible straight-line estimate and a limit on implausible detours.
  const open = new Set([start]);
  start.cost = 0;
  for (let n = 0; open.size && n < 3000; n++) {
    let next: Vertex | undefined;
    for (const v of open) if (!next || v.estimate < next.estimate) next = v;
    if (!next) break;
    if (next === end) {
      const path: Point[] = [to];
      for (let v: Vertex | undefined = end; v; v = v.prev) {
        if ((v === end && Math.hypot(v.x - tx, v.z - tz) < .001) ||
            (v === start && Math.hypot(v.x - sx, v.z - sz) < .001)) continue;
        path.push([v.x / SCALE, v.z / SCALE]);
      }
      path.push(from);
      return path.reverse();
    }
    open.delete(next);
    for (const v of next.links) {
      const cost = next.cost + distance(next, v);
      if (cost >= v.cost) continue;
      v.estimate = cost + distance(v, end);
      if (v.estimate > Math.max(3 * direct, direct + 200)) continue;
      v.cost = cost;
      v.prev = next;
      open.add(v);
    }
  }
  return [];
}
