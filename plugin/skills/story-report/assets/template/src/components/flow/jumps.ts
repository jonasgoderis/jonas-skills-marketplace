import type { Point } from "./types"

/*
 * Line jumps: where two lines cross, one of them draws a small arc over the other, as the "arc" line jump of draw.io does.
 * The rules:
 * - At a crossing exactly one of the two lines jumps. A horizontal piece jumps over a vertical piece.
 *   When both pieces lie in the same direction class (for example two slanted pieces), the line that is drawn later jumps.
 * - Lines that meet at a shared end (a join into the same shape) do not cross. So a crossing close to the end of a line gets no jump.
 * - A jump needs room. A crossing close to a corner of the jumping line, or close to another jump on the same piece, gets no jump.
 * The jumps are computed once per drawing, not while the diagram moves.
 */

/** The radius of the arc, in the units of the drawing. */
export const JUMP_RADIUS = 5.5
/** A crossing closer than this to the end of a line is a join, not a crossing. */
const END_CLEARANCE = 9
/** A jump needs at least this distance to a corner of its own line. Close to a corner the arc is drawn smaller. */
const CORNER_CLEARANCE = 4
/** Two jumps on the same piece need at least this distance between them. */
const JUMP_GAP = 7

/** One jump of a line: on which piece it lies, and how far from the start of that piece. */
export type Jump = { segment: number; at: number }
export type Line = { id: string; points: Point[] }

type Hit = { a: number; b: number; sa: number; sb: number; ta: number; tb: number; p: Point }

function cross(p: Point, q: Point, r: Point, s: Point): { t: number; u: number } | null {
  const d1x = q.x - p.x, d1y = q.y - p.y, d2x = s.x - r.x, d2y = s.y - r.y
  const den = d1x * d2y - d1y * d2x
  // Parallel pieces (also pieces on the same line) do not cross.
  if (Math.abs(den) < 1e-9) return null
  const t = ((r.x - p.x) * d2y - (r.y - p.y) * d2x) / den
  const u = ((r.x - p.x) * d1y - (r.y - p.y) * d1x) / den
  if (t < 0 || t > 1 || u < 0 || u > 1) return null
  return { t, u }
}
// On which side of the line through r and s the point p lies: -1, 0 (on the line) or 1.
function side(p: Point, r: Point, s: Point): number {
  const v = (s.x - r.x) * (p.y - r.y) - (s.y - r.y) * (p.x - r.x)
  return Math.abs(v) < 1e-6 * (1 + Math.hypot(s.x - r.x, s.y - r.y)) ? 0 : Math.sign(v)
}
/**
 * The piece that ends at point `i` of the line meets another piece (from r to s) at the fraction t of its length.
 * When the meeting point is a corner of the line, the line passes only if the points before and after the corner lie on different sides.
 */
function passes(pts: Point[], i: number, t: number, r: Point, s: Point): boolean {
  const len = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y)
  let before = pts[i - 1], after = pts[i]
  if (t * len < 0.5) {
    if (i - 2 < 0) return true
    before = pts[i - 2]
  } else if ((1 - t) * len < 0.5) {
    if (i + 1 >= pts.length) return true
    after = pts[i + 1]
  } else return true
  const a = side(before, r, s), b = side(after, r, s)
  return a !== 0 && b !== 0 && a !== b
}
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
const horizontal = (a: Point, b: Point) => Math.abs(b.x - a.x) >= Math.abs(b.y - a.y)

/** Every place where two different lines cross, without the joins at the ends of the lines. */
export function crossingsOf(lines: Line[]): Hit[] {
  const hits: Hit[] = []
  for (let a = 0; a < lines.length; a++) {
    const A = lines[a].points
    for (let b = a + 1; b < lines.length; b++) {
      const B = lines[b].points
      for (let i = 1; i < A.length; i++) {
        for (let j = 1; j < B.length; j++) {
          const c = cross(A[i - 1], A[i], B[j - 1], B[j])
          if (!c) continue
          const p = { x: A[i - 1].x + (A[i].x - A[i - 1].x) * c.t, y: A[i - 1].y + (A[i].y - A[i - 1].y) * c.t }
          // A crossing at the end of one of the two lines is a join or a shared start.
          const ends = [A[0], A[A.length - 1], B[0], B[B.length - 1]]
          if (ends.some((e) => dist(e, p) < END_CLEARANCE)) continue
          // A line that turns exactly on another line, and then runs along it, joins that line. That is not a crossing.
          // It is a crossing only when the line really passes to the other side.
          if (!passes(A, i, c.t, B[j - 1], B[j]) || !passes(B, j, c.u, A[i - 1], A[i])) continue
          // Two lines that meet at a corner of both and then run together are a join, not a crossing.
          if ([A[i - 1], A[i]].some((v) => dist(v, p) < 1) && [B[j - 1], B[j]].some((v) => dist(v, p) < 1)) continue
          // Two lines that turn at the same corner touch there. The same point is found on two pieces: keep it once.
          if (hits.some((h) => h.a === a && h.b === b && dist(h.p, p) < 1)) continue
          hits.push({ a, b, sa: i - 1, sb: j - 1, ta: c.t, tb: c.u, p })
        }
      }
    }
  }
  return hits
}

