// The parts of flows.json that follow from other parts: the steps and the timeline (from the labels),
// and the route of an edge without points. Used by drawio-to-flow.mjs and by the flow-chat dev plugin.

// ---------- step parsing ----------
// A label line that starts with step numbers: "6a. ...", "3. + 11. ...", "4. / 9. / 16. ...", "No: 13. ...",
// "4, 5, 6, 11. ...", "Q2. ..." (Q = the QA assistant track, played after the main steps).
const TOKEN = String.raw`Q?\d{1,2}[a-z]?`
const STEP_LINE = new RegExp(String.raw`^\s*(?:[A-Za-z]+:\s*)?((?:${TOKEN}\s*[.,]?\s*(?:[+/,&·]\s*)?)+?)\.\s+(.*)$`)
const SPLIT = new RegExp(String.raw`\s·\s(?=(?:[A-Za-z]+:\s*)?${TOKEN}\.\s)`)
function stepKey(raw) {
  const m = raw.match(/^(Q?)(\d{1,2})([a-z]?)$/)
  const num = (m[1] ? 100 : 0) + +m[2]
  return { key: raw, num, sub: m[3], track: m[1] ? "qa" : "main" }
}
export function parseSteps(labelLines) {
  const steps = []
  let current = []
  for (const line of labelLines.flatMap((l) => l.split(SPLIT))) {
    const m = line.match(STEP_LINE)
    if (m && /\d/.test(m[1])) {
      const keys = [...m[1].matchAll(new RegExp(TOKEN, "g"))].map((x) => stepKey(x[0]))
      current = keys.map((k) => ({ ...k, text: m[2] }))
      steps.push(...current)
    } else if (current.length) {
      for (const s of current) s.text += " " + line
    }
  }
  return steps
}

// ---------- geometry ----------
function box(n) { return { x: n.x, y: n.y, w: n.w, h: n.h, cx: n.x + n.w / 2, cy: n.y + n.h / 2 } }
const within = (v, a, b) => v >= a && v <= b
// Point where an orthogonal edge leaves box b towards point p. Returns [anchor, optional corner].
function exitTowards(b, p) {
  if (within(p.x, b.x, b.x + b.w)) return [{ x: p.x, y: p.y < b.cy ? b.y : b.y + b.h }]
  if (within(p.y, b.y, b.y + b.h)) return [{ x: p.x < b.cx ? b.x : b.x + b.w, y: p.y }]
  return [{ x: p.x < b.cx ? b.x : b.x + b.w, y: b.cy }, { x: p.x, y: b.cy }]
}
export function route(src, tgt, wps) {
  const a = box(src), b = box(tgt)
  if (wps.length) {
    const [s, sc] = exitTowards(a, wps[0])
    const [t, tc] = exitTowards(b, wps[wps.length - 1])
    return [s, ...(sc ? [sc] : []), ...wps, ...(tc ? [tc] : []), t]
  }
  // no waypoints: straight if the boxes overlap on one axis, otherwise one corner
  const ox = [Math.max(a.x, b.x), Math.min(a.x + a.w, b.x + b.w)]
  if (ox[0] <= ox[1]) {
    const x = (ox[0] + ox[1]) / 2
    return a.cy < b.cy ? [{ x, y: a.y + a.h }, { x, y: b.y }] : [{ x, y: a.y }, { x, y: b.y + b.h }]
  }
  const oy = [Math.max(a.y, b.y), Math.min(a.y + a.h, b.y + b.h)]
  if (oy[0] <= oy[1]) {
    const y = (oy[0] + oy[1]) / 2
    return a.cx < b.cx ? [{ x: a.x + a.w, y }, { x: b.x, y }] : [{ x: a.x, y }, { x: b.x + b.w, y }]
  }
  const s = { x: b.cx > a.cx ? a.x + a.w : a.x, y: a.cy }
  const t = { x: b.cx, y: b.cy > a.cy ? b.y : b.y + b.h }
  return [s, { x: b.cx, y: a.cy }, t]
}

// ---------- steps and timeline ----------
// Numbered boxes ("5. Call the model", or a list of "1. ..." lines in an orchestrator box) also take part.
const STEP_TONES = new Set(["model", "code", "risk", "plain", "warm"])

// Sets node.steps for numbered boxes and diamonds.
export function nodeSteps(nodes) {
  for (const n of nodes) {
    if (!((n.type === "box" && STEP_TONES.has(n.tone)) || n.type === "diamond")) continue
    n.steps = [n.title, ...(n.body ?? [])].filter(Boolean).flatMap((l) => parseSteps([l]))
  }
}

// One frame per step number; 6a and 6b share frame 6.
export function buildTimeline(nodes, edges) {
  const frames = new Map()
  const add = (s, item) => {
    if (!frames.has(s.num)) frames.set(s.num, [])
    frames.get(s.num).push({ key: s.key, sub: s.sub, track: s.track, text: s.text, ...item })
  }
  for (const e of edges) for (const s of e.steps) add(s, { edge: e.id, source: e.source, target: e.target })
  for (const n of nodes) for (const s of n.steps ?? []) add(s, { node: n.id })
  return [...frames.entries()].sort((a, b) => a[0] - b[0]).map(([num, items]) => ({
    num, label: items[0].track === "qa" ? "Q" + (num - 100) : String(num), track: items[0].track,
    items: items.sort((a, b) => a.sub.localeCompare(b.sub)),
  }))
}

// Recomputes everything that follows from the labels and positions of a flow that was edited by hand.
// An edge with an empty points array gets a route. Edges whose source or target no longer exists are dropped.
export function deriveFlow(flow) {
  const byId = new Map(flow.nodes.map((n) => [n.id, n]))
  flow.edges = flow.edges.filter((e) => byId.has(e.source) && byId.has(e.target))
  for (const e of flow.edges) {
    e.label ??= []
    e.steps = parseSteps(e.label)
    if (!e.points?.length) e.points = route(byId.get(e.source), byId.get(e.target), [])
  }
  for (const n of flow.nodes) delete n.steps
  nodeSteps(flow.nodes)
  flow.timeline = buildTimeline(flow.nodes, flow.edges)
  return flow
}
