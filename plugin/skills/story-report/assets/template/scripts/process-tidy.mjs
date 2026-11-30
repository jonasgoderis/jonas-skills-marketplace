// Tidies a process drawing after the conversion from draw.io, and checks the result.
// draw.io gives the place of every shape and the points of every line. A drawing made by hand has small faults:
// two shapes that should share one axis differ by a few pixels, a line runs behind a shape, a label has no room.
// This file repairs those faults with rules, so `npm run sync:flows` gives the same clean result every time.
//
// The order of the work:
//   1. Align: a shape moves a few pixels, so it shares the axis of the shape that it is connected to.
//   2. Space: every shape keeps its size, and the distances between the shapes grow.
//   3. Route: every line is drawn again between the new places. A line that ran behind a shape gets a new way.
//   4. Labels: every line label gets a place where it covers no shape, no other label and no other line.
// The meaning of the drawing does not change: no shape and no line is added or removed, and no line gets another start or end.

const SNAP = 12            // Two centres that differ by this many pixels or less should be the same.
const cx = (n) => n.x + n.w / 2
const cy = (n) => n.y + n.h / 2
const within = (v, a, b) => v >= a - 0.01 && v <= b + 0.01
const isShape = (n) => n.type === "process" && n.kind !== "feature"
const isLight = (n) => isShape(n) && n.kind !== "step"
const inflate = (n, by) => ({ x: n.x - by, y: n.y - by, w: n.w + 2 * by, h: n.h + 2 * by })
const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h

// The size of a line label on the screen: 11 px text, a little padding.
export function labelSize(labelLines) {
  return { w: Math.max(...labelLines.map((l) => l.length), 1) * 5.9 + 14, h: labelLines.length * 13.75 + 6 }
}

// True when the segment a-b runs through the inside of a box. A line along the border does not count.
function crosses(a, b, box, margin = 2) {
  const x0 = Math.min(a.x, b.x), x1 = Math.max(a.x, b.x), y0 = Math.min(a.y, b.y), y1 = Math.max(a.y, b.y)
  return x1 > box.x + margin && x0 < box.x + box.w - margin && y1 > box.y + margin && y0 < box.y + box.h - margin
}

// The length that two segments share when they lie on the same line. 0 when they do not.
function shared(a1, a2, b1, b2) {
  const horizontal = (p, q) => Math.abs(p.y - q.y) < 0.01, vertical = (p, q) => Math.abs(p.x - q.x) < 0.01
  if (horizontal(a1, a2) && horizontal(b1, b2) && Math.abs(a1.y - b1.y) <= 3)
    return Math.max(0, Math.min(Math.max(a1.x, a2.x), Math.max(b1.x, b2.x)) - Math.max(Math.min(a1.x, a2.x), Math.min(b1.x, b2.x)))
  if (vertical(a1, a2) && vertical(b1, b2) && Math.abs(a1.x - b1.x) <= 3)
    return Math.max(0, Math.min(Math.max(a1.y, a2.y), Math.max(b1.y, b2.y)) - Math.max(Math.min(a1.y, a2.y), Math.min(b1.y, b2.y)))
  return 0
}

// Removes double points and points in the middle of a straight part.
function simplify(points) {
  const out = []
  for (const p of points) {
    const q = { x: Math.round(p.x * 2) / 2, y: Math.round(p.y * 2) / 2 }
    const last = out[out.length - 1]
    if (last && last.x === q.x && last.y === q.y) continue
    const before = out[out.length - 2]
    if (before && ((before.x === last.x && last.x === q.x) || (before.y === last.y && last.y === q.y))) out.pop()
    out.push(q)
  }
  return out
}

// Point where a line leaves box b towards point p. Returns the point on the border, and a corner when the point is not in front of a side.
function exitTowards(b, p) {
  if (within(p.x, b.x, b.x + b.w)) return [{ x: p.x, y: p.y < cy(b) ? b.y : b.y + b.h }]
  if (within(p.y, b.y, b.y + b.h)) return [{ x: p.x < cx(b) ? b.x : b.x + b.w, y: p.y }]
  return [{ x: p.x < cx(b) ? b.x : b.x + b.w, y: cy(b) }, { x: p.x, y: cy(b) }]
}

