// Turns tabs of draw.io files into src/content/flows/flows.json for the diagram viewer of the report.
//
// Usage: node scripts/drawio-to-flow.mjs [path/to/folder/with/the/drawio/files]
// Without an argument the script reads the folder "diagrams.folder" of report.config.json.
// That path is relative to the project root. The argument replaces it.
// With an empty list "diagrams.sources" the script writes { "flows": [] } and stops.
//
// ---------- The settings: "diagrams" in report.config.json ----------
// {
//   "diagrams": {
//     "folder": "diagrams",                 the folder with the draw.io files, relative to the project root
//     "sources": [ <one entry per draw.io file>, see below ]
//   }
// }
//
// JSON has no regular expressions. Wherever an option below says "pattern", write { "pattern": "^Start of the name" }
// (an optional "flags" key holds the flags, for example "i"). The script turns it into a RegExp.
//
// An entry of "sources" has these keys:
//   file       Required. The draw.io file, relative to the folder. It can be in a folder next to it ("../Other/file.drawio").
//   tabs       Required. The tabs of the file that the report shows. Each is the exact name of a tab,
//              or { "pattern": "..." } when the name holds a version number. A name that is not found gives a warning.
//   c4         true for a file with C4 model diagrams (people, systems, containers). The shapes get the C4 look of the report
//              (src/components/flow/c4.tsx). The legend and the notes box of the drawing are left out, and the viewer draws its own legend.
//   process    An object, for a file that holds a process drawing (steps, decisions, tracks). See "process" below.
//              A tab of a process drawing becomes one flow, named by process.name.
//   noteIds    { "pattern": "..." }. It names loose boxes that are notes of the team, by their id, next to the boxes
//              inside the frame with the title "Notes", which are always notes. A note leaves the canvas and goes to the notes panel.
//              A box that is part of the flow (it has a step number, or a line with a label) stays on the canvas, with a warning.
//   notes      An object with one key per tab name. A tab that is a key also loses its draft stamp in the line under its title
//              ("copied from the FigJam board", "draft 2026-01-31", or a date alone). The full line stays in `workingSubtitle`.
//              The value is an object with these optional keys:
//                ids    Ids of loose boxes that only the working view shows. They get `internal: true`.
//                also   Ids of loose boxes that are notes too, in addition to what noteIds finds.
//                lines  An object { "<box id>": { "pattern": "..." } }. The matching part of the text of the box is removed in the
//                       reader view. The box keeps all its text in `workingBody`, which the working view shows.
//              Use {} for a tab that has no such settings but must lose its draft stamp.
//
// The key "process" of a source has these keys:
//   name         Required. The name of the flow in flows.json. A section asks for the diagram by this name.
//   title        The title that the report shows. The default is the title in the drawing.
//   hint         The line under the diagram that tells what Play does.
//   skipLayers   Names of layers of the drawing that the report leaves out (layers the team made for itself).
//   skipIds      { "pattern": "..." }. Shapes whose id matches are left out (legend, helper boxes, tables).
//                Pictures inside the drawing are always left out, with the lines that point at them.
//   areas        The parts that the reader can zoom to. A list of { "name": "...", "ids": ["id", ...], "pad": 30 }.
//                Each part is the box around the listed shapes, with `pad` units of room around it.
//                A step can also be named by its number: "B10:2" is the second step with the number B10.
//   play         The order of the steps that Play follows. A list of ids. A list inside the list is a group of steps that run together.
//   toBe         true for a drawing without layers, that marks its shapes by colour (three kinds of step,
//                small round labels with features, small green labels with the pain points that a step addresses).
//   painLayer    The layer with the red rectangles over steps that have a pain point. The default is "Pain points".
//   keepCaps     Words in capitals that keep their capitals when a step name is written as a sentence (["RFI", "BOM"]).
//   replace      A list of { "pattern": "...", "flags": "gi", "with": "text" }. It rewrites working terms in the texts of a
//                toBe drawing, for example a code name of the product.
//   kindLine     { "pattern": "..." }. A line at the top of a toBe step that only says which kind of step it is. The report removes it.
//   dropText     A list of { "pattern": "..." }. Parts of texts that are removed from every text of a process drawing,
//                for example internal remarks.
// Tags such as "[RI]", "[!]", "(*)" and "(PP-15)" are always removed from the texts of a process drawing.
//
// Example with a C4 file, a file with a flow tab and notes, and a process file:
//   {
//     "diagrams": {
//       "folder": "diagrams",
//       "sources": [
//         { "file": "Architecture.drawio", "tabs": ["Containers"], "c4": true },
//         {
//           "file": "Flows.drawio",
//           "tabs": ["Ingestion", { "pattern": "^Search v\\d+" }],
//           "noteIds": { "pattern": "^n\\d+$" },
//           "notes": { "Ingestion": { "ids": ["n1"], "lines": { "n2": { "pattern": "\\s*Open point\\." } } } }
//         },
//         {
//           "file": "Process.drawio",
//           "tabs": [{ "pattern": "^Process" }],
//           "process": {
//             "name": "Order process",
//             "skipLayers": ["Comments"],
//             "skipIds": { "pattern": "^(legend|bg-)" },
//             "areas": [{ "name": "Intake", "ids": ["s1", "s2"], "pad": 40 }],
//             "play": ["s1", "s2", ["s3", "s4"]]
//           }
//         }
//       ]
//     }
//   }
//
// After a change in a drawing, run "npm run sync:flows" and read the warnings. A warning names an id or a tab that is gone.
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { XMLParser } from "fast-xml-parser"
import { buildTimeline, nodeSteps, parseSteps, route } from "./flow-derive.mjs"
import { checkProcess, tidyProcess } from "./process-tidy.mjs"

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, "..")
const output = path.resolve(root, "src/content/flows/flows.json")