/** The jumps of every line of a drawing, by the id of the line. */
export function jumpsOf(lines: Line[]): Map<string, Jump[]> {
  const out = new Map<string, Jump[]>()
  const add = (line: number, segment: number, t: number) => {
    const pts = lines[line].points
    const p = pts[segment], q = pts[segment + 1]
    const len = dist(p, q)
    const at = len * t
    // No room next to a corner of the line itself.
    if (at < CORNER_CLEARANCE || len - at < CORNER_CLEARANCE) return false
    const list = out.get(lines[line].id) ?? []
    // The line already jumps at this very place: it crosses two lines that lie on top of each other. One arc is enough.
    if (list.some((j) => j.segment === segment && Math.abs(j.at - at) < 1.5)) return true
    // No room next to another jump on the same piece.
    if (list.some((j) => j.segment === segment && Math.abs(j.at - at) < JUMP_GAP)) return false
    list.push({ segment, at })
    out.set(lines[line].id, list)
    return true
  }
  for (const h of crossingsOf(lines)) {
    const A = lines[h.a].points, B = lines[h.b].points
    const ha = horizontal(A[h.sa], A[h.sa + 1]), hb = horizontal(B[h.sb], B[h.sb + 1])
    // A horizontal piece jumps over a vertical piece. Otherwise the later line jumps.
    const first = ha && !hb ? "a" : hb && !ha ? "b" : "b"
    const ok = first === "a" ? add(h.a, h.sa, h.ta) : add(h.b, h.sb, h.tb)
    // When the chosen line has no room for the jump, the other line jumps, if it has room.
    if (!ok) first === "a" ? add(h.b, h.sb, h.tb) : add(h.a, h.sa, h.ta)
  }
  for (const list of out.values()) list.sort((x, y) => x.segment - y.segment || x.at - y.at)
  return out
}

/**
 * The SVG path of a line with its jumps. Without jumps it is the plain line through the points.
 * `radius` is the wanted radius of the arcs. An arc is drawn smaller when a corner or another jump is close.
 */
export function pathWithJumps(pts: Point[], jumps: Jump[] | undefined, radius = JUMP_RADIUS): string {
  const r2 = (n: number) => Math.round(n * 100) / 100
  let d = `M${pts[0].x},${pts[0].y}`
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i - 1], q = pts[i]
    const mine = jumps?.filter((j) => j.segment === i - 1)
    if (mine?.length) {
      const len = dist(p, q)
      const ux = (q.x - p.x) / len, uy = (q.y - p.y) / len
      // The arc bends upwards on a horizontal piece, and to the right on a vertical piece.
      const sweep = ux > 0.01 || (Math.abs(ux) <= 0.01 && uy > 0) ? 1 : 0
      mine.forEach((j, k) => {
        const before = k > 0 ? (j.at - mine[k - 1].at) / 2 - 0.5 : j.at - 1
        const after = k < mine.length - 1 ? (mine[k + 1].at - j.at) / 2 - 0.5 : len - j.at - 1
        const r = Math.max(1.5, Math.min(radius, before, after))
        d += ` L${r2(p.x + ux * (j.at - r))},${r2(p.y + uy * (j.at - r))}`
        d += ` A${r2(r)},${r2(r)} 0 0 ${sweep} ${r2(p.x + ux * (j.at + r))},${r2(p.y + uy * (j.at + r))}`
      })
    }
    d += ` L${q.x},${q.y}`
  }
  return d
}

/**
 * The radius of the arcs at a zoom level of the diagram. At zoom 1 it is the normal radius.
 * In a zoomed-out diagram the arc is drawn larger, so that it stays visible. The value moves in steps, so a line is not drawn again at every small zoom change.
 */
export function jumpRadiusAt(zoom: number): number {
  const wanted = Math.min(18, Math.max(JUMP_RADIUS, 4.5 / Math.max(zoom, 0.05)))
  return Math.round(wanted * 2) / 2
}