// The way of a line between two shapes, through the points that the drawing gives.
function route(a, b, way) {
  if (way.length) {
    const [s, sc] = exitTowards(a, way[0])
    const [t, tc] = exitTowards(b, way[way.length - 1])
    return [s, ...(sc ? [sc] : []), ...way, ...(tc ? [tc] : []), t]
  }
  // No points: a straight line when the two shapes stand above or next to each other. The line takes the centre of the smaller shape.
  const straightAt = (lowA, sizeA, lowB, sizeB) => {
    const from = Math.max(lowA, lowB), to = Math.min(lowA + sizeA, lowB + sizeB)
    if (from > to) return null
    const first = sizeA <= sizeB ? lowA + sizeA / 2 : lowB + sizeB / 2, second = sizeA <= sizeB ? lowB + sizeB / 2 : lowA + sizeA / 2
    // A line needs a little distance from the corner of a shape.
    const ok = (v) => v >= from + Math.min(8, (to - from) / 2) && v <= to - Math.min(8, (to - from) / 2)
    return ok(first) ? first : ok(second) ? second : (from + to) / 2
  }
  const x = straightAt(a.x, a.w, b.x, b.w)
  if (x !== null) return cy(a) < cy(b) ? [{ x, y: a.y + a.h }, { x, y: b.y }] : [{ x, y: a.y }, { x, y: b.y + b.h }]
  const y = straightAt(a.y, a.h, b.y, b.h)
  if (y !== null) return cx(a) < cx(b) ? [{ x: a.x + a.w, y }, { x: b.x, y }] : [{ x: a.x, y }, { x: b.x + b.w, y }]
  return [{ x: cx(b) > cx(a) ? a.x + a.w : a.x, y: cy(a) }, { x: cx(b), y: cy(a) }, { x: cx(b), y: cy(b) > cy(a) ? b.y : b.y + b.h }]
}

/**
 * Tidies the shapes and the lines of one process drawing. It changes `nodes` and `edges` in place.
 * Every edge must carry `way`: the points that draw.io gives for the line, without the start and the end.
 * `fx` and `fy` say how much the distances between the centres of the shapes grow.
 */