// ---------- the settings ----------
// A value { "pattern": "...", "flags": "i" } in the JSON becomes a RegExp. Everything else stays as it is.
const toRegExp = (v) => (v && typeof v === "object" && typeof v.pattern === "string" ? new RegExp(v.pattern, v.flags ?? "") : v)
const configFile = path.resolve(root, "report.config.json")
const settings = fs.existsSync(configFile) ? (JSON.parse(fs.readFileSync(configFile, "utf8")).diagrams ?? {}) : {}
const folder = process.argv[2] ? path.resolve(process.argv[2]) : path.resolve(root, settings.folder ?? "diagrams")
const SOURCES = (settings.sources ?? []).map((src) => ({
  ...src,
  tabs: (src.tabs ?? []).map(toRegExp),
  noteIds: toRegExp(src.noteIds),
  notes: src.notes
    ? Object.fromEntries(
        Object.entries(src.notes).map(([tab, n]) => [tab, { ...n, lines: Object.fromEntries(Object.entries(n.lines ?? {}).map(([id, p]) => [id, toRegExp(p)])) }]),
      )
    : undefined,
  process: src.process
    ? {
        ...src.process,
        skipLayers: src.process.skipLayers ?? [],
        skipIds: toRegExp(src.process.skipIds) ?? /(?!)/,
        areas: src.process.areas ?? [],
        play: src.process.play ?? [],
        replace: (src.process.replace ?? []).map((r) => ({ re: new RegExp(r.pattern, r.flags ?? "gi"), with: r.with ?? "" })),
        kindLine: toRegExp(src.process.kindLine),
        dropText: (src.process.dropText ?? []).map(toRegExp),
        keepCaps: src.process.keepCaps ?? [],
      }
    : undefined,
}))

// ---------- text helpers ----------
const ENT = {
  lt: "<", gt: ">", amp: "&", quot: '"', apos: "'", nbsp: " ",
  middot: "·", ndash: "–", mdash: "—", rarr: "→", larr: "←", harr: "↔", sect: "§", hellip: "…",
  lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", deg: "°", times: "×",
}
function decode(s) {
  return s.replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e) => {
    if (e[0] === "#") return String.fromCodePoint(e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10))
    return ENT[e.toLowerCase()] ?? m
  })
}
// HTML label -> plain lines. <br> and block tags become line breaks.
function lines(html) {
  if (!html) return []
  const t = String(html)
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(div|p|li)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
  return decode(t).split("\n").map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean)
}
// HTML label -> { title, body }: the first <b> segment is the title.
function titled(html) {
  const s = String(html ?? "")
  const m = s.match(/^\s*<b[^>]*>([\s\S]*?)<\/b>/i)
  if (m) return { title: lines(m[1]).join(" "), body: lines(s.slice(m[0].length)) }
  const all = lines(s)
  return { title: all[0] ?? "", body: all.slice(1) }
}
// Takes the notes out of `nodes` and `edges` (both lists change) and returns them in reading order:
// from top to bottom, and from left to right inside a row.
function takeNotes(nodes, edges, byId, rule, tab) {
  const frame = nodes.find((n) => n.type === "group" && n.title === "Notes")
  // A box can lie inside the frame in the drawing without being its child in the data. So the position decides too.
  const inFrame = (n) => frame && n.id !== frame.id && (n.parent === frame.id || (n.x >= frame.x && n.y >= frame.y && n.x + n.w <= frame.x + frame.w && n.y + n.h <= frame.y + frame.h))
  const touching = (n) => edges.filter((e) => e.source === n.id || e.target === n.id)
  const picked = []
  for (const n of nodes) {
    if (n.type !== "box" && n.type !== "text") continue
    const framed = inFrame(n)
    const named = !n.parent && ((rule.ids && rule.ids.test(n.id)) || rule.also.includes(n.id))
    if (!framed && !named) continue
    // A box with a step number, or with a line that carries a label or a step, is part of the flow.
    if (n.steps?.length || touching(n).some((e) => e.label.length || e.steps.length)) {
      if (named) console.warn(`not a note, it is part of the flow in ${tab}: ${n.id}`)
      continue
    }
    picked.push({ node: n, framed })
  }
  for (const id of rule.also) if (!picked.some((p) => p.node.id === id)) console.warn(`note not found in ${tab}: ${id}`)
  const ids = new Set(picked.map((p) => p.node.id))
  const out = []
  const seen = new Set()
  // Rows of 40 units: two notes that stand next to each other are in the same row, also when one starts a little lower.
  picked.sort((a, b) => Math.round(a.node.y / 40) - Math.round(b.node.y / 40) || a.node.x - b.node.x)
  for (const { node: n, framed } of picked) {
    // The first bold part of the text of a box is its title. A note without one is plain text.
    const bold = /^\s*<b[^>]*>/i.test(String(byId.get(n.id)?.value ?? ""))
    const whole = (body) => (bold ? body : [n.title, ...body].filter(Boolean))
    const body = whole(n.body ?? [])
    const about = touching(n).map((e) => (e.source === n.id ? e.target : e.source)).find((id) => !ids.has(id))
    const key = [bold ? n.title : "", ...body].join("\n")
    // The same note twice in one drawing is shown once.
    if (seen.has(key)) { console.warn(`the same note twice in ${tab}: ${n.id}`); continue }
    seen.add(key)
    out.push({
      id: n.id,
      title: bold ? n.title : "",
      body,
      ...(n.workingBody ? { workingBody: whole(n.workingBody) } : {}),
      internal: framed || n.internal === true,
      ...(about ? { about } : {}),
    })
  }
  // The notes, the frame "Notes" and the lines of the notes leave the drawing.
  if (frame) ids.add(frame.id)
  for (let i = nodes.length - 1; i >= 0; i--) if (ids.has(nodes[i].id)) nodes.splice(i, 1)
  for (let i = edges.length - 1; i >= 0; i--) if (ids.has(edges[i].source) || ids.has(edges[i].target)) edges.splice(i, 1)
  return out
}
// The legend of a drawing. A legend leaves the canvas and goes to the list `legend` of the flow. The viewer shows that list
// in a side panel, opened with the button "Legend". What counts as a legend:
// - the loose box with the id "legend" (its first line is "Legend"). Each line of it explains a colour, a line style or a sign;
// - a small key inside a frame: the shape "leg_dot" (a small box in the colour that it explains) with the text "leg_t" next to it.
// A line of the legend box can explain two things ("red = safety, grey = flow in a service"). Then it becomes two entries.
// Each entry gets a `mark` that the viewer draws as a small sample: a line or a box in the colour of the drawing, or the sign itself.
// A line that only the working view shows (it is in `workingBody` but not in `body`) gets `internal: true`.
const LEGEND_COLOUR = "red|grey|orange|purple|blue|green"
const LEGEND_KEY = new RegExp(`^(dashed)?\\s*(${LEGEND_COLOUR})?\\s*(box|line)?\\s*= `)
// The colour of a box in the words of the legend, as the tone of a box. "red" is always a box: no line of a drawing is red.
const LEGEND_BOX_TONE = { purple: "model", red: "risk", green: "ok", grey: "code", orange: "warm", blue: "info" }
function legendEntries(line) {
  // "🧠 model · </> code, deterministic" holds two signs. "a = x, b = y" holds two keys.
  const parts = []
  for (const piece of line.split(" · ")) {
    let rest = piece.trim()
    for (;;) {
      const cut = [...rest.matchAll(/, /g)].map((m) => m.index).find((i) => LEGEND_KEY.test(rest.slice(i + 2)) && /^(dashed|red|grey|orange|purple|blue|green)/.test(rest.slice(i + 2)))
      if (cut === undefined) break
      parts.push(rest.slice(0, cut))
      rest = rest.slice(cut + 2)
    }
    parts.push(rest)
  }
  const text = (t) => t.charAt(0).toUpperCase() + t.slice(1)
  return parts.filter(Boolean).map((part) => {
    const key = part.match(LEGEND_KEY)
    if (key && (key[1] || key[2])) {
      const [all, dashed, colour, shape] = key
      const meaning = text(part.slice(all.length))
      const box = shape === "box" || colour === "red"
      return box
        ? { mark: { kind: "box", tone: colour ? LEGEND_BOX_TONE[colour] : "plain", ...(dashed ? { dashed: true } : {}) }, text: meaning }
        : { mark: { kind: "line", tone: colour ?? "grey", ...(dashed ? { dashed: true } : {}) }, text: meaning }
    }
    // A sign at the start: an emoji or "</>". "💰 = cost lever" has an equals sign after it.
    const sign = part.match(/^(<\/>|\p{Extended_Pictographic}️?)\s*(?:=\s*)?(.+)$/u)
    if (sign) return { mark: { kind: "symbol", text: sign[1] }, text: text(sign[2]) }
    return { text: text(part) }
  })
}
function takeLegend(nodes, tab) {
  const out = []
  const gone = new Set()
  const box = nodes.find((n) => n.id === "legend" && n.type === "box" && /^legend$/i.test(n.title ?? ""))
  if (box) {
    const client = new Set(box.body ?? [])
    for (const line of box.workingBody ?? box.body ?? []) {
      for (const entry of legendEntries(line)) out.push(client.has(line) && !box.internal ? entry : { ...entry, internal: true })
    }
    gone.add(box.id)
  }
  // The small keys inside a frame. The text starts with "= ".
  for (const dot of nodes.filter((n) => /^leg_dot/.test(n.id) && n.type === "box")) {
    const label = nodes.find((n) => n.id === dot.id.replace("leg_dot", "leg_t") && n.parent === dot.parent)
    if (!label) { console.warn(`legend key without a text in ${tab}: ${dot.id}`); continue }
    const meaning = [label.title, ...(label.body ?? [])].join(" ").replace(/^=\s*/, "").trim()
    out.push({ mark: { kind: "box", tone: dot.tone ?? "plain" }, text: meaning.charAt(0).toUpperCase() + meaning.slice(1), ...(dot.internal || label.internal ? { internal: true } : {}) })
    gone.add(dot.id).add(label.id)
  }
  for (let i = nodes.length - 1; i >= 0; i--) if (gone.has(nodes[i].id)) nodes.splice(i, 1)
  return out
}
function style(s) {
  const o = {}
  for (const part of String(s ?? "").split(";")) {
    if (!part) continue
    const i = part.indexOf("=")
    if (i < 0) o[part] = true
    else o[part.slice(0, i)] = part.slice(i + 1)
  }
  return o
}

// ---------- colour mapping to theme tones ----------
const FILL_TONE = {
  "#e7ddff": "model", "#f5f5f5": "code", "#ffecbd": "note", "#c6e4ff": "info",
  "#ffc7c2": "risk", "#cdf4d3": "ok", "#ffe0c2": "warm", "#ffffff": "plain",
}
const STROKE_TONE = {
  "#eb8019": "orange", "#3d99ff": "blue", "#9747ff": "purple", "#14ae5c": "green",
}

// ---------- C4 model diagrams ----------
// A C4 tab is drawn with people, systems and containers. The viewer gives each kind its own design.
// This part finds the kind of every shape, drops the boxes that the report replaces, and places the line labels.

// The kind of a C4 shape. It comes from the C4 data that draw.io stores with the shape ("c4Type"),
// or, for a shape without that data, from the person shape and from the text in square brackets, such as "[External system]".
function c4Of(cell, st) {
  const fill = String(st.fillColor ?? "").toLowerCase()
  if (cell.c4Type) {
    const type = cell.c4Type
    const text = { title: cell.c4Name ?? "", description: cell.c4Description ?? "" }
    if (type === "SystemScopeBoundary" || type === "ContainerScopeBoundary")
      return { type: "boundary", scope: "internal", title: cell.c4Name ?? "", role: sentence(cell.c4Application ?? "") }
    if (/person/i.test(type)) return { type: "c4", kind: "person", scope: /external/i.test(type) ? "external" : "internal", role: /external/i.test(type) ? "Person, external" : "Person", ...text }
    if (/container|component/i.test(type)) return { type: "c4", kind: "container", scope: "internal", role: sentence(type), technology: cell.c4Technology ?? "", ...text }
    // The system that the diagram is about has the C4 blue fill in draw.io. Every other system is grey there.
    return { type: "c4", kind: "system", scope: fill === "#1061b0" ? "focus" : "internal", role: sentence(type), ...text }
  }
  const person = /c4\.person/.test(String(st.shape ?? ""))
  const all = lines(cell.value)
  const at = all.findIndex((l) => /^\[.*\]$/.test(l))
  if (!person && at < 0) return null
  // "[Existing system · out of date]" gives the role "Existing system" and the note "out of date".
  const [role = person ? "Person" : "", note = ""] = at >= 0 ? all[at].slice(1, -1).split(" · ") : []
  const title = (at >= 0 ? all.slice(0, at) : all.slice(0, 1)).join(" ")
  const description = (at >= 0 ? all.slice(at + 1) : all.slice(1)).join(" ")
  const scope = /external/i.test(role) ? "external" : "internal"
  return { type: "c4", kind: person ? "person" : "system", scope, role, ...(note ? { note } : {}), title, description }
}
// "Software System" -> "Software system".
const sentence = (t) => (t ? t[0].toUpperCase() + t.slice(1).toLowerCase() : "")