export function tidyProcess(nodes, edges, { fx = 1.12, fy = 1.22 } = {}) {
  const byId = new Map(nodes.map((n) => [n.id, n]))
  const shapes = nodes.filter(isShape)
  const features = nodes.filter((n) => n.type === "process" && n.kind === "feature")
  const move = (n, dx, dy) => {
    n.x += dx
    n.y += dy
    for (const f of features) if (f.owner === n.id) { f.x += dx; f.y += dy }
    for (const stop of leaves.get(n.id) ?? []) { stop.x += dx; stop.y += dy }
  }
  // The end point of a branch belongs to the shape that it hangs on. It moves with that shape.
  const leaves = new Map()
  const leafOf = new Map()
  for (const e of edges) {
    const stop = byId.get(e.target)
    if (stop.kind !== "stop" || edges.some((o) => o !== e && (o.source === stop.id || o.target === stop.id))) continue
    leaves.set(e.source, [...(leaves.get(e.source) ?? []), stop])
    leafOf.set(stop.id, e.source)
  }
  // A move is refused when it brings the shape against a shape that it did not touch before.
  const free = (n, dx, dy) => {
    const before = inflate(n, 7), after = inflate({ ...n, x: n.x + dx, y: n.y + dy }, 7)
    return !nodes.some((o) => o !== n && o.type === "process" && o.owner !== n.id && n.owner !== o.id && leafOf.get(o.id) !== n.id && leafOf.get(n.id) !== o.id && hit(after, o) && !hit(before, o))
  }

  // ---- 1. Align ----
  // Two connected shapes above each other should have the same centre line. The same holds for two shapes next to each other.
  // A decision or a start or end point moves to the step. Of two steps, the smaller one moves. A shape moves only once per direction.
  const done = { x: new Set(), y: new Set() }
  const sizeOf = (axis) => (axis === "x" ? "w" : "h")
  const centreOf = (axis) => (axis === "x" ? cx : cy)
  // Two shapes stand in line on an axis when their ranges on that axis overlap.
  const inLine = (a, b, axis) => Math.min(a[axis] + a[sizeOf(axis)], b[axis] + b[sizeOf(axis)]) - Math.max(a[axis], b[axis]) > 0
  const align = (mover, other, axis) => {
    const delta = centreOf(axis)(other) - centreOf(axis)(mover)
    const dx = axis === "x" ? delta : 0, dy = axis === "y" ? delta : 0
    if (Math.abs(delta) > 0.01 && !free(mover, dx, dy)) return false
    move(mover, dx, dy)
    done[axis].add(mover.id)
    done[axis].add(other.id)
    return true
  }
  const pairs = edges.map((e) => ({ e, a: byId.get(e.source), b: byId.get(e.target) })).filter(({ a, b }) => isShape(a) && isShape(b))
  const near = (a, b, axis) => Math.abs(centreOf(axis)(a) - centreOf(axis)(b)) <= SNAP && inLine(a, b, axis)
  for (const axis of ["x", "y"]) {
    // First the steps: of two connected steps, the smaller one moves.
    for (const { a, b } of pairs) {
      if (isLight(a) || isLight(b) || !near(a, b, axis)) continue
      if (Math.abs(centreOf(axis)(a) - centreOf(axis)(b)) < 0.01) continue
      // A step that is already in line with a direct neighbour stays there. Then the other step moves.
      const pinned = (n) => pairs.some((p) => !p.e.way.length && (p.a === n || p.b === n) && inLine(p.a, p.b, axis) && Math.abs(centreOf(axis)(p.a) - centreOf(axis)(p.b)) < 0.01)
      for (const [mover, other] of a[sizeOf(axis)] <= b[sizeOf(axis)] ? [[a, b], [b, a]] : [[b, a], [a, b]])
        if (!done[axis].has(mover.id) && !pinned(mover) && align(mover, other, axis)) break
    }
    // Then the decisions and the start and end points. Each one moves to a step, or to a decision that already has its place.
    // A direct line without corners counts first, then the wider shape.
    for (let pass = 0; pass < 4; pass++) {
      for (const light of shapes.filter(isLight)) {
        if (done[axis].has(light.id)) continue
        // A shape that is already in line with a direct neighbour stays there: a line must meet a diamond at its point.
        const off = (p) => (Math.abs(centreOf(axis)(p.other) - centreOf(axis)(light)) < 0.01 ? 1 : 0)
        const options = pairs
          .filter(({ a, b }) => a === light || b === light)
          .map(({ e, a, b }) => ({ e, other: a === light ? b : a }))
          .filter(({ other }) => near(light, other, axis) && (!isLight(other) || done[axis].has(other.id) || pass === 3))
          .sort((p, q) => p.e.way.length - q.e.way.length || off(q) - off(p) || q.other[sizeOf(axis)] - p.other[sizeOf(axis)])
        for (const { other } of options) if (align(light, other, axis)) break
      }
    }
  }
  // The end point of a branch stands next to or under its shape. It takes the centre line of that shape.
  for (const { e, a, b } of pairs) {
    if (b.kind !== "stop" || e.way.length) continue
    const dx = cx(a) - cx(b), dy = cy(a) - cy(b)
    if (Math.abs(dy) <= 45 && Math.abs(dy) < Math.abs(dx) && free(b, 0, dy)) move(b, 0, dy)
    else if (Math.abs(dx) <= 45 && Math.abs(dx) < Math.abs(dy) && free(b, dx, 0)) move(b, dx, 0)
  }

  // A point of a line that lies almost on the centre line of its start or end shape moves onto that line.
  // The points that follow on the same straight part move with it, so the part stays straight.
  const pull = (way, fromStart, axis, value) => {
    const list = fromStart ? way : [...way].reverse()
    const old = list[0][axis]
    for (const p of list) {
      if (Math.abs(p[axis] - old) > 0.01) break
      p[axis] = value
    }
  }
  for (const e of edges) {
    if (!e.way.length) continue
    for (const [node, fromStart] of [[byId.get(e.source), true], [byId.get(e.target), false]]) {
      if (!isShape(node)) continue
      const p = fromStart ? e.way[0] : e.way[e.way.length - 1]
      if (Math.abs(p.x - cx(node)) <= SNAP + 2 && Math.abs(p.x - cx(node)) > 0.01 && !within(p.y, node.y, node.y + node.h)) pull(e.way, fromStart, "x", cx(node))
      else if (Math.abs(p.y - cy(node)) <= SNAP + 2 && Math.abs(p.y - cy(node)) > 0.01 && !within(p.x, node.x, node.x + node.w)) pull(e.way, fromStart, "y", cy(node))
    }
  }

  // A direct line between two shapes that stand above each other goes down first. The spacing must not change that.
  for (const e of edges) {
    const a = byId.get(e.source), b = byId.get(e.target)
    e.direct = e.way.length ? null : inLine(a, b, "x") ? "v" : inLine(a, b, "y") ? "h" : null
  }

  // ---- 2. Space ----
  // A line that enters a shape away from its centre keeps that distance to the centre.
  const anchors = []
  for (const e of edges) {
    if (!e.way.length) continue
    for (const [node, fromStart] of [[byId.get(e.source), true], [byId.get(e.target), false]]) {
      if (node.type === "lane") continue
      const p = fromStart ? e.way[0] : e.way[e.way.length - 1]
      if (within(p.x, node.x, node.x + node.w)) anchors.push({ e, node, fromStart, axis: "x", offset: p.x - cx(node) })
      else if (within(p.y, node.y, node.y + node.h)) anchors.push({ e, node, fromStart, axis: "y", offset: p.y - cy(node) })
    }
  }
  const hang = new Map([...leafOf].map(([id, on]) => [id, { dx: cx(byId.get(id)) - cx(byId.get(on)), dy: cy(byId.get(id)) - cy(byId.get(on)) }]))
  const ox = Math.min(...nodes.map((n) => n.x)), oy = Math.min(...nodes.map((n) => n.y))
  const sx = (x) => ox + (x - ox) * fx, sy = (y) => oy + (y - oy) * fy
  for (const n of nodes) {
    if (n.type === "lane") {
      // A track grows with the shapes inside it.
      const x2 = sx(n.x + n.w), y2 = sy(n.y + n.h)
      n.x = sx(n.x); n.y = sy(n.y); n.w = x2 - n.x; n.h = y2 - n.y
    } else if ((n.type === "process" && n.kind === "feature" && n.owner) || leafOf.has(n.id)) continue
    else move(n, sx(cx(n)) - cx(n), sy(cy(n)) - cy(n))
  }
  // The end point of a branch moved with its shape. Its distance to that shape grows like every other distance.
  for (const [id, was] of hang) {
    const stop = byId.get(id), on = byId.get(leafOf.get(id))
    stop.x = cx(on) + was.dx * fx - stop.w / 2
    stop.y = cy(on) + was.dy * fy - stop.h / 2
  }
  for (const e of edges) for (const p of e.way) { p.x = sx(p.x); p.y = sy(p.y) }
  for (const a of anchors) pull(a.e.way, a.fromStart, a.axis, (a.axis === "x" ? cx(a.node) : cy(a.node)) + a.offset)

  // A line that runs along the top of a track would strike through the name of the track. It moves to just above the track.
  for (const lane of nodes.filter((n) => n.type === "lane")) {
    const strip = laneTitle(lane)
    for (const e of edges)
      for (let i = 1; i < e.way.length; i++) {
        const p = e.way[i - 1], q = e.way[i]
        if (Math.abs(p.y - q.y) > 0.01 || p.y <= strip.y - 2 || p.y >= strip.y + strip.h) continue
        if (Math.max(p.x, q.x) <= strip.x || Math.min(p.x, q.x) >= strip.x + strip.w) continue
        p.y = q.y = lane.y - 14
      }
  }

  // The end point of a branch stands directly next to its decision. It moves away until the answer on the line has room.
  for (const e of edges) {
    const a = byId.get(e.source), b = byId.get(e.target)
    if (b.kind !== "stop" || e.way.length || !e.label.length || edges.some((o) => o !== e && (o.source === b.id || o.target === b.id))) continue
    const need = labelSize(e.label).w + 22
    const side = hit({ ...a, x: -1e6, w: 2e6 }, b)   // next to each other
    if (!side) continue
    const gap = cx(b) > cx(a) ? b.x - (a.x + a.w) : a.x - (b.x + b.w)
    if (gap >= need) continue
    const dx = (need - gap) * (cx(b) > cx(a) ? 1 : -1)
    if (free(b, dx, 0)) move(b, dx, 0)
    // The track around the end point keeps it inside.
    for (const lane of nodes.filter((n) => n.type === "lane")) {
      if (!hit(lane, b)) continue
      if (b.x < lane.x + 12) { const grow = lane.x + 12 - b.x; lane.x -= grow; lane.w += grow }
      if (b.x + b.w > lane.x + lane.w - 12) lane.w = b.x + b.w + 12 - lane.x
    }
  }

  // ---- 3. Route ----
  for (const e of edges) {
    const a = byId.get(e.source), b = byId.get(e.target)
    let points = route(a, b, e.way)
    // After the spacing the two shapes no longer stand in line. The line keeps its first direction and then turns into the side of the target.
    if (e.direct === "v" && !inLine(a, b, "x") && !inLine(a, b, "y"))
      points = [{ x: cx(a), y: cy(b) > cy(a) ? a.y + a.h : a.y }, { x: cx(a), y: cy(b) }, { x: cx(b) > cx(a) ? b.x : b.x + b.w, y: cy(b) }]
    if (e.direct === "h" && !inLine(a, b, "x") && !inLine(a, b, "y"))
      points = [{ x: cx(b) > cx(a) ? a.x + a.w : a.x, y: cy(a) }, { x: cx(b), y: cy(a) }, { x: cx(b), y: cy(b) > cy(a) ? b.y : b.y + b.h }]
    e.points = simplify(points)
    delete e.direct
  }
  const owned = (e, n) => n.kind === "feature" && (n.owner === e.source || n.owner === e.target)
  const through = (e, points, onlyShapes = true) => {
    let count = 0
    for (const n of nodes) {
      if (n.type !== "process" || n.id === e.source || n.id === e.target || (onlyShapes ? !isShape(n) : owned(e, n))) continue
      for (let i = 1; i < points.length; i++) if (crosses(points[i - 1], points[i], n)) { count++; break }
    }
    return count
  }
  // Two lines on the same stretch are fine when they join on their way into the same shape. Every other shared stretch is a fault.
  const overlaps = (e, points) => {
    let count = 0
    for (const o of edges) {
      if (o === e) continue
      for (let i = 1; i < points.length; i++)
        for (let j = 1; j < o.points.length; j++) {
          if (shared(points[i - 1], points[i], o.points[j - 1], o.points[j]) <= 20) continue
          if (o.target === e.target || o.source === e.source) continue
          count++
        }
    }
    return count
  }
  // The room above a shape, up to the next shape.
  const roomAbove = (b) => {
    const above = shapes.filter((n) => n !== b && n.y + n.h <= b.y && n.x < b.x + b.w && b.x < n.x + n.w).map((n) => b.y - (n.y + n.h))
    return above.length ? Math.min(...above) : 60
  }
  for (const e of edges) {
    const a = byId.get(e.source), b = byId.get(e.target)
    if (!isShape(a) || !isShape(b)) continue
    // A line needs a new way when it runs through a shape, or when it enters its target on the stretch where another line leaves that shape.
    const last = e.points.slice(-2)
    const clash = edges.some((o) => o !== e && o.source === e.target && shared(last[0], last[1], o.points[0], o.points[1]) > 20)
    if (!through(e, e.points) && !clash) continue
    const bad = through(e, e.points) * 10 + overlaps(e, e.points)
    const down = cy(b) > cy(a), right = cx(b) > cx(a)
    const joinY = b.y - Math.min(30, roomAbove(b) / 2)
    const options = []
    // Down or up first, then into the side of the target.
    if (!within(cx(a), b.x, b.x + b.w) && !within(cy(b), a.y, a.y + a.h))
      options.push([{ x: cx(a), y: down ? a.y + a.h : a.y }, { x: cx(a), y: cy(b) }, { x: cx(a) < cx(b) ? b.x : b.x + b.w, y: cy(b) }])
    // Sideways first, then into the top or the bottom of the target.
    if (!within(cx(b), a.x, a.x + a.w) && !within(cy(a), b.y, b.y + b.h))
      options.push([{ x: right ? a.x + a.w : a.x, y: cy(a) }, { x: cx(b), y: cy(a) }, { x: cx(b), y: down ? b.y : b.y + b.h }])
    // Out of the bottom, then to the line that enters the target from above. The line joins the other lines into the target there.
    if (a.y + a.h < joinY) options.push([{ x: cx(a), y: a.y + a.h }, { x: cx(a), y: joinY }, { x: cx(b), y: joinY }, { x: cx(b), y: b.y }])
    // The same way as before, but the last part enters the target from above.
    const p = e.points
    if (p.length >= 3 && Math.abs(p[p.length - 1].y - p[p.length - 2].y) < 0.01)
      options.push([...p.slice(0, -2), { x: p[p.length - 2].x, y: joinY }, { x: cx(b), y: joinY }, { x: cx(b), y: b.y }])
    let best = { points: e.points, cost: bad }
    for (const option of options) {
      const points = simplify(option)
      const cost = through(e, points) * 10 + overlaps(e, points)
      if (cost < best.cost) best = { points, cost }
    }
    e.points = best.points
  }

  // ---- 4. Labels ----
  placeProcessLabels(nodes, edges)
  for (const n of nodes) for (const k of ["x", "y", "w", "h"]) n[k] = Math.round(n[k] * 2) / 2
  for (const e of edges) delete e.way
}