// A straight line between two boxes, from border to border. draw.io draws a line without a route style this way.
function straight(a, b) {
  const ca = { x: a.x + a.w / 2, y: a.y + a.h / 2 }, cb = { x: b.x + b.w / 2, y: b.y + b.h / 2 }
  const clip = (box, from, to) => {
    const dx = to.x - from.x, dy = to.y - from.y
    const tx = dx ? box.w / 2 / Math.abs(dx) : Infinity, ty = dy ? box.h / 2 / Math.abs(dy) : Infinity
    const t = Math.min(tx, ty)
    return { x: from.x + dx * t, y: from.y + dy * t }
  }
  return [clip(a, ca, cb), clip(b, cb, ca)]
}

// Places the label of every line where it covers no shape and no other label.
// The viewer shows a label larger when the diagram is zoomed out, so the size here is the largest size on screen.
function placeLabels(nodes, edges, solid = (n) => n.type === "c4") {
  const SCALE = 1.8
  // A label keeps some distance from a shape, so its text never sits against a border.
  const boxes = nodes.filter(solid).map((n) => ({ x: n.x - 16, y: n.y - 16, w: n.w + 32, h: n.h + 32 }))
  // Points along every line. A label should not lie on the line of another relation, because it would look as if it belongs to that line.
  const trail = (pts) => {
    const out = []
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i]
      const steps = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / 14))
      for (let k = 0; k <= steps; k++) out.push({ x: a.x + ((b.x - a.x) * k) / steps, y: a.y + ((b.y - a.y) * k) / steps })
    }
    return out
  }
  const trails = new Map(edges.map((e) => [e, trail(e.points)]))
  const inside = (box, p) => p.x >= box.x && p.x <= box.x + box.w && p.y >= box.y && p.y <= box.y + box.h
  const overlap = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y))
  const along = (pts, f) => {
    const seg = pts.slice(1).map((p, i) => Math.hypot(p.x - pts[i].x, p.y - pts[i].y))
    let rest = seg.reduce((s, l) => s + l, 0) * f
    for (let i = 0; i < seg.length; i++) {
      if (rest <= seg[i] || i === seg.length - 1) {
        const r = seg[i] ? Math.min(1, rest / seg[i]) : 0
        return { x: pts[i].x + (pts[i + 1].x - pts[i].x) * r, y: pts[i].y + (pts[i + 1].y - pts[i].y) * r }
      }
      rest -= seg[i]
    }
    return pts[0]
  }
  const placed = []
  // Long labels first: they are the hardest to place.
  const order = [...edges].filter((e) => e.label.length).sort((a, b) => b.label.join("").length - a.label.join("").length)
  for (const e of order) {
    // Zoomed out, the label leaves out the technology in square brackets. That is the size to place.
    const shown = e.label.filter((l) => !/^\[.*\]$/.test(l))
    const w = (Math.max(...shown.map((l) => l.length), 1) * 6.4 + 18) * SCALE, h = (shown.length * 15 + 10) * SCALE
    const wanted = (e.labelPos + 1) / 2
    let best = null
    for (let f = 0.08; f <= 0.921; f += 0.02) {
      const c = along(e.points, f)
      const box = { x: c.x - w / 2, y: c.y - h / 2, w, h }
      // The points of the other lines that the label would cover.
      let crossed = 0
      for (const [other, points] of trails) if (other !== e) for (const p of points) if (inside(box, p)) crossed++
      const cost =
        boxes.reduce((s, b) => s + overlap(box, b), 0) * 4 + placed.reduce((s, b) => s + overlap(box, b), 0) * 6 + crossed * 900 + Math.abs(f - wanted) * 300
      if (!best || cost < best.cost) best = { cost, c, box }
    }
    e.labelAt = { x: Math.round(best.c.x), y: Math.round(best.c.y) }
    placed.push(best.box)
  }
}

// ---------- Process drawings ----------
// A process drawing shows the steps of a way of working, with decisions, tracks and the people who do each step.
// The viewer gives a step, a decision and a track their own design. This part reads them from the drawing
// and leaves out everything that the team wrote for itself.

// The settings of the process drawing that is being converted (see "process" at the top of this file).
// The text helpers below read them. The function convertProcess sets them.
let CFG = { replace: [], dropText: [], kindLine: undefined, keepCaps: [] }

// The tags that the drawing uses for its sources and notes, for example "[RI]" (an interview), "[!]" (a pain point note)
// and "(PP-15)" (the id of a pain point). They mean nothing to a reader of the report, so the texts lose them.
const clean = (t) =>
  CFG.dropText
    .reduce((text, re) => text.replace(re, ""), String(t ?? ""))
    .replace(/\[(?:[A-Z]{2,3}|!)\]/g, "")
    .replace(/\(\*\)/g, "")
    .replace(/\(PP-\d+\)/g, "")
    .replace(/\s+/g, " ")
    .replace(/\s+([,.;:])/g, "$1")
    .replace(/[·\s]+$/g, "")
    .trim()
// A to-be drawing can use working names and working terms of the team. The setting "replace" rewrites them for the report.
const product = (t) => CFG.replace.reduce((text, r) => text.replace(r.re, r.with), String(t ?? ""))
// The drawing writes the names of steps in capitals. The report writes them as a sentence, and keeps the words of "keepCaps" in capitals.
function sentenceCase(t) {
  const keep = CFG.keepCaps
  // Only a word in capitals changes. The first letter of the name becomes a capital again.
  const out = t.replace(/[A-Z][A-Z]+/g, (word) => (keep.includes(word) ? word : word.toLowerCase()))
  const short = keep.find((word) => out.toLowerCase().startsWith(word.toLowerCase() + " "))
  return short ? out : out.replace(/^(\s*)(\S)/, (m, a, b) => a + b.toUpperCase())
}
// The label of a step: the bold part is "B2 · NAME", the italic part is the role, the rest is the detail.
function stepText(html, toBe = false) {
  const s = String(html ?? "")
  const bold = s.match(/<b[^>]*>([\s\S]*?)<\/b>/i)
  // The role is the italic part. It runs to the end of the label, because the drawing sometimes closes the italic tag too early.
  const role = s.match(/<i[^>]*>([\s\S]*)$/i)
  let rest = s
  if (bold) rest = rest.replace(bold[0], "")
  if (role) rest = rest.replace(role[0], "")
  const head = clean(lines(bold ? bold[1] : s).join(" "))
  const at = head.indexOf(" · ")
  // "B2 · GO / NO GO DECISION" gives the code "B2" and the name. A track has a letter as its code ("A"). A name without a code keeps an empty code.
  // The to-be drawing also has a step that stands for two numbers: "B5–B6".
  const coded = at > 0 && (toBe ? /^[A-Z]?\d*[a-z]?(–[A-Z]?\d+[a-z]?)?$/ : /^[A-Z]?\d*[a-z]?$/).test(head.slice(0, at))
  if (toBe) {
    const name = coded ? head.slice(at + 3) : head
    return {
      code: coded ? head.slice(0, at) : "",
      // The product name is put in after the change of capitals, so its own capitals stay.
      title: product(sentenceCase(name)),
      detail: lines(rest).map(clean).filter((l) => l && !CFG.kindLine?.test(l)).map(product),
      role: role ? product(clean(lines(role[1]).join(" "))) : "",
    }
  }
  return {
    code: coded ? head.slice(0, at) : "",
    title: sentenceCase(coded ? head.slice(at + 3) : head),
    detail: lines(rest).map(clean).filter(Boolean),
    role: role ? clean(lines(role[1]).join(" ")) : "",
  }
}