// The strip at the top of a track where its name stands.
const laneTitle = (n) => ({ x: n.x, y: n.y, w: Math.min(n.w, (n.title.length + (n.note ? Math.min(n.note.length, 40) : 0)) * 7 + 40), h: 30 })

function area(a, b) {
  return Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y))
}

// The boxes that a line label must not cover: the shapes, the text of the drawing and the names of the tracks.
function obstacles(nodes) {
  return nodes.flatMap((n) => {
    if (n.type === "lane") return [laneTitle(n)]
    // The small end point of a branch has its name under it.
    if (n.kind === "stop") return [inflate(n, 3), ...(n.title ? [{ x: cx(n) - n.title.length * 2.6, y: n.y + n.h, w: n.title.length * 5.2, h: 12 }] : [])]
    if (n.type === "text") return [{ x: n.x, y: n.y - 4, w: Math.max(n.w, 60), h: Math.max(n.h, 28) }]
    return [inflate(n, 3)]
  })
}

function placeProcessLabels(nodes, edges) {
  const blocks = obstacles(nodes)
  const trails = new Map(edges.map((e) => {
    const out = []
    for (let i = 1; i < e.points.length; i++) {
      const a = e.points[i - 1], b = e.points[i]
      const steps = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / 6))
      for (let k = 0; k <= steps; k++) out.push({ x: a.x + ((b.x - a.x) * k) / steps, y: a.y + ((b.y - a.y) * k) / steps })
    }
    return [e, out]
  }))
  const placed = []
  // The labels on short lines first: they have the least choice.
  const length = (e) => e.points.slice(1).reduce((s, p, i) => s + Math.hypot(p.x - e.points[i].x, p.y - e.points[i].y), 0)
  const order = edges.filter((e) => e.label.length).sort((a, b) => length(a) - length(b))
  for (const e of order) {
    // A long label on a short line is split in two lines.
    const parts = e.points.slice(1).map((p, i) => ({ l: Math.hypot(p.x - e.points[i].x, p.y - e.points[i].y), flat: Math.abs(p.y - e.points[i].y) < 0.01 }))
    const flat = Math.max(0, ...parts.filter((s) => s.flat).map((s) => s.l)), upright = Math.max(0, ...parts.filter((s) => !s.flat).map((s) => s.l))
    // The width of a label only matters on a flat part. On an upright part with enough room the label stays on one line.
    if (e.label.length === 1 && upright < 34 && labelSize(e.label).w > flat - 16 && /\s/.test(e.label[0])) {
      const text = e.label[0], words = text.split(/\s+/)
      let cut = 1, bestDiff = Infinity
      for (let i = 1; i < words.length; i++) {
        const diff = Math.abs(words.slice(0, i).join(" ").length - words.slice(i).join(" ").length)
        if (diff < bestDiff) { bestDiff = diff; cut = i }
      }
      e.label = [words.slice(0, cut).join(" "), words.slice(cut).join(" ")]
    }
    const { w, h } = labelSize(e.label)
    const wanted = (e.labelPos + 1) / 2
    const total = length(e)
    let best = null
    for (let f = 0.04; f <= 0.961; f += 0.01) {
      // The point at this part of the line, and the straight part that it lies on.
      let rest = total * f, c = e.points[0], seg = 0
      for (let i = 1; i < e.points.length; i++) {
        const a = e.points[i - 1], b = e.points[i], l = Math.hypot(b.x - a.x, b.y - a.y)
        if (rest <= l || i === e.points.length - 1) {
          const r = l ? Math.min(1, rest / l) : 0
          c = { x: a.x + (b.x - a.x) * r, y: a.y + (b.y - a.y) * r }
          seg = i
          break
        }
        rest -= l
      }
      const box = { x: c.x - w / 2, y: c.y - h / 2, w, h }
      // The label should lie on one straight part, not over a corner of the line.
      const a = e.points[seg - 1], b = e.points[seg]
      const horizontal = Math.abs(a.y - b.y) < 0.01
      const fits = horizontal ? box.x >= Math.min(a.x, b.x) + 2 && box.x + w <= Math.max(a.x, b.x) - 2 : box.y >= Math.min(a.y, b.y) + 2 && box.y + h <= Math.max(a.y, b.y) - 2
      let crossed = 0
      for (const [other, points] of trails) if (other !== e) for (const p of points) if (p.x > box.x && p.x < box.x + w && p.y > box.y && p.y < box.y + h) crossed++
      const cost =
        blocks.reduce((s, o) => s + area(box, o), 0) * 40 + placed.reduce((s, o) => s + area(inflate(box, 3), o), 0) * 80 + crossed * 2000 + (fits ? 0 : 1500) + Math.abs(f - wanted) * 400
      if (!best || cost < best.cost) best = { cost, c, box }
    }
    e.labelAt = { x: Math.round(best.c.x), y: Math.round(best.c.y) }
    placed.push(best.box)
  }
}