function convertProcess(d, source, cells, byId, offset) {
  const cfg = source.process
  CFG = cfg
  // A layer is a cell directly under the root. Its value is the name of the layer.
  const layerOf = (c) => {
    let p = c
    while (p && p.parent !== "0" && byId.get(p.parent)) p = byId.get(p.parent)
    return p ? String(p.value ?? "") : ""
  }
  const nodes = [], edges = []
  let title = d.name
  const marks = []   // the red rectangles that the drawing lays over a step with a pain point
  const badges = []  // the small red labels with the ids of the pain points
  const solved = []  // the small green labels of the to-be drawing: the pain points that a step addresses
  for (const c of cells) {
    if (c.vertex !== "1" || c.visible === "0" || c.parent === "0") continue
    const st = style(c.style), g = c.mxGeometry ?? {}
    const o = offset(c.parent)
    const base = { id: c.id, x: +(g.x ?? 0) + o.x, y: +(g.y ?? 0) + o.y, w: +(g.width ?? 0), h: +(g.height ?? 0) }
    const layer = layerOf(c)
    if (cfg.skipLayers.includes(layer)) continue
    if (c.id === "title") { title = clean(lines(c.value)[0] ?? title); continue }
    if (cfg.skipIds.test(c.id)) continue
    // A picture inside the drawing is a photo or a scan. The report never takes it over.
    if (st.image || st.shape === "image") continue
    const fill = String(st.fillColor ?? "").toLowerCase()
    if (layer === (cfg.painLayer ?? "Pain points")) {
      const text = lines(c.value).join(" ")
      if (/^(PP-\d+\s*)+$/.test(text)) badges.push({ ...base, ids: text.match(/PP-\d+/g) })
      else if (!text) marks.push(base)
      continue
    }
    const text = lines(c.value)
    if (cfg.toBe && !st.ellipse && !st.rhombus) {
      // A small green label names the pain points of today that a step addresses.
      if (fill === "#d5e8d4" && /^(PP-\d+\s*)+$/.test(text.join(" "))) { solved.push({ ...base, ids: text.join(" ").match(/PP-\d+/g) }); continue }
      // A small round label is a feature of the product. A filled one is in the first release, a dashed one comes later.
      if (st.arcSize === "50") {
        const later = st.dashed === "1"
        const name = product(clean(text.join(" ")).replace(/^◆\s*/, "").replace(/\s*\(later\)$/i, ""))
        nodes.push({ ...base, type: "process", kind: "feature", title: name, detail: [], later })
        continue
      }
    }
    if (st.text) {
      nodes.push({ ...base, type: "text", title: "", body: text.map(clean) })
    } else if (st.rhombus) {
      const label = clean(text.join(" "))
      const kind = label === "+" ? "parallel" : label === "O" ? "inclusive" : "decision"
      nodes.push({ ...base, type: "process", kind, title: kind === "decision" ? label : "", detail: [] })
    } else if (st.ellipse) {
      // A small circle ends a branch. A large one is the start or the end of the process.
      nodes.push({ ...base, type: "process", kind: base.w < 60 ? "stop" : "terminal", title: clean(text.join(" ")), detail: [] })
    } else if (layer === "Background" || (cfg.toBe && st.dashed === "1" && base.w >= 500 && base.h >= 500)) {
      // A box in the background layer is a track, or a part of a track. Its first bold part is its name.
      // The to-be drawing has no layers. There a track is a large dashed box.
      const t = stepText(c.value, cfg.toBe)
      const name = t.code ? `${t.code} · ${t.title}` : t.title
      nodes.push({ ...base, type: "lane", title: name, note: [t.role, ...t.detail.map((l) => l.replace(/^[–·\s]+/, ""))].filter(Boolean).join(" · "), main: cfg.toBe ? st.rounded === "0" : st.dashPattern === "8 4" })
    } else {
      const t = stepText(c.value, cfg.toBe)
      // The to-be drawing gives a step one of three colours: done in the product, a decision of a person who uses the output of the product, or manual work outside the product.
      const mode = !cfg.toBe ? undefined : fill === "#ede3f6" ? "engine" : fill === "#f2f2f2" ? "manual" : "assisted"
      nodes.push({ ...base, type: "process", kind: "step", code: t.code, title: t.title, detail: t.detail, role: t.role, ...(mode ? { mode } : {}), ...(st.dashed === "1" ? { optional: true } : {}) })
    }
  }
  if (cfg.toBe) {
    const steps = nodes.filter((n) => n.type === "process" && n.kind === "step")
    const features = nodes.filter((n) => n.type === "process" && n.kind === "feature")
    // The distance between two boxes. It is 0 when they touch or overlap.
    const gap = (a, b) => Math.hypot(Math.max(0, a.x - (b.x + b.w), b.x - (a.x + a.w)), Math.max(0, a.y - (b.y + b.h), b.y - (a.y + a.h)))
    // A feature label belongs to the step that it stands next to or under. A label next to another label belongs to the same step.
    // "Next to" means to the right of the step, at its height. "Under" means below the step, in its width. A label above a step belongs to the step before.
    const beside = (f, n) => f.x >= n.x + n.w && f.x - (n.x + n.w) <= 30 && f.y + f.h > n.y && f.y < n.y + n.h
    const under = (f, n) => f.y >= n.y + n.h && f.y - (n.y + n.h) <= 10 && f.x + f.w > n.x && f.x < n.x + n.w
    for (const f of features) {
      const step = steps.find((n) => beside(f, n) || under(f, n))
      if (step) f.owner = step.id
    }
    for (let round = 0; round < 4; round++)
      for (const f of features) {
        if (f.owner) continue
        const near = features.filter((o) => o.owner).map((o) => ({ o, d: gap(f, o) })).sort((a, b) => a.d - b.d)[0]
        if (near && near.d <= 12) f.owner = near.o.owner
      }
    for (const f of features) {
      const step = steps.find((n) => n.id === f.owner)
      if (!step) { console.warn(`feature label without a step: ${f.title}`); continue }
      step.features = [...(step.features ?? []), { name: f.title, later: f.later }]
    }
    // A green label lies over the upper right corner of its step.
    for (const b of solved) {
      const cx = b.x + b.w / 2
      const step = steps.find((n) => cx >= n.x && cx <= n.x + n.w && b.y <= n.y + 12 && b.y + b.h >= n.y - 12)
      if (step) step.solves = b.ids
      else console.warn(`pain point label without a step: ${b.ids.join(" ")}`)
    }
  }
  // A step has a pain point when a red rectangle lies exactly over it. The label above its upper right corner gives the ids.
  for (const n of nodes) {
    if (n.type !== "process" || n.kind !== "step") continue
    if (!marks.some((m) => Math.abs(m.x - n.x) < 3 && Math.abs(m.y - n.y) < 3)) continue
    const badge = badges.find((b) => b.x >= n.x - 4 && b.x + b.w <= n.x + n.w + 4 && n.y - (b.y + b.h) >= -2 && n.y - (b.y + b.h) <= 12)
    n.pains = badge ? badge.ids : []
  }
  const nodeById = new Map(nodes.map((n) => [n.id, n]))
  // In the to-be drawing a line can start at a feature label under a step. The line belongs to that step.
  const stepOf = (id) => {
    const n = nodeById.get(id)
    return n?.kind === "feature" && n.owner ? n.owner : id
  }
  for (const c of cells) {
    if (c.edge !== "1") continue
    const from = stepOf(c.source), to = stepOf(c.target)
    const src = nodeById.get(from), tgt = nodeById.get(to)
    // A line to a shape that was left out (a note, a picture) is left out too.
    if (!src || !tgt) continue
    const st = style(c.style), g = c.mxGeometry ?? {}
    const o = offset(c.parent)
    const pts = (g.Array?.mxPoint ?? []).map((p) => ({ x: +(p.x ?? 0) + o.x, y: +(p.y ?? 0) + o.y }))
    edges.push({
      id: c.id, source: from, target: to,
      // `way` holds the points of draw.io. The tidy step below draws the line again from them and removes them.
      points: route(src, tgt, pts), way: pts,
      label: lines(c.value).map(clean).filter(Boolean).map((l) => (cfg.toBe ? product(l) : l)), labelPos: g.x !== undefined ? +g.x : 0,
      tone: "grey", dashed: st.dashed === "1",
      arrowStart: st.startArrow && st.startArrow !== "none",
      arrowEnd: st.endArrow !== "none",
      steps: [],
    })
  }
  // The drawing is made by hand. The tidy step aligns the shapes, gives them more room, draws the lines again and places the line labels.
  tidyProcess(nodes, edges)
  const faults = checkProcess(nodes, edges)
  console.log(`  check "${cfg.name}": ` + Object.entries(faults).map(([k, v]) => `${k} ${v.length}`).join(", "))
  if (process.env.CHECK_VERBOSE) for (const [k, v] of Object.entries(faults)) for (const line of v) console.log(`    ${k}: ${line}`)

  // A shape is named in the lists above by its id, or by the number of its step. "B10:2" is the second step with the number B10.
  const find = (ref) => {
    if (nodeById.get(ref)) return nodeById.get(ref)
    const [code, nth = "1"] = String(ref).split(":")
    return nodes.filter((n) => n.type === "process" && n.kind === "step" && n.code === code)[+nth - 1]
  }
  // The areas: the box around the listed shapes, with some room around it.
  const areas = cfg.areas.flatMap((a) => {
    const named = a.ids.map(find).filter(Boolean)
    if (named.length !== a.ids.length) console.warn(`area "${a.name}": shape not found: ${a.ids.filter((id) => !find(id)).join(", ")}`)
    // The feature labels of a step belong to its area.
    const list = [...named, ...nodes.filter((n) => n.kind === "feature" && named.some((s) => s.id === n.owner))]
    if (!list.length) return []
    let x1 = Math.min(...list.map((n) => n.x)) - a.pad, y1 = Math.min(...list.map((n) => n.y)) - a.pad
    const x2 = Math.max(...list.map((n) => n.x + n.w)) + a.pad, y2 = Math.max(...list.map((n) => n.y + n.h)) + a.pad
    // The name of a track stands in its upper left corner. An area that starts just under the top of a track would cut that name.
    // So such an area starts at the top of the track, and at its left side when that side is near.
    for (const lane of nodes.filter((n) => n.type === "lane")) {
      const over = y1 - lane.y
      if (over < -4 || over > 70 || lane.x >= x2 || lane.x + lane.w <= x1) continue
      y1 = Math.min(y1, lane.y - 8)
      if (x1 - lane.x > -4 && x1 - lane.x <= 100) x1 = lane.x - 8
    }
    return [{ name: a.name, x: x1, y: y1, w: x2 - x1, h: y2 - y1 }]
  })

  // The timeline of Play: one frame per entry of the path. A frame holds its steps and the lines that lead to them.
  // Between two steps of the path there can be decisions. The lines through those decisions belong to the frame too.
  const out = new Map()
  for (const e of edges) out.set(e.source, [...(out.get(e.source) ?? []), e])
  const between = (from, to) => {
    // The shortest way from one step to the next that passes only decisions.
    const queue = [[from, []]], seen = new Set([from])
    while (queue.length) {
      const [at, way] = queue.shift()
      for (const e of out.get(at) ?? []) {
        if (e.target === to) return [...way, e]
        const next = nodeById.get(e.target)
        if (seen.has(e.target) || !next || next.type !== "process" || next.kind === "step") continue
        seen.add(e.target)
        queue.push([e.target, [...way, e]])
      }
    }
    // No way through decisions: the drawing may point from the step to the track that holds the next step.
    const target = nodeById.get(to)
    const lane = (out.get(from) ?? []).find((e) => {
      const l = nodeById.get(e.target)
      return l?.type === "lane" && target.x >= l.x && target.y >= l.y && target.x + target.w <= l.x + l.w && target.y + target.h <= l.y + l.h
    })
    return lane ? [lane] : []
  }
  const timeline = []
  let before = []
  cfg.play.forEach((entry, i) => {
    const ids = [entry].flat().map((ref) => find(ref)?.id ?? (console.warn(`play: step not found: ${ref}`), null)).filter(Boolean)
    const items = []
    for (const id of ids) {
      const n = nodeById.get(id)
      const key = n.code || String(i + 1)
      for (const from of before) for (const e of between(from, id)) if (!items.some((x) => x.edge === e.id)) items.push({ key, sub: "", track: "main", text: "", edge: e.id })
      items.push({ key, sub: "", track: "main", text: [n.title, n.role].filter(Boolean).join(" · "), node: id })
    }
    timeline.push({ num: i + 1, label: ids.map((id) => nodeById.get(id).code || String(i + 1)).join(" · "), track: "main", items })
    before = ids
  })
  // The owner of a feature label is only needed during the conversion.
  for (const n of nodes) delete n.owner
  return { id: d.id, name: cfg.name, title: cfg.title ?? title, subtitle: "", nodes, edges, timeline, areas, hint: cfg.hint }
}

// ---------- main ----------
const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "",
  isArray: (name) => ["diagram", "mxCell", "mxPoint", "object", "UserObject"].includes(name),
})
const iconPaths = new Set()
const flows = []
if (SOURCES.length === 0) console.log('no sources in "diagrams.sources" of report.config.json: nothing to convert')

for (const source of SOURCES) {
  const input = path.resolve(folder, source.file)
  if (!fs.existsSync(input)) { console.warn(`file not found: ${input}`); continue }
  const doc = parser.parse(fs.readFileSync(input, "utf8"))
  const diagrams = doc.mxfile.diagram
  // A tab is named by its exact name, or by a pattern when its name holds a version number.
  const wants = (name) => source.tabs.some((t) => (t instanceof RegExp ? t.test(name) : t === name))
  for (const t of source.tabs) if (!diagrams.some((d) => (t instanceof RegExp ? t.test(d.name) : t === d.name))) console.warn(`tab not found in ${source.file}: ${t}`)

  for (const d of diagrams) {
    if (!wants(d.name)) continue
    const model = d.mxGraphModel
    if (!model) { console.warn(`skipped compressed tab: ${d.name}`); continue }
    // draw.io wraps a shape that has extra data (such as the C4 data) in an <object>. The shape itself is the cell inside it.
    const wrapped = [...(model.root.object ?? []), ...(model.root.UserObject ?? [])].map((o) => {
      const { mxCell, label, ...data } = o
      return { ...data, ...mxCell[0], id: o.id, value: label }
    })
    const cells = [...(model.root.mxCell ?? []), ...wrapped]
    const byId = new Map(cells.map((c) => [c.id, c]))
    // absolute offset of a parent chain (containers hold children in relative coordinates)
    const offset = (pid) => {
      let x = 0, y = 0, p = byId.get(pid)
      while (p && p.mxGeometry && p.id !== "1" && p.id !== "0") {
        x += +(p.mxGeometry.x ?? 0); y += +(p.mxGeometry.y ?? 0); p = byId.get(p.parent)
      }
      return { x, y }
    }
    if (source.process) {
      flows.push(convertProcess(d, source, cells, byId, offset))
      continue
    }
    const nodes = [], edges = []
    let title = d.name, subtitle = ""
    for (const c of cells) {
      if (c.vertex !== "1" || c.visible === "0") continue
      const st = style(c.style), g = c.mxGeometry ?? {}
      const o = offset(c.parent)
      const base = { id: c.id, x: +(g.x ?? 0) + o.x, y: +(g.y ?? 0) + o.y, w: +(g.width ?? 0), h: +(g.height ?? 0), parent: c.parent !== "1" ? c.parent : undefined }
      if (source.c4) {
        if (st.text) {
          // The first line of the title box is the title of the diagram.
          // The second line holds the draft date and the working notes of the drawing. The report leaves it out.
          const t = titled(c.value)
          title = t.title || title
          continue
        }
        const first = lines(c.value)[0] ?? ""
        // The report draws its own legend, and the notes box holds working notes. Both boxes are left out.
        if (!c.c4Type && /^(legend|notes)$/i.test(first)) continue
        const kind = c4Of(c, st)
        if (kind) { nodes.push({ ...base, parent: undefined, ...kind }); continue }
        if (st.dashed === "1") {
          // A dashed frame with only a title is a boundary. A white frame is the organisation itself, a grey one lies outside it.
          const outside = String(st.fillColor ?? "").toLowerCase() !== "#ffffff"
          nodes.push({ ...base, parent: undefined, type: "boundary", scope: outside ? "external" : "internal", title: lines(c.value).join(" "), role: "" })
          continue
        }
      }
      if (st.text) {
        const t = titled(c.value)
        if (/font-size:\s*24px/.test(String(c.value)) || c.id === "title") { title = t.title || title; subtitle = t.body.join(" "); continue }
        nodes.push({ ...base, type: "text", title: t.title, body: t.body })
      } else if (st.image || st.shape === "image") {
        const img = String(st.image ?? "")
        const m = img.match(/img\/lib\/azure2\/(.+\.svg)/)
        if (m) iconPaths.add(m[1])
        // An image that is stored inside the draw.io file itself (not a library icon) is kept as a data URL.
        // draw.io writes "data:image/svg+xml,<base64>". A browser needs ";base64" in it.
        const embedded = img.startsWith("data:image/") ? img.replace(/^(data:image\/[a-z+.-]+),/, "$1;base64,") : undefined
        nodes.push({ ...base, type: "icon", icon: m ? m[1] : null, ...(embedded ? { image: embedded } : {}), label: lines(c.value) })
      } else if (st.container === "1" || (st.fillColor === "none" && st.dashed === "1")) {
        const t = titled(c.value)
        nodes.push({ ...base, type: "group", title: t.title, body: t.body })
      } else if (st.rhombus) {
        nodes.push({ ...base, type: "diamond", title: lines(c.value).join(" ") })
      } else {
        const t = titled(c.value)
        const tone = FILL_TONE[String(st.fillColor ?? "").toLowerCase()] ?? "plain"
        nodes.push({ ...base, type: "box", tone, title: t.title, body: t.body, center: st.align === "center", dashed: st.dashed === "1" })
      }
    }
    const nodeById = new Map(nodes.map((n) => [n.id, n]))
    for (const c of cells) {
      if (c.edge !== "1") continue
      const src = nodeById.get(c.source), tgt = nodeById.get(c.target)
      if (!src || !tgt) continue
      const st = style(c.style), g = c.mxGeometry ?? {}
      const o = offset(c.parent)
      const pts = (g.Array?.mxPoint ?? []).map((p) => ({ x: +(p.x ?? 0) + o.x, y: +(p.y ?? 0) + o.y }))
      const label = lines(c.value)
      // In a C4 tab a line without a route style is a straight line in draw.io.
      const direct = source.c4 && !st.edgeStyle && pts.length === 0
      edges.push({
        id: c.id, source: c.source, target: c.target,
        points: direct ? straight(src, tgt) : route(src, tgt, pts),
        label, labelPos: g.x !== undefined ? +g.x : 0,
        tone: STROKE_TONE[String(st.strokeColor ?? "").toLowerCase()] ?? "grey",
        dashed: st.dashed === "1",
        arrowStart: st.startArrow && st.startArrow !== "none",
        arrowEnd: st.endArrow !== "none",
        // The line labels of a C4 diagram are relations, not steps of a flow.
        steps: source.c4 ? [] : parseSteps(label),
      })
    }
    if (source.c4) placeLabels(nodes, edges)
    // numbered boxes: see flow-derive.mjs
    nodeSteps(nodes)
    const notes = source.notes?.[d.name]
    if (notes) {
      for (const id of notes.ids ?? []) {
        const n = nodes.find((x) => x.id === id)
        if (n) n.internal = true
        else console.warn(`note not found in ${d.name}: ${id}`)
      }
      for (const [id, pattern] of Object.entries(notes.lines ?? {})) {
        const n = nodes.find((x) => x.id === id)
        if (!n?.body) { console.warn(`note line not found in ${d.name}: ${id}`); continue }
        const body = n.body.map((l) => l.replace(pattern, "").trim()).filter(Boolean)
        if (body.join("\n") === n.body.join("\n")) { console.warn(`note line not found in ${d.name}: ${id} ${pattern}`); continue }
        n.workingBody = n.body
        n.body = body
      }
    }
    // Notes of a drawing. A note leaves the canvas and goes to the list `notes` of the flow. The viewer shows that list in a side panel.
    // `internal` is true for a note that the client view never showed: a note inside the frame "Notes", and a loose note
    // that is marked for the team (`ids` above). The other notes were always visible to every reader.
    // A plain line (no arrow label, no step) between a note and a shape says what the note is about. The note keeps
    // the id of that shape in `about`, and the line leaves the drawing with the note.
    const flowNotes = source.c4 ? [] : takeNotes(nodes, edges, byId, { ids: source.noteIds, also: notes?.also ?? [] }, d.name)
    // The legend of the drawing leaves the canvas too. A C4 tab has no legend here: the viewer makes its own from the shapes.
    const flowLegend = source.c4 ? [] : takeLegend(nodes, d.name)
    // the timeline: see flow-derive.mjs
    const timeline = buildTimeline(nodes, edges)
    // The line under the title without the draft stamp of the drawing.
    const stamp = /^(copied from the FigJam board|draft \d{4}-\d{2}-\d{2}|\d{4}-\d{2}-\d{2})$/i
    const clientSubtitle = notes ? subtitle.split(" · ").filter((part) => !stamp.test(part.trim())).join(" · ") : subtitle
    flows.push({ id: d.id, name: d.name, title, subtitle: clientSubtitle, ...(clientSubtitle !== subtitle ? { workingSubtitle: subtitle } : {}), nodes, edges, timeline, ...(flowNotes.length ? { notes: flowNotes } : {}), ...(flowLegend.length ? { legend: flowLegend } : {}) })
  }
}

fs.mkdirSync(path.dirname(output), { recursive: true })
fs.writeFileSync(output, SOURCES.length === 0 ? JSON.stringify({ flows: [] }, null, 1) + "\n" : JSON.stringify({ source: SOURCES[0].file, sources: SOURCES.map((s) => path.basename(s.file)), generated: new Date().toISOString(), icons: [...iconPaths].sort(), flows }, null, 1))
// Every icon must exist in src/assets/diagram-icons. The page loads no icon from the internet.
const iconDir = path.resolve(root, "src/assets/diagram-icons")
const missingIcons = [...iconPaths].filter((rel) => !fs.existsSync(path.join(iconDir, rel)))
if (missingIcons.length) {
  console.warn("icons missing in src/assets/diagram-icons (copy each one into src/assets/diagram-icons/, same sub-folder and file name as in the draw.io library):\n  " + missingIcons.join("\n  "))
}
console.log(`wrote ${path.relative(root, output)}: ${flows.length} flows`)
for (const f of flows) console.log(`  ${f.name}: ${f.nodes.length} nodes, ${f.edges.length} edges, ${f.timeline.length} steps`)