/**
 * Checks a tidy process drawing and returns the faults that are left, per kind.
 * The converter prints the counts, so a new version of a drawing shows at once where it needs attention.
 */
export function checkProcess(nodes, edges) {
  const byId = new Map(nodes.map((n) => [n.id, n]))
  const name = (n) => n.code || n.title || n.kind || n.type
  const out = { nearMiss: [], slanted: [], offCentre: [], offPoint: [], throughShape: [], behindOwnLabel: [], sharedStretch: [], joins: [], labelOnLabel: [], labelOnShape: [], labelOnLine: [], axis: [] }
  for (const e of edges) {
    const p = e.points, a = byId.get(e.source), b = byId.get(e.target)
    for (let i = 1; i < p.length; i++) {
      const dx = Math.abs(p[i].x - p[i - 1].x), dy = Math.abs(p[i].y - p[i - 1].y)
      if (dx > 0 && dy > 0) (Math.min(dx, dy) <= SNAP ? out.nearMiss : out.slanted).push(`${e.id} part ${i}: dx ${dx}, dy ${dy}`)
    }
    for (const n of nodes) {
      if (n.type !== "process" || n === a || n === b) continue
      if (!p.some((q, i) => i && crosses(p[i - 1], q, n))) continue
      if (n.kind === "feature" && (n.owner === a.id || n.owner === b.id)) out.behindOwnLabel.push(`${e.id} (${name(a)} -> ${name(b)}) behind "${n.title}"`)
      else out.throughShape.push(`${e.id} (${name(a)} -> ${name(b)}) through ${name(n)}`)
    }
    // A line must meet a diamond at one of its four points.
    for (const [n, q] of [[a, p[0]], [b, p[p.length - 1]]]) {
      if (!["decision", "parallel", "inclusive"].includes(n.kind)) continue
      const tip = (Math.abs(q.x - cx(n)) < 0.6 && (Math.abs(q.y - n.y) < 0.6 || Math.abs(q.y - n.y - n.h) < 0.6)) || (Math.abs(q.y - cy(n)) < 0.6 && (Math.abs(q.x - n.x) < 0.6 || Math.abs(q.x - n.x - n.w) < 0.6))
      if (!tip) out.offPoint.push(`${e.id} at ${name(n)}: ${q.x},${q.y}`)
    }
    // A straight line between two shapes should leave or enter at least one of them in the centre.
    if (p.length === 2 && isShape(a) && isShape(b)) {
      const vertical = p[0].x === p[1].x
      const da = Math.abs(vertical ? p[0].x - cx(a) : p[0].y - cy(a)), db = Math.abs(vertical ? p[1].x - cx(b) : p[1].y - cy(b))
      if (da > 0.5 && db > 0.5 && Math.min(da, db) <= SNAP + 2) out.offCentre.push(`${e.id} (${name(a)} -> ${name(b)}): ${da} and ${db} from the centres`)
    }
    if (isShape(a) && isShape(b)) {
      for (const [d, axis] of [[cx(a) - cx(b), "x"], [cy(a) - cy(b), "y"]]) {
        const size = axis === "x" ? "w" : "h"
        const inLine = Math.min(a[axis] + a[size], b[axis] + b[size]) - Math.max(a[axis], b[axis]) > 0
        if (inLine && Math.abs(d) > 0.01 && Math.abs(d) <= SNAP) out.axis.push(`${name(a)} / ${name(b)}: ${axis} differs ${Math.abs(d)}`)
      }
    }
  }
  for (let i = 0; i < edges.length; i++)
    for (let j = i + 1; j < edges.length; j++) {
      const e = edges[i], o = edges[j]
      let most = 0
      for (let k = 1; k < e.points.length; k++) for (let m = 1; m < o.points.length; m++) most = Math.max(most, shared(e.points[k - 1], e.points[k], o.points[m - 1], o.points[m]))
      if (most <= 20) continue
      ;(e.target === o.target || e.source === o.source ? out.joins : out.sharedStretch).push(`${e.id} / ${o.id}: ${most}`)
    }
  const labels = edges.filter((e) => e.label.length && e.labelAt).map((e) => { const { w, h } = labelSize(e.label); return { e, x: e.labelAt.x - w / 2, y: e.labelAt.y - h / 2, w, h } })
  const blocks = obstacles(nodes.filter((n) => n.type !== "lane")).concat(nodes.filter((n) => n.type === "lane").map(laneTitle))
  for (let i = 0; i < labels.length; i++) {
    for (let j = i + 1; j < labels.length; j++) if (area(labels[i], labels[j]) > 1) out.labelOnLabel.push(`"${labels[i].e.label.join(" ")}" / "${labels[j].e.label.join(" ")}"`)
    if (blocks.some((o) => area(labels[i], o) > 4)) out.labelOnShape.push(`"${labels[i].e.label.join(" ")}" (${labels[i].e.id})`)
    for (const o of edges) {
      if (o === labels[i].e) continue
      const l = labels[i]
      if (o.points.some((q, k) => k && crosses(o.points[k - 1], q, l, 1))) out.labelOnLine.push(`"${l.e.label.join(" ")}" (${l.e.id}) on line ${o.id}`)
    }
  }
  return out
}
