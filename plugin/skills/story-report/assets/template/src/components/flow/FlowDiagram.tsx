import { useLayoutEffect, useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Background, BackgroundVariant, Controls, getViewportForBounds, ReactFlow, ReactFlowProvider, useReactFlow, useStore, ViewportPortal, type Rect, type Viewport } from "@xyflow/react"
import "@xyflow/react/dist/style.css"
import { Crosshair, Maximize2, Minimize2, Pause, Play, RotateCcw, Shapes, SkipBack, SkipForward, StickyNote, Tags, X } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { Avatar, techIcon } from "./c4"
import { MODE_CLASS, PAIN_BG, PAIN_BORDER } from "./process"
import { iconUrl } from "./icons"
import { nodeTypes, splitLabel, type FxNode, type PlayState } from "./nodes"
import { EDGE_COLOR, TONE_LABEL, TONE_STYLE } from "./theme"
import type { C4Shape, Description, Flow, FlowEdge, FlowNode, FlowNote, Frame, ProcessShape } from "./types"
import { usePlayer } from "./usePlayer"
import { edgeTypes, type FxEdge } from "./WaypointEdge"
import { jumpsOf } from "./jumps"
import { markDiagram, markOpens, markOverlay, useCommentScope } from "@/comments/marks"
import { legendPanelKey, nodePanelKey, notesPanelKey } from "./openMark"
import { subpart } from "@/lib/subparts"
import { useWorkingView } from "@/lib/working-view"

/*
 * The diagram viewer. It shows one draw.io tab as an interactive diagram, in the same way as the Flow Explorer:
 * the layout comes straight from draw.io, the components have their icons, and the numbered steps can be played.
 * It is read-only. The play controls and the information about a component sit inside the viewer itself.
 */

// The text that names a node in the UI.
function nodeName(n: FlowNode | undefined): string {
  if (!n) return ""
  if (n.type === "icon") return n.label.join(" ").replace(/\s*<[^>]*>.*$/, "") || "(icon)"
  // A step of a process drawing is named with its number, for example "B2 Go / no go decision".
  if (n.type === "process") return [n.code, n.title || (n.kind === "parallel" ? "all branches" : n.kind === "inclusive" ? "one or more branches" : "")].filter(Boolean).join(" ")
  return n.title
}
// A queue is a box or icon whose name says "queue", or a service bus itself.
const isQueue = (n: FlowNode | undefined) => (n?.type === "box" || n?.type === "icon") && /queue|service bus/i.test(nodeName(n))

// For each node: the arrows that bring it a message from a queue.
// In draw.io these arrows have no step number, so the timeline alone never lights them up.
// Usually it is one arrow (queue -> processor). Sometimes it is a short chain of arrows without a number,
// for example queue -> processor -> orchestrator, where the orchestrator box holds the numbered steps.
function queueEdgesByTarget(flow: Flow): Map<string, FlowEdge[]> {
  const byId = new Map(flow.nodes.map((n) => [n.id, n]))
  const incoming = new Map<string, FlowEdge[]>()
  for (const e of flow.edges) {
    if (e.steps.length) continue // a numbered arrow takes part in its own steps
    incoming.set(e.target, [...(incoming.get(e.target) ?? []), e])
  }
  const MAX_HOPS = 3
  const chain = (id: string, hops: number, seen: Set<string>): FlowEdge[] => {
    if (hops === 0 || seen.has(id)) return []
    const out: FlowEdge[] = []
    for (const e of incoming.get(id) ?? []) {
      if (isQueue(byId.get(e.source))) out.push(e)
      else {
        const rest = chain(e.source, hops - 1, new Set(seen).add(id))
        if (rest.length) out.push(e, ...rest)
      }
    }
    return out
  }
  const map = new Map<string, FlowEdge[]>()
  for (const n of flow.nodes) {
    const edges = chain(n.id, MAX_HOPS, new Set())
    if (edges.length) map.set(n.id, edges)
  }
  return map
}

// The ids of the nodes that take part in a step.
function nodesOfFrame(frame: Frame | undefined): Set<string> {
  const s = new Set<string>()
  for (const i of frame?.items ?? []) {
    if (i.node) s.add(i.node)
    if (i.source) s.add(i.source)
    if (i.target) s.add(i.target)
  }
  return s
}

const clickable = (n: FlowNode) => (n.type === "icon" && n.label.length > 0) || n.type === "box" || n.type === "diamond" || n.type === "c4" || (n.type === "process" && (n.kind === "step" || n.kind === "decision"))
// A frame lies behind the other shapes and never dims.
const isFrame = (n: FlowNode) => n.type === "group" || n.type === "boundary" || n.type === "lane"
// Service name from the icon file, for example "compute/Function_Apps.svg" -> "Function Apps".
const serviceOf = (icon: string | null) => (icon ? icon.split("/").pop()!.replace(".svg", "").replace(/_/g, " ") : null)

const SPEEDS = [0.5, 1, 1.5, 2]
// The share of the canvas that stays free around the part that is shown.
const PADDING = 0.03
// The largest zoom of "Follow the step". At this zoom the names and the line labels are easy to read.
const FOLLOW_MAX_ZOOM = 1.15
// The height in pixels that the text box of a step may take at the bottom of the canvas.
const CAPTION_ROOM = 124
// The height in pixels of the one-line hint that the same box shows before the first step.
const HINT_ROOM = 64

// An area is a part of the diagram that the reader can zoom to with one click.
type Area = { id: string; name: string; rect: Rect }
const WHOLE = "*"

function boundsOf(nodes: FlowNode[]): Rect {
  const x1 = Math.min(...nodes.map((n) => n.x)), y1 = Math.min(...nodes.map((n) => n.y))
  const x2 = Math.max(...nodes.map((n) => n.x + n.w)), y2 = Math.max(...nodes.map((n) => n.y + n.h))
  return { x: x1, y: y1, width: x2 - x1, height: y2 - y1 }
}

// The areas of a diagram are its large named frames.
// A frame that only wraps other named frames, such as a subscription, is replaced by the frames inside it.
// A small diagram has no areas, because it is readable as a whole.
// The bounds of the diagram. `hide` lists the shapes to leave out. With `names`, the bounds also take in the names under the icons (see `nameBox`).
function wholeOf(flow: Flow, hide?: Set<string>, names?: Names): Rect {
  const rest = flow.nodes.filter((n) => !hide?.has(n.id))
  const list = rest.length ? rest : flow.nodes
  return names ? boundsOf([...list, ...list.flatMap((n) => nameBox(n, names) ?? [])]) : boundsOf(list)
}

// What the viewer needs to know about the names under the icons: their largest scale, and the room of each icon (see `roomOf`).
type Names = { scale: number; room: Map<string, number> }

// The box that the name under an icon takes, in the units of the drawing, at its largest scale.
// The name is wider than its icon and grows when the diagram is zoomed out (see IconNode). Near the edge of the drawing
// it would be cut off, so the bounds of the whole diagram take it in. The width is an estimate from the number of letters.
function nameBox(n: FlowNode, { scale, room }: Names): FlowNode[] | undefined {
  if (n.type !== "icon" || n.label.length === 0) return undefined
  const { name, kind, extra } = splitLabel(n.label)
  const small = n.w < 48
  const k = small ? 1 : scale
  const most = small ? 150 : Math.max(52, Math.min(150, ((room.get(n.id) ?? 150) - 8) / k))
  // About 7 pixels per letter for the name, 6 for the smaller lines, plus the padding of 8 pixels.
  const parts = [{ text: name, letter: 7, line: 16 }, { text: kind, letter: 6, line: 14 }, { text: extra, letter: 6, line: 14 }].filter((p) => p.text)
  const widths = parts.map((p) => p.text.length * p.letter + 8)
  const w = Math.min(most, Math.max(...widths)) * k
  const h = parts.reduce((sum, p, i) => sum + Math.ceil(widths[i] / most) * p.line, 4) * k
  return [{ ...n, x: n.x + n.w / 2 - w / 2, y: n.y + n.h, w, h }]
}

// The shapes on the canvas that the team drew for itself (`internal`, see scripts/drawio-to-flow.mjs), for example an optional
// step with the figures of an experiment. The notes of a drawing are not on the canvas at all: they are in `flow.notes`.
function internalOf(flow: Flow): Set<string> {
  return new Set(flow.nodes.filter((n) => n.internal).map((n) => n.id))
}

// The caption of a frame: a loose title that the drawing puts right above the upper left corner of a frame,
// for example the name of a resource group above its network. The drawing does not link the two, so the position decides.
function captionOf(flow: Flow, frame: FlowNode): FlowNode | undefined {
  return flow.nodes.find(
    (n) => n.type === "text" && n.title && !n.parent && n.x >= frame.x - 10 && n.x <= frame.x + frame.w / 2 && n.y + n.h <= frame.y + 4 && frame.y - (n.y + n.h) <= 60,
  )
}

// The ids of all captions of the diagram. A caption grows when the diagram is zoomed out, so the overview shows what each part is.
function captionsOf(flow: Flow): Set<string> {
  const ids = new Set<string>()
  for (const g of flow.nodes) {
    if (g.type !== "group" || !g.title || g.parent) continue
    const caption = captionOf(flow, g)
    if (caption) ids.add(caption.id)
  }
  return ids
}

function areasOf(flow: Flow, hide?: Set<string>, names?: Names): Area[] {
  // A drawing can bring its own list of areas. A process drawing does, because its parts are not all frames.
  if (flow.areas?.length)
    return [
      { id: WHOLE, name: "Whole process", rect: wholeOf(flow, hide, names) },
      ...flow.areas.map((a, i) => ({ id: `area-${i}`, name: a.name, rect: { x: a.x, y: a.y, width: a.w, height: a.h } })),
    ]
  const groups = flow.nodes.filter((n) => n.type === "group" && n.title && !hide?.has(n.id))
  const list: FlowNode[] = []
  for (const g of groups.filter((n) => !n.parent)) {
    const inside = groups.filter((n) => n.parent === g.id)
    if (inside.length >= 2) list.push(...inside)
    else list.push(g)
  }
  if (list.length < 2 || boundsOf(flow.nodes).width < 1600) return []
  return [
    { id: WHOLE, name: "Whole diagram", rect: wholeOf(flow, hide, names) },
    ...list.map((g) => {
      // A frame with a caption takes the caption as its name, and the caption is part of the area.
      // Two frames with the same title, such as two networks with the same name, then still have different names.
      const caption = captionOf(flow, g)
      const top = caption ? Math.min(g.y, caption.y - 10) : g.y
      return {
        id: g.id,
        name: caption && caption.type === "text" ? caption.title : g.type === "group" ? g.title : g.id,
        rect: { x: g.x, y: top, width: g.w, height: g.y + g.h - top },
      }
    }),
  ]
}

// For every icon: the distance to the nearest icon in the same row.
// The name under an icon may only be this wide, so two names next to each other never overlap.
function roomOf(flow: Flow): Map<string, number> {
  const icons = flow.nodes.filter((n) => n.type === "icon" && n.w >= 48 && n.label.length > 0)
  const room = new Map<string, number>()
  for (const a of icons) {
    let nearest = Infinity
    for (const b of icons) {
      if (a === b || Math.abs(a.y - b.y) > 90) continue
      nearest = Math.min(nearest, Math.abs(a.x + a.w / 2 - (b.x + b.w / 2)))
    }
    if (nearest < Infinity) room.set(a.id, nearest)
  }
  return room
}

export interface FlowDiagramProps {
  flow: Flow
  /** Gives the description of a component, by its label. Without it, a box shows its own text from the diagram. */
  describe?: (label: string) => Description | undefined
  /**
   * The name of the area that the viewer shows first, for example the title of a resource group.
   * Without it, the viewer starts with the whole diagram.
   */
  startArea?: string
  /**
   * No longer used. It named a frame of notes that "Whole diagram" left out. The notes of a drawing are now in a side panel
   * and not on the canvas, so the whole diagram never has to leave them out. The prop stays for the section files that still pass it.
   */
  wholeWithout?: string
  /** Start with "Follow the step" on. Use it for a drawing that is too large to read as a whole. */
  followSteps?: boolean
  /**
   * How much a name under an icon may grow when the diagram is zoomed out. The default is 1.7.
   * A higher value keeps the names readable in the overview. Use it only when the icons do not stand close together.
   */
  nameScale?: number
  /**
   * Give the canvas the shape of the drawing, as wide as the frame. The whole drawing is then as large as it can be.
   * Use it for a drawing that starts with the whole diagram and has no steps. The canvas never gets higher than the window.
   */
  fitShape?: boolean
  /**
   * Gives the pain point with an id, for a process drawing that marks steps with pain points.
   * The information panel of such a step then lists its pain points in the words of the report.
   */
  painOf?: (id: string) => { title: string; text: string } | undefined
  /**
   * Who sees the notes that the team wrote for itself (`internal` in the data: the notes of the frame "Notes" of the drawing, open questions and so on).
   * By default only the working view shows them, and the client view leaves them out. The other notes of the drawing are for every reader.
   * "always" shows them to every reader.
   */
  notes?: "working-view" | "always"
}

export function FlowDiagram(props: FlowDiagramProps) {
  return (
    <ReactFlowProvider>
      <Viewer {...props} />
    </ReactFlowProvider>
  )
}

function Viewer({ flow, describe, startArea, wholeWithout, followSteps = false, nameScale, fitShape = false, notes = "working-view", painOf }: FlowDiagramProps) {
  const workingView = useWorkingView()
  const { fitBounds, getViewport, setViewport } = useReactFlow()
  const player = usePlayer(flow.timeline.length)
  const frame: Frame | undefined = player.index >= 0 ? flow.timeline[player.index] : undefined
  const [selected, setSelected] = useState<string | null>(null)
  // The panel with the notes of the drawing. It takes the place of the information panel, so only one of the two is open.
  const [notesOpen, setNotesOpen] = useState(false)
  // The note that the panel scrolls to when it opens from the marker of a component.
  const [noteAt, setNoteAt] = useState<string | null>(null)
  // The component that a note points at. It lights up while the notes are open.
  const [pointed, setPointed] = useState<string | null>(null)
  const notesButton = useRef<HTMLButtonElement>(null)
  // The panel with the legend of the diagram. It shares the place of the two other panels, so only one of the three is open.
  const [legendOpen, setLegendOpen] = useState(false)
  const legendButton = useRef<HTMLButtonElement>(null)
  const [labels, setLabels] = useState(true)
  const [follow, setFollow] = useState(followSteps)
  const [expanded, setExpanded] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLDivElement>(null)
  const moveFrom = useRef<Viewport | null>(null)
  const byId = useMemo(() => new Map(flow.nodes.map((n) => [n.id, n])), [flow])
  const count = flow.timeline.length
  const hasLabels = flow.edges.some((e) => e.label.length > 0)
  // A C4 model diagram has its own shapes, a legend, and relations in place of steps.
  const isC4 = useMemo(() => flow.nodes.some((n) => n.type === "c4"), [flow])
  // A shaped diagram has a canvas in the shape of its drawing. Every C4 diagram is shaped.
  const shaped = isC4 || fitShape
  // A process drawing has steps, decisions and tracks. Its line labels are answers such as "Yes" and "No", not steps.
  const isProcess = useMemo(() => flow.nodes.some((n) => n.type === "process"), [flow])

  // The areas of the diagram, and the area that is shown now.
  // The area is null after the reader moved or zoomed the diagram by hand.
  // What the team drew for itself is not part of the diagram without the working view.
  const notesHidden = notes === "working-view" && !workingView.on
  const hiddenNotes = useMemo(() => (notesHidden ? internalOf(flow) : new Set<string>()), [flow, notesHidden])
  // `wholeWithout` is kept as a prop for the section files that still pass it. The notes are no longer on the canvas.
  void wholeWithout
  // The notes that this reader sees, in the order of the drawing. The client view leaves out the notes of the team.
  const noteList = useMemo(() => (flow.notes ?? []).filter((n) => !notesHidden || !n.internal), [flow, notesHidden])
  // The legend that this reader sees. A C4 and a process diagram get theirs from their shapes. Another diagram has the legend
  // of its drawing. The client view leaves out an entry that the team wrote for itself.
  const legendItems = useMemo<LegendItem[]>(
    () => (isC4 ? c4Legend(flow) : isProcess ? processLegend(flow) : drawnLegend(flow).filter((i) => !notesHidden || !i.internal)),
    [flow, isC4, isProcess, notesHidden],
  )
  useEffect(() => {
    if (legendItems.length === 0) setLegendOpen(false)
  }, [legendItems.length])
  // The components that a visible note is about. Each gets a small marker that opens the notes at that note.
  const noteMarks = useMemo(() => {
    const marks = new Map<string, string>()
    for (const n of noteList) if (n.about && !marks.has(n.about)) marks.set(n.about, n.id)
    return marks
  }, [noteList])
  const openNotes = useCallback((at: string | null = null) => {
    setSelected(null)
    setLegendOpen(false)
    setNoteAt(at)
    setNotesOpen(true)
  }, [])
  const closeNotes = useCallback((focus = true) => {
    setNotesOpen(false)
    setPointed(null)
    setNoteAt(null)
    // The focus goes back to the button that opened the panel.
    if (focus) notesButton.current?.focus()
  }, [])
  const openLegend = useCallback(() => {
    setSelected(null)
    setNotesOpen(false)
    setPointed(null)
    setNoteAt(null)
    setLegendOpen(true)
  }, [])
  const closeLegend = useCallback((focus = true) => {
    setLegendOpen(false)
    if (focus) legendButton.current?.focus()
  }, [])
  // The information about a component, the notes and the legend share one place. A click on a component closes the two others.
  useEffect(() => {
    if (selected) {
      setLegendOpen(false)
      setNotesOpen(false)
      setPointed(null)
      setNoteAt(null)
    }
  }, [selected])
  // A view without notes, for example after the working view is switched off, has no panel.
  useEffect(() => {
    if (noteList.length === 0) setNotesOpen(false)
  }, [noteList.length])
  // The working view shows the full line under the title, with the draft stamp of the drawing. The client view shows the line without it.
  // The number of buttons in the bar above the diagram. On a phone four buttons stand in two rows of two.
  const barButtons = (noteList.length > 0 ? 1 : 0) + (legendItems.length > 0 ? 1 : 0) + (hasLabels ? 1 : 0) + 1
  const subtitle = !notesHidden && flow.workingSubtitle ? flow.workingSubtitle : flow.subtitle
  const captions = useMemo(() => captionsOf(flow), [flow])
  const room = useMemo(() => roomOf(flow), [flow])
  const names = useMemo(() => ({ scale: nameScale ?? 1.7, room }), [nameScale, room])
  const areas = useMemo(() => areasOf(flow, hiddenNotes, names), [flow, hiddenNotes, names])
  const whole = useMemo(() => wholeOf(flow, hiddenNotes, names), [flow, hiddenNotes, names])
  // Every diagram opens with the whole diagram in view. The reader picks an area or a step to zoom in.
  // `startArea` is kept as a prop for the section files that still pass it, but it no longer chooses the first view.
  void startArea
  const [area, setArea] = useState<string | null>(WHOLE)
  const rectOf = useCallback((id: string) => areas.find((a) => a.id === id)?.rect ?? whole, [areas, whole])
  // A diagram with steps has a text box in the lower left corner of the canvas. A fitted area stays above that box.
  const fit = useCallback(
    (rect: Rect, duration: number) => {
      const el = canvas.current
      // A C4 diagram gets more air around it: the names of its boundaries stand on the edge of the drawing.
      if (count === 0 || !el) return void fitBounds(rect, { padding: isC4 ? 0.09 : PADDING, duration })
      const view = getViewportForBounds(rect, el.clientWidth, Math.max(200, el.clientHeight - HINT_ROOM), 0.1, 2.5, PADDING)
      setViewport(view, { duration })
    },
    [count, fitBounds, setViewport, isC4],
  )
  const show = useCallback(
    (id: string, duration = 400) => {
      setArea(id)
      fit(rectOf(id), duration)
    },
    [fit, rectOf],
  )

  // A process drawing has tall areas. In a canvas of the normal height such an area gets a low zoom, and its names are too small to read.
  // So the canvas of a process drawing grows with the area that is shown, until its names are about 80% of their drawn size.
  // The whole process is tall and narrow. With the normal height it is very small, so the canvas grows with it too,
  // up to 85% of the window, and the whole process becomes as large as the width allows. After a move by hand the canvas keeps its height.
  const [tall, setTall] = useState(0)
  useLayoutEffect(() => {
    if (!isProcess || area === null) return
    const el = canvas.current
    if (!el) return setTall(0)
    if (area === WHOLE) {
      const zoom = el.clientWidth / (whole.width * (1 + 2 * PADDING))
      return setTall(Math.round(whole.height * (1 + 2 * PADDING) * zoom + HINT_ROOM + 16))
    }
    const rect = rectOf(area)
    const zoom = Math.min(0.8, (el.clientWidth * 0.92) / rect.width)
    setTall(Math.round(Math.min(800, rect.height * zoom + HINT_ROOM + 40)))
  }, [isProcess, area, rectOf, whole])

  // On a touch screen a finger that drags over the diagram must scroll the page.
  // So inside the page the diagram stands still there, and it moves and zooms only in the full view.
  const [touch, setTouch] = useState(false)
  useEffect(() => {
    const query = window.matchMedia?.("(pointer: coarse)")
    if (!query) return
    const update = () => setTouch(query.matches)
    update()
    query.addEventListener("change", update)
    return () => query.removeEventListener("change", update)
  }, [])
  const still = touch && !expanded

  // The expanded viewer covers the whole window. The page behind it must not scroll then.
  useEffect(() => {
    if (!expanded) return
    const before = document.body.style.overflow
    document.body.style.overflow = "hidden"
    root.current?.focus()
    return () => {
      document.body.style.overflow = before
    }
  }, [expanded])

  // In a C4 diagram a click on a shape zooms to that shape and the shapes it has a relation with.
  // The information panel takes much of the width then, and the whole diagram would become very small.
  // Zoomed in, the shapes also have room for their description.
  const selectedRef = useRef(selected)
  selectedRef.current = selected
  const focusRelations = useCallback(
    (duration: number): boolean => {
      const id = selectedRef.current
      const el = canvas.current
      if (!isC4 || !id || !el) return false
      const ids = new Set([id])
      for (const e of flow.edges) {
        if (e.source === id && e.target) ids.add(e.target)
        if (e.target === id && e.source) ids.add(e.source)
      }
      const shapes = [...ids].map((i) => byId.get(i)).filter(Boolean) as FlowNode[]
      if (!shapes.length) return false
      setViewport(getViewportForBounds(boundsOf(shapes), el.clientWidth, el.clientHeight, 0.1, 1, 0.14), { duration })
      return true
    },
    [isC4, flow, byId, setViewport],
  )
  useEffect(() => {
    if (!isC4) return
    // The panel opens or closes first. The view moves when the canvas has its new size.
    const timer = window.setTimeout(() => {
      if (!focusRelations(350) && areaRef.current) fit(rectOf(areaRef.current), 350)
    }, 120)
    return () => window.clearTimeout(timer)
    // Only a new selection moves the view.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, isC4])

  // The canvas changes size when the viewer expands, when the information panel opens, or when the window changes.
  // The shown area is then fitted again, so it always fills the canvas. A view that the reader chose by hand is left alone.
  const areaRef = useRef(area)
  areaRef.current = area
  const followRef = useRef(follow)
  followRef.current = follow
  const playingRef = useRef(false)
  playingRef.current = frame !== undefined
  const focusRef = useRef(focusRelations)
  focusRef.current = focusRelations
  useEffect(() => {
    const el = canvas.current
    if (!el || typeof ResizeObserver === "undefined") return
    let timer: number | undefined
    let firstTime = true
    const observer = new ResizeObserver(() => {
      window.clearTimeout(timer)
      const duration = firstTime ? 0 : 250
      firstTime = false
      timer = window.setTimeout(() => {
        // "Follow the step" chooses the view itself while a step is shown. That view is fitted again too.
        if (followRef.current && playingRef.current) followFrameRef.current(duration)
        else if (focusRef.current(duration)) return
        else if (areaRef.current) fit(rectOf(areaRef.current), duration)
      }, 60)
    })
    observer.observe(el)
    return () => {
      observer.disconnect()
      window.clearTimeout(timer)
    }
  }, [fit, rectOf])

  // A clicked component must stay in sight. It can lie outside the canvas after the information panel took its space.
  useEffect(() => {
    // A C4 diagram already zooms to the clicked shape and its relations.
    // The component that a note points at must stay in sight in the same way.
    const shown = selected ?? pointed
    if (!shown || (isC4 && selected)) return
    const timer = window.setTimeout(() => {
      const n = byId.get(shown)
      const el = canvas.current
      if (!n || !el) return
      const { x, y, zoom } = getViewport()
      const margin = 48
      const left = n.x * zoom + x, right = (n.x + n.w) * zoom + x
      const top = n.y * zoom + y, bottom = (n.y + n.h) * zoom + y
      let dx = 0, dy = 0
      if (right > el.clientWidth - margin) dx = el.clientWidth - margin - right
      else if (left < margin) dx = margin - left
      if (bottom > el.clientHeight - margin * 2) dy = el.clientHeight - margin * 2 - bottom
      else if (top < margin) dy = margin - top
      if (dx || dy) {
        setArea(null)
        setViewport({ x: x + dx, y: y + dy, zoom }, { duration: 300 })
      }
    }, 380)
    return () => window.clearTimeout(timer)
  }, [selected, pointed, byId, getViewport, setViewport, isC4])

  // Optional: zoom to the components of the current step.
  const followFrame = useCallback(
    (duration: number) => {
      const ns = [...nodesOfFrame(frame)].map((id) => byId.get(id)).filter(Boolean) as FlowNode[]
      const el = canvas.current
      if (!ns.length || !el) return
      // The zoom has a limit. Without it, a step with two components that stand close together fills the whole canvas.
      // The step is centred in the part of the canvas above the text box, so the box does not cover it.
      const view = getViewportForBounds(boundsOf(ns), el.clientWidth, Math.max(200, el.clientHeight - CAPTION_ROOM), 0.1, FOLLOW_MAX_ZOOM, 0.12)
      setArea(null)
      setViewport(view, { duration })
    },
    [frame, byId, setViewport],
  )
  const followFrameRef = useRef(followFrame)
  followFrameRef.current = followFrame
  const hadFrame = useRef(false)
  useEffect(() => {
    // "Back to the overview" (no step is shown any more) always returns to the whole diagram, also without "Follow the step".
    const left = hadFrame.current && !frame
    hadFrame.current = frame !== undefined
    if (left) return void show(WHOLE, 500)
    if (!follow) return
    if (!frame) show(areaRef.current ?? WHOLE, 500)
    else followFrame(600)
  }, [frame, follow, followFrame, show])

  // The arrow keys step through the flow while the viewer has the focus.
  // The event stops here, so the page does not go to another chapter at the same time.
  const onKeyDown = (ev: React.KeyboardEvent) => {
    const stop = () => {
      ev.stopPropagation()
      ev.nativeEvent.stopPropagation()
    }
    if (ev.key === "Escape" && (expanded || selected || notesOpen || legendOpen)) {
      stop()
      if (notesOpen) closeNotes()
      else if (legendOpen) closeLegend()
      else if (selected) setSelected(null)
      else setExpanded(false)
    } else if (count > 0 && ev.key === "ArrowRight") {
      stop()
      player.next()
    } else if (count > 0 && ev.key === "ArrowLeft") {
      stop()
      player.prev()
    } else if (expanded && (ev.key === "ArrowRight" || ev.key === "ArrowLeft")) {
      stop()
    }
  }

  // ---------- which nodes and edges are lit ----------
  // The arrows from a queue to the processor that consumes it, grouped by processor.
  const queueFeeds = useMemo(() => queueEdgesByTarget(flow), [flow])
  // For each node: the index of the first step where it takes part.
  const firstStepOf = useMemo(() => {
    const firstOf = new Map<string, number>()
    flow.timeline.forEach((f, idx) => {
      for (const id of nodesOfFrame(f)) if (!firstOf.has(id)) firstOf.set(id, idx)
    })
    return firstOf
  }, [flow])

  const { activeNodes, activeEdges } = useMemo(() => {
    const nodes = nodesOfFrame(frame)
    const edges = new Set(frame?.items.flatMap((i) => (i.edge ? [i.edge] : [])) ?? [])
    // Rule: a processor consumes the message from its queue at the start of its work.
    // So the arrow from the queue to that processor, and the queue itself, are active
    // only in the first step where the processor takes part. Later steps no longer read the queue.
    const idx = frame ? flow.timeline.indexOf(frame) : -1
    for (const id of [...nodes]) {
      if (firstStepOf.get(id) !== idx) continue
      for (const e of queueFeeds.get(id) ?? []) {
        edges.add(e.id)
        nodes.add(e.source)
      }
    }
    return { activeNodes: nodes, activeEdges: edges }
  }, [flow, frame, queueFeeds, firstStepOf])
  const activeKeys = useMemo(() => frame?.items.map((i) => i.key) ?? [], [frame])

  // When no step plays, a click on a component lights up the lines that connect it and the components at their other end.
  const { linkedNodes, linkedEdges } = useMemo(() => {
    const nodes = new Set<string>(), edges = new Set<string>()
    if (selected && !frame) {
      for (const e of flow.edges) {
        if (e.source !== selected && e.target !== selected) continue
        edges.add(e.id)
        nodes.add(e.source)
        nodes.add(e.target)
      }
    }
    return { linkedNodes: nodes, linkedEdges: edges }
  }, [flow, selected, frame])

  const nodes: FxNode[] = useMemo(
    () =>
      flow.nodes.map((n) => {
        // In a C4 diagram a click on a shape dims the shapes that it has no relation with, so its relations stand out.
        const apart = isC4 && selected !== null && !isFrame(n)
        const state: PlayState = !frame ? (linkedNodes.has(n.id) || selected === n.id ? "active" : apart ? "dim" : "idle") : activeNodes.has(n.id) ? "active" : isFrame(n) ? "idle" : "dim"
        return {
          id: n.id,
          type: n.type === "group" ? "container" : n.type,
          position: { x: n.x, y: n.y },
          width: n.w,
          height: n.h,
          style: { width: n.w, height: n.h },
          // A boundary has a light fill, so it lies under the lines. The other frames have no fill.
          zIndex: n.type === "boundary" || (n.type === "lane" && n.main) ? -2 : n.type === "lane" ? -1 : isFrame(n) ? 0 : n.type === "icon" ? 3 : 2,
          hidden: hiddenNotes.has(n.id),
          selectable: false,
          draggable: false,
          // A box can hold lines for the team. The working view shows them (`workingBody`), the client view leaves them out.
          data: { node: !notesHidden && n.type === "box" && n.workingBody ? { ...n, body: n.workingBody } : n, state, clickable: clickable(n), flowId: flow.id, selected: selected === n.id || pointed === n.id, nameScale, room: room.get(n.id), caption: captions.has(n.id) },
        }
      }),
    [flow, frame, activeNodes, linkedNodes, selected, pointed, nameScale, hiddenNotes, notesHidden, isC4, room, captions],
  )
  // Where two lines cross, one of them jumps over the other. This is computed once per drawing.
  const jumps = useMemo(() => jumpsOf(flow.edges.map((e) => ({ id: e.id, points: e.points }))), [flow])
  const edges: FxEdge[] = useMemo(
    () =>
      flow.edges.map((e) => {
        const active = frame ? activeEdges.has(e.id) : linkedEdges.has(e.id)
        return {
          id: e.id,
          source: e.source,
          target: e.target,
          type: "waypoint",
          zIndex: active ? 1 : 0,
          selectable: false,
          data: { edge: e, state: active ? "active" : frame || (isC4 && selected !== null) ? "dim" : "idle", showLabel: labels, relation: isC4 || isProcess, speed: player.speed, activeKeys, jumps: jumps.get(e.id) },
        }
      }),
    [flow, frame, activeEdges, linkedEdges, labels, player.speed, activeKeys, isC4, isProcess, selected, jumps],
  )

  const onNodeClick = useCallback(
    (id: string) => {
      setSelected((current) => (current === id ? null : id))
      // Inside the page the information panel takes much of the width, and the whole diagram would become very small.
      // So a click in the whole diagram also zooms to the area of the clicked component.
      const n = byId.get(id)
      if (!n || expanded || areaRef.current !== WHOLE) return
      const cx = n.x + n.w / 2, cy = n.y + n.h / 2
      const home = areas.find((a) => a.id !== WHOLE && cx >= a.rect.x && cx <= a.rect.x + a.rect.width && cy >= a.rect.y && cy <= a.rect.y + a.rect.height)
      if (home) show(home.id)
    },
    [byId, expanded, areas, show],
  )
  const selectedNode = selected ? byId.get(selected) : undefined
  // The full view opens and closes with the diagram fitted to its new frame.
  // A view that the reader chose by hand belongs to the old frame, so it goes back to the whole diagram.
  const toggleExpanded = () => {
    // Leaving the full view always returns to the whole diagram.
    if (area === null || expanded) setArea(WHOLE)
    setExpanded((v) => !v)
  }

  return (
    <div
      ref={root}
      {...markDiagram(flow.id, flow.title)}
      {...subpart(flow.title, { frame: true })}
      tabIndex={0}
      role="group"
      aria-label={`Diagram: ${flow.title}`}
      onKeyDown={onKeyDown}
      className={cn(
        "bg-card flex flex-col overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]",
        // Inside the page the viewer is as high as the window allows, so the diagram is as large as possible.
        // A C4 diagram gets a frame in the shape of the drawing instead, see the row with the canvas below.
        expanded ? "fixed inset-0 z-50" : shaped || isProcess ? "rounded-xl border" : "h-[clamp(34rem,calc(100vh-7rem),56rem)] rounded-xl border",
      )}
    >
      {/* The bar above the diagram: its name and the view buttons. */}
      {/* The line under the title has the full width, under the buttons. So one more button does not make the bar higher and the diagram smaller. */}
      <div className="border-b px-5 pt-3.5 pb-4 sm:px-6">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        {/* The title takes the width of its text. A title that does not fit on one line next to the buttons puts the buttons on the row under it,
            so a long title never breaks into two or three short lines beside them. */}
        <p className="min-w-0 flex-auto text-lg leading-snug font-bold">{flow.title}</p>
        {/* On a phone the icons are left out and the buttons fill the row. Up to three buttons stand in one row. Four make two rows of two. */}
        <div
          className={cn(
            "flex min-w-0 flex-wrap items-center gap-2 max-sm:w-full max-sm:gap-1.5 max-sm:[&_svg]:hidden",
            barButtons > 3 ? "max-sm:grid max-sm:grid-cols-2" : "max-sm:[&>button]:flex-1",
          )}
        >
          {/* The notes of the drawing are not on the canvas. This button opens them in a panel next to the diagram. */}
          {noteList.length > 0 && (
            <Button
              ref={notesButton}
              {...markOpens(notesPanelKey(flow.id))}
              variant={notesOpen ? "secondary" : "outline"}
              size="sm"
              onClick={() => (notesOpen ? closeNotes() : openNotes())}
              aria-pressed={notesOpen}
              aria-expanded={notesOpen}
              className={cn(notesOpen && "ring-brand-strong/40 ring-1")}
            >
              <StickyNote /> Notes ({noteList.length})
            </Button>
          )}
          {/* The legend is not on the canvas and not in the bar above it. This button opens it in the same panel place. */}
          {legendItems.length > 0 && (
            <Button
              ref={legendButton}
              {...markOpens(legendPanelKey(flow.id))}
              variant={legendOpen ? "secondary" : "outline"}
              size="sm"
              onClick={() => (legendOpen ? closeLegend() : openLegend())}
              aria-pressed={legendOpen}
              aria-expanded={legendOpen}
              className={cn(legendOpen && "ring-brand-strong/40 ring-1")}
            >
              <Shapes /> Legend
            </Button>
          )}
          {hasLabels && (
            <Button variant="outline" size="sm" onClick={() => setLabels((v) => !v)} aria-pressed={labels}>
              <Tags /> {labels ? "Hide labels" : "Show labels"}
            </Button>
          )}
          {/* On a touch screen the full view is the way to move and zoom, so it is the main button there. A diagram with steps has Play as its main button. */}
          <Button variant={still && count === 0 ? "default" : "outline"} size="sm" onClick={toggleExpanded} aria-pressed={expanded}>
            {expanded ? <Minimize2 /> : <Maximize2 />} {expanded ? "Close full view" : "Full view"}
          </Button>
        </div>
        </div>
        {subtitle && <p className="text-muted-foreground -mt-0.5 text-sm leading-relaxed text-pretty max-sm:mt-2">{subtitle}</p>}
      </div>

      {/* The areas of a large diagram. One click zooms to an area, so its names are easy to read. */}
      {areas.length > 0 && (
        // On a phone the word "Show" stands above the buttons, so the buttons have the full width.
        <div className="flex items-start gap-3 border-b px-5 py-3 max-sm:flex-col max-sm:gap-1 sm:px-6">
          <span className="text-muted-foreground flex shrink-0 items-center text-xs font-semibold tracking-wide uppercase sm:h-8">Show</span>
          {/* The buttons wrap onto a second row when they do not fit. A row that is cut off hides the last areas. */}
          <div className="flex min-w-0 flex-wrap gap-x-2 gap-y-1.5">
            {areas.map((a) => (
              <Button
                key={a.id}
                size="sm"
                variant={area === a.id ? "secondary" : "ghost"}
                aria-pressed={area === a.id}
                onClick={() => show(a.id)}
                className={cn("shrink-0", area === a.id && "ring-brand-strong/40 ring-1")}
              >
                {a.name}
              </Button>
            ))}
          </div>
        </div>
      )}

      {/* The diagram, with the information about the clicked component next to it. */}
      <div
        className={cn("relative flex min-h-0", (expanded || !(shaped || isProcess)) && "flex-1")}
        // Inside the page the canvas of a C4 diagram has the shape of the drawing, so a wide drawing leaves no empty band
        // and a tall drawing gets the height it needs. The canvas never gets higher than the window.
        style={
          shaped && !expanded
            ? { aspectRatio: String(Math.min(2.6, Math.max(1.1, whole.width / whole.height))), minHeight: "min(24rem, 62vw)", maxHeight: "min(60rem, calc(100vh - 6.5rem))" }
            : isProcess && !expanded
              ? // The normal height leaves room for the bars above and under the canvas inside the window. A tall area may need more.
                { height: `max(clamp(20rem, calc(100vh - 24rem), 38rem), min(${tall}px, ${area === WHOLE ? "85vh" : "calc(100vh - 9rem)"}))` }
              : undefined
        }
      >
        <div ref={canvas} className="relative min-w-0 flex-1">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            edgeTypes={edgeTypes}
            colorMode="light"
            minZoom={0.1}
            maxZoom={2.5}
            nodesConnectable={false}
            nodesDraggable={false}
            elementsSelectable={false}
            // The mouse wheel scrolls the page, not the diagram. Zoom with the buttons, a pinch, or Ctrl + wheel.
            zoomOnScroll={false}
            preventScrolling={false}
            panOnDrag={!still}
            zoomOnPinch={!still}
            zoomOnDoubleClick={!still}
            onInit={() => fit(rectOf(areaRef.current ?? WHOLE), 0)}
            // A move with an event behind it comes from the reader. A plain click also starts such a move, without a change.
            // So only a move that really changed the view means that no area is the shown one any more.
            onMoveStart={(_, v) => (moveFrom.current = v)}
            onMoveEnd={(event, v) => {
              const from = moveFrom.current
              if (event && from && (Math.abs(from.x - v.x) > 2 || Math.abs(from.y - v.y) > 2 || from.zoom !== v.zoom)) setArea(null)
            }}
            onNodeClick={(_, n) => clickable((n.data as FxNode["data"]).node) && onNodeClick(n.id)}
            onPaneClick={() => {
              setSelected(null)
              setPointed(null)
            }}
            proOptions={{ hideAttribution: true }}
          >
            <Background variant={BackgroundVariant.Dots} gap={20} size={1} color="var(--border)" />
            {noteMarks.size > 0 && (
              <ViewportPortal>
                {[...noteMarks].map(([id, note]) => {
                  const n = byId.get(id)
                  return n && !hiddenNotes.has(id) ? <NoteMark key={id} node={n} name={nodeName(n)} onOpen={() => openNotes(note)} /> : null
                })}
              </ViewportPortal>
            )}
            {!still && <Controls showInteractive={false} showFitView={false} position="bottom-right" />}
          </ReactFlow>
          {count > 0 && <StepCaption count={count} frame={frame} byId={byId} zoomButtons={!still} hint={flow.hint} />}
        </div>
        {selectedNode?.type === "c4" && <C4Panel flow={flow} node={selectedNode} onClose={() => setSelected(null)} onOpen={setSelected} />}
        {selectedNode?.type === "process" && <ProcessPanel flow={flow} node={selectedNode} painOf={painOf} onClose={() => setSelected(null)} onOpen={setSelected} />}
        {selectedNode && selectedNode.type !== "c4" && selectedNode.type !== "process" && <InfoPanel flow={flow} node={selectedNode} describe={describe} onClose={() => setSelected(null)} onStep={player.goTo} />}
        {legendOpen && !selectedNode && <LegendPanel flowId={flow.id} items={legendItems} working={!notesHidden} onClose={() => closeLegend()} />}
        {notesOpen && !selectedNode && (
          <NotesPanel
            flowId={flow.id}
            notes={noteList}
            working={!notesHidden}
            at={noteAt}
            pointed={pointed}
            nameOf={(id) => (byId.has(id) && !hiddenNotes.has(id) ? nodeName(byId.get(id)) : "")}
            onPoint={(id) => setPointed((current) => (current === id ? null : id))}
            onClose={() => closeNotes()}
          />
        )}
      </div>

      {/* The bar under the diagram: the play controls, or a hint when the diagram has no steps. */}
      <div className="border-t px-5 py-3.5 sm:px-6">
        {count === 0 ? (
          <p className="text-muted-foreground text-sm leading-relaxed">
            {still
              ? "Tap a component to read what it does. Open the full view to move and zoom the diagram."
              : touch
                ? "Tap a component to read what it does. Drag to move the diagram. Pinch to zoom."
                : isC4
                  ? "Click a person or a system to read what it does and to see its relations. Drag to move the diagram. Use the buttons, a pinch, or Ctrl + scroll to zoom."
                  : "Click a component to read what it does and to see its connections. Drag to move the diagram. Use the buttons, a pinch, or Ctrl + scroll to zoom."}
          </p>
        ) : (
          <PlayerBar
            flow={flow}
            player={player}
            follow={follow}
            setFollow={(on) => {
              setFollow(on)
              // Without "Follow the step" the reader wants the overview back, not the zoom of the last step.
              if (!on) show(WHOLE)
            }}
          />
        )}
      </div>
    </div>
  )
}

type Player = ReturnType<typeof usePlayer>

function PlayerBar({
  flow, player, follow, setFollow,
}: {
  flow: Flow
  player: Player
  follow: boolean
  setFollow: (v: boolean) => void
}) {
  const count = flow.timeline.length
  const nextSpeed = SPEEDS[(SPEEDS.indexOf(player.speed) + 1) % SPEEDS.length]
  return (
    // Play is the main action, so it comes first and it is the only orange button.
    <div className="flex flex-wrap items-center gap-x-2 gap-y-3">
      <Button onClick={player.toggle} className="min-w-24 sm:min-w-28">
        {player.playing ? <><Pause /> Pause</> : <><Play /> {player.index >= count - 1 && count > 0 ? "Play again" : "Play"}</>}
      </Button>
      <Button variant="outline" size="icon" onClick={player.prev} aria-label="Previous step" disabled={player.index < 0}><SkipBack /></Button>
      <Button variant="outline" size="icon" onClick={player.next} aria-label="Next step" disabled={player.index >= count - 1}><SkipForward /></Button>
      {/* The steps stand in one row. On a narrow screen the row gets its own line and scrolls sideways. */}
      <div className="-my-1 flex min-w-0 gap-1.5 overflow-x-auto px-0.5 py-1 max-lg:order-last max-lg:basis-full lg:mx-3 lg:flex-1">
        {flow.timeline.map((f, i) => (
          <Button
            key={f.num}
            size="sm"
            variant={i === player.index ? "secondary" : "outline"}
            onClick={() => player.goTo(i)}
            aria-current={i === player.index ? "step" : undefined}
            aria-label={`Step ${f.label}`}
            className={cn(
              "h-9 min-w-9 shrink-0 px-2 tabular-nums",
              i === player.index && "border-brand-strong bg-accent border font-bold",
              i < player.index && "bg-secondary",
              f.track === "qa" && "italic",
            )}
          >
            {f.label}
          </Button>
        ))}
      </div>
      <div className="ml-auto flex items-center gap-1">
        <Button variant={follow ? "secondary" : "ghost"} size="sm" onClick={() => setFollow(!follow)} aria-pressed={follow} aria-label="Follow the step" title="Zoom to the components of the current step">
          <Crosshair /> <span className="max-sm:hidden">Follow the step</span>
        </Button>
        <Button variant="ghost" size="sm" onClick={() => player.setSpeed(nextSpeed)} aria-label={`Speed ${player.speed} times. Change the speed.`} title="Change the speed" className="tabular-nums max-sm:hidden">
          {player.speed}×
        </Button>
        <Button variant="ghost" size="icon-sm" onClick={player.reset} aria-label="Back to the overview" title="Back to the overview" disabled={player.index < 0}><RotateCcw /></Button>
      </div>
    </div>
  )
}

// The text of the current step. It lies over the lower left corner of the canvas, so the canvas keeps its full height.
// Before the first step it tells the reader what to do.
function StepCaption({ count, frame, byId, zoomButtons, hint }: { count: number; frame?: Frame; byId: Map<string, FlowNode>; zoomButtons: boolean; hint?: string }) {
  // Node items repeat a step that an edge already shows, so they only add text when no edge has that step.
  const items = frame
    ? // An item without text is a line that only leads to the step. It lights up, and it adds no line of text.
      frame.items.filter((i, idx, all) => i.text && (i.edge ? true : !all.some((o) => o.edge && o.text && o.key === i.key)) && all.findIndex((o) => o.key === i.key && o.text === i.text) === idx)
    : []
  return (
    <div
      aria-live="polite"
      // The box leaves room for the zoom buttons in the lower right corner.
      className={cn(
        "bg-card/95 pointer-events-none absolute bottom-3 left-3 max-h-[calc(100%-1.5rem)] max-w-[min(40rem,calc(100%-5rem))] overflow-hidden rounded-lg border px-4 py-3 shadow-sm",
        "max-sm:bottom-2 max-sm:left-2 max-sm:max-h-[55%] max-sm:max-w-none max-sm:px-3 max-sm:py-3",
        zoomButtons ? "max-sm:right-12" : "max-sm:right-2",
      )}
    >
      {frame ? (
        <ul className="space-y-2 text-[0.9375rem] leading-snug max-sm:space-y-1.5 max-sm:text-sm">
          {items.map((i, k) => (
            <li key={k} className="flex items-baseline gap-2.5">
              <Badge className="tabular-nums">{i.key}</Badge>
              <span className="min-w-0">
                {i.text}
                {i.source && i.target && (
                  // A phone has no room for this second line. The lit components show the same there.
                  <span className="text-muted-foreground block text-[0.8125rem] max-sm:hidden">
                    {nodeName(byId.get(i.source))} → {nodeName(byId.get(i.target))}
                  </span>
                )}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[0.9375rem] leading-snug max-sm:text-sm">
          <strong>{count} steps.</strong> {hint ?? "Press Play to see how the data flows."}
        </p>
      )}
    </div>
  )
}

// The information about one component. It stands next to the diagram, so it never covers it.
// On a phone there is no room for both, so there it lies over the diagram.
function InfoPanel({
  flow, node, describe, onClose, onStep,
}: {
  flow: Flow
  node: FlowNode
  describe?: (label: string) => Description | undefined
  onClose: () => void
  onStep: (i: number) => void
}) {
  const scope = useCommentScope()
  const info = useMemo(() => {
    const name = nodeName(node)
    const full = node.type === "icon" ? node.label.join(" ") : name
    const kind = node.type === "icon" ? node.label.join(" ").match(/<([^>]+)>/)?.[1] : undefined
    // Every step where the component takes part.
    const steps: { idx: number; key: string; text: string; other?: string; dir?: "out" | "in" }[] = []
    flow.timeline.forEach((f, idx) => {
      for (const i of f.items) {
        if (i.node === node.id) steps.push({ idx, key: i.key, text: i.text })
        else if (i.source === node.id) steps.push({ idx, key: i.key, text: i.text, other: i.target, dir: "out" })
        else if (i.target === node.id) steps.push({ idx, key: i.key, text: i.text, other: i.source, dir: "in" })
      }
    })
    const seen = new Set<string>()
    const unique = steps.filter((s) => {
      const k = s.key + s.text
      if (seen.has(k)) return false
      seen.add(k)
      return true
    })
    // The components at the other end of its lines.
    const linked = [...new Set(flow.edges.flatMap((e) => (e.source === node.id ? [e.target] : e.target === node.id ? [e.source] : [])))]
      .map((id) => nodeName(flow.nodes.find((n) => n.id === id)))
      .filter(Boolean)
    return { name, kind, desc: describe?.(full), steps: unique, linked }
  }, [node, flow, describe])
  const img = node.type === "icon" ? iconUrl(node) : undefined
  const body = node.type === "box" ? node.body : []

  return (
    <aside {...markOverlay(nodePanelKey(flow.id, node.id), scope.sectionId)} className="bg-card z-10 flex flex-col border-l max-sm:absolute max-sm:inset-0 sm:w-[21rem] sm:shrink-0 xl:w-[24rem]" aria-label={`About ${info.name}`}>
      <div className="flex items-start gap-4 border-b p-6 max-sm:px-5 max-sm:py-4">
        {img && <img src={img} alt="" className="size-10 shrink-0" />}
        <div className="min-w-0 flex-1">
          <h3 className="text-lg leading-snug font-bold">{info.name}</h3>
          {info.kind && <p className="text-muted-foreground text-sm">{info.kind}</p>}
          <div className="mt-2 flex flex-wrap gap-1 empty:hidden">
            {/* The drawing may name the technology itself, for example "<LiteLLM>". Then the name of the icon is left out, because it can say something else. */}
            {node.type === "icon" && !info.kind && serviceOf(node.icon) && <Badge variant="outline">{serviceOf(node.icon)}</Badge>}
            {node.type === "box" && TONE_LABEL[node.tone] && <Badge variant="outline">{TONE_LABEL[node.tone]}</Badge>}
          </div>
        </div>
        <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="Close"><X /></Button>
      </div>
      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-6 max-sm:p-5 text-[0.9375rem] leading-relaxed">
        {info.desc ? (
          <>
            <p className="text-base">{info.desc.summary}</p>
            {info.desc.does && <Part title="What it does"><Bullets items={info.desc.does} /></Part>}
            {info.desc.tech && <Part title="Technology"><p>{info.desc.tech}</p></Part>}
            {info.desc.security && <Part title="Security"><Bullets items={info.desc.security} /></Part>}
          </>
        ) : body.length ? (
          <Bullets items={body} />
        ) : null}
        {info.desc && body.length > 0 && <Part title="In this diagram"><Bullets items={body} /></Part>}
        {info.linked.length > 0 && <Part title="Connected to"><Bullets items={info.linked} /></Part>}
        {info.steps.length > 0 && (
          <Part title="Steps in this flow">
            <ul className="space-y-1">
              {info.steps.map((s, k) => (
                <li key={k}>
                  <Button variant="ghost" onClick={() => onStep(s.idx)} className="h-auto w-full items-baseline justify-start gap-2 px-1.5 py-1 text-left font-normal whitespace-normal">
                    <Badge variant="secondary" className="tabular-nums">{s.key}</Badge>
                    <span className="flex-1">
                      {s.text}
                      {s.other && (
                        <span className="text-muted-foreground block text-xs">
                          {s.dir === "out" ? "to" : "from"} {nodeName(flow.nodes.find((n) => n.id === s.other))}
                        </span>
                      )}
                    </span>
                  </Button>
                </li>
              ))}
            </ul>
          </Part>
        )}
      </div>
    </aside>
  )
}

// The small marker on a component that has a note. It stands on the upper right corner of the component and opens the notes at that note.
// It keeps its size on the screen, so it is easy to hit when the diagram is zoomed out.
function NoteMark({ node, name, onOpen }: { node: FlowNode; name: string; onOpen: () => void }) {
  const zoom = useStore((st) => st.transform[2])
  return (
    <button
      type="button"
      onClick={(ev) => {
        ev.stopPropagation()
        onOpen()
      }}
      aria-label={`Open the note about ${name}`}
      title="This component has a note"
      className="nodrag nopan border-brand-strong bg-card text-foreground hover:bg-accent pointer-events-auto absolute z-10 flex size-6 cursor-pointer items-center justify-center rounded-full border-2 shadow-sm"
      style={{ left: node.x + node.w, top: node.y, transform: `translate(-50%, -50%) scale(${1 / Math.max(zoom, 0.25)})` }}
    >
      <StickyNote className="size-3.5" />
    </button>
  )
}

// The lines of a note as paragraphs and lists. The drawing breaks a sentence over several short lines, so that it fits a small box.
// Here those lines are one paragraph again. A line that starts with "• " or with a number and a point is an item of a list.
type NoteBlock = { kind: "p"; text: string } | { kind: "ul" | "ol"; items: string[] }
function noteBlocks(lines: string[]): NoteBlock[] {
  const blocks: NoteBlock[] = []
  let open = false
  for (const raw of lines) {
    const line = raw.trim()
    if (!line) {
      open = false
      continue
    }
    const bullet = line.match(/^[•·▪-]\s+(.*)$/)
    const numbered = line.match(/^\d+[.)]\s+(.*)$/)
    const last = blocks[blocks.length - 1]
    if (bullet || numbered) {
      const kind = bullet ? "ul" : "ol"
      const text = (bullet ?? numbered)![1]
      if (last && last.kind === kind) last.items.push(text)
      else blocks.push({ kind, items: [text] })
      open = true
      continue
    }
    // A line goes on with the line before it when that line has no end, or when this line starts with a small letter.
    const before = !last ? "" : last.kind === "p" ? last.text : last.items[last.items.length - 1]
    let goesOn = open && last && (!/[.!?:]$/.test(before) || /^[a-z(]/.test(line))
    // After a list, a line with several sentences that starts with a capital is a new paragraph, not the rest of the last item.
    if (goesOn && last.kind !== "p" && /^[A-Z]/.test(line) && /[.!?]\s+[A-Z]/.test(line)) goesOn = false
    if (goesOn && last.kind === "p") last.text += " " + line
    else if (goesOn && last.kind !== "p") last.items[last.items.length - 1] += " " + line
    else blocks.push({ kind: "p", text: line })
    open = true
  }
  return blocks
}

// The notes of the drawing. The panel stands next to the diagram, in the place of the information about a component.
// On a phone there is no room for both, so there it lies over the diagram.
function NotesPanel({
  flowId, notes, working, at, pointed, nameOf, onPoint, onClose,
}: {
  flowId: string
  notes: FlowNote[]
  /** True in the working view: it shows the lines for the team, and marks the notes that the client does not see. */
  working: boolean
  /** The note to scroll to. */
  at: string | null
  pointed: string | null
  nameOf: (id: string) => string
  onPoint: (id: string) => void
  onClose: () => void
}) {
  const scope = useCommentScope()
  const panel = useRef<HTMLElement>(null)
  const list = useRef<HTMLDivElement>(null)
  // The focus moves into the panel when it opens, so the keyboard and a screen reader go on there.
  useEffect(() => {
    panel.current?.focus({ preventScroll: true })
  }, [])
  useEffect(() => {
    if (!at) return
    const el = list.current?.querySelector<HTMLElement>(`[data-note="${CSS.escape(at)}"]`)
    if (el && list.current) list.current.scrollTo({ top: el.offsetTop - list.current.offsetTop - 16 })
  }, [at])
  return (
    <aside
      ref={panel}
      {...markOverlay(notesPanelKey(flowId), scope.sectionId)}
      tabIndex={-1}
      className="bg-card z-10 flex flex-col border-l outline-none max-sm:absolute max-sm:inset-0 sm:w-[21rem] sm:shrink-0 xl:w-[24rem]"
      aria-label="Notes of this diagram"
    >
      <div className="flex items-start gap-4 border-b p-6 max-sm:px-5 max-sm:py-4">
        <div className="min-w-0 flex-1">
          <h3 className="text-lg leading-snug font-bold">Notes</h3>
          <p className="text-muted-foreground text-sm">
            {notes.length === 1 ? "1 note" : `${notes.length} notes`} of this diagram
          </p>
        </div>
        <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="Close the notes"><X /></Button>
      </div>
      {/* Only the list scrolls. The title and the close button stay in place. */}
      <div ref={list} tabIndex={0} className="min-h-0 flex-1 space-y-3 overflow-y-auto p-6 max-sm:p-5 text-[0.9375rem] leading-relaxed outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:ring-inset">
        {notes.map((note) => {
          const lines = working && note.workingBody ? note.workingBody : note.body
          const about = note.about ? nameOf(note.about) : ""
          return (
            <article key={note.id} data-note={note.id} className={cn("bg-background rounded-lg border p-4", at === note.id && "border-brand-strong/60")}>
              {(note.title || (working && note.internal)) && (
                <div className="mb-1.5 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                  {note.title && <h4 className="min-w-0 flex-1 leading-snug font-semibold">{note.title}</h4>}
                  {working && note.internal && <Badge variant="outline" className="shrink-0">internal</Badge>}
                </div>
              )}
              <div className="space-y-2">
                {noteBlocks(lines).map((b, i) =>
                  b.kind === "p" ? (
                    <p key={i}>{b.text}</p>
                  ) : b.kind === "ul" ? (
                    <ul key={i} className="list-disc space-y-1 pl-5">{b.items.map((t, k) => <li key={k}>{t}</li>)}</ul>
                  ) : (
                    <ol key={i} className="list-decimal space-y-1 pl-5">{b.items.map((t, k) => <li key={k}>{t}</li>)}</ol>
                  ),
                )}
              </div>
              {about && note.about && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onPoint(note.about!)}
                  aria-pressed={pointed === note.about}
                  className={cn("mt-2 -ml-2 h-auto justify-start py-1 text-left whitespace-normal", pointed === note.about && "bg-accent")}
                >
                  <Crosshair /> <span>About: {about}</span>
                </Button>
              )}
            </article>
          )
        })}
      </div>
    </aside>
  )
}

// One line of the legend panel: a small sample and what it means.
// `group` says what the sample is. The panel puts the shapes, the lines and the signs each under their own heading.
type LegendGroup = "shape" | "line" | "sign"
type LegendItem = { key: string; group: LegendGroup; mark: React.ReactNode; text: string; internal?: boolean }
const LEGEND_GROUPS: { id: LegendGroup; name: string }[] = [
  { id: "shape", name: "Shapes" },
  { id: "line", name: "Lines" },
  { id: "sign", name: "Signs" },
]

// The legend that the drawing itself has. Each entry gets a sample in the same colour and line style as the canvas:
// a line uses the colour of the lines (EDGE_COLOR), a box uses the fill and the border of the boxes (TONE_STYLE).
function drawnLegend(flow: Flow): LegendItem[] {
  return (flow.legend ?? []).map((entry, i) => {
    const m = entry.mark
    let mark: React.ReactNode = <span className="bg-border inline-block size-1.5 rounded-full" />
    const group: LegendGroup = m?.kind === "line" ? "line" : m?.kind === "box" ? "shape" : "sign"
    if (m?.kind === "line") {
      mark = (
        <svg width="32" height="10" viewBox="0 0 32 10" aria-hidden className="shrink-0">
          <line x1="1" y1="5" x2={m.dashed ? 31 : 24} y2="5" stroke={EDGE_COLOR[m.tone]} strokeWidth="2" strokeDasharray={m.dashed ? "5 4" : undefined} strokeLinecap="round" />
          {!m.dashed && <path d="M23 1.5 L30.5 5 L23 8.5 Z" fill={EDGE_COLOR[m.tone]} />}
        </svg>
      )
    } else if (m?.kind === "box") {
      const tone = TONE_STYLE[m.tone]
      mark = <span className={cn("inline-block h-4 w-7 shrink-0 rounded-[5px] border-2", m.dashed && "border-dashed")} style={{ background: tone.bg, borderColor: tone.border }} />
    } else if (m?.kind === "symbol") {
      mark = <span className={cn("text-foreground shrink-0 leading-none", m.text === "</>" ? "font-mono text-xs font-bold" : "text-base")}>{m.text}</span>
    }
    return { key: String(i), group, mark, text: entry.text, internal: entry.internal }
  })
}

// The legend of the diagram. The panel stands next to the diagram, in the place of the notes and of the information about a component.
// On a phone there is no room for both, so there it lies over the diagram.
function LegendPanel({ flowId, items, working, onClose }: { flowId: string; items: LegendItem[]; working: boolean; onClose: () => void }) {
  const scope = useCommentScope()
  const panel = useRef<HTMLElement>(null)
  // The focus moves into the panel when it opens, so the keyboard and a screen reader go on there.
  useEffect(() => {
    panel.current?.focus({ preventScroll: true })
  }, [])
  const groups = LEGEND_GROUPS.map((g) => ({ ...g, items: items.filter((i) => i.group === g.id) })).filter((g) => g.items.length > 0)
  return (
    <aside
      ref={panel}
      {...markOverlay(legendPanelKey(flowId), scope.sectionId)}
      tabIndex={-1}
      className="bg-card z-10 flex flex-col border-l outline-none max-sm:absolute max-sm:inset-0 sm:w-[21rem] sm:shrink-0 xl:w-[24rem]"
      aria-label="Legend of this diagram"
    >
      <div className="flex items-start gap-4 border-b p-6 max-sm:px-5 max-sm:py-4">
        <div className="min-w-0 flex-1">
          <h3 className="text-lg leading-snug font-bold">Legend</h3>
          <p className="text-muted-foreground text-sm">What the colours, lines and signs of this diagram mean</p>
        </div>
        <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="Close the legend"><X /></Button>
      </div>
      {/* Only the list scrolls. The title and the close button stay in place. */}
      {/* A legend with more than one kind of sample shows the shapes, the lines and the signs each under a small heading. */}
      <div tabIndex={0} className="min-h-0 flex-1 space-y-6 overflow-y-auto p-6 text-[0.9375rem] leading-snug outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:ring-inset max-sm:p-5">
        {groups.map((g) => (
          <section key={g.id} aria-label={groups.length > 1 ? g.name : undefined} className="border-t pt-6 first:border-t-0 first:pt-0">
            {groups.length > 1 && <h4 className="text-muted-foreground mb-3 text-xs font-semibold tracking-wide uppercase">{g.name}</h4>}
            <ul className="space-y-3.5">
              {g.items.map((i) => (
                <li key={i.key} className="flex items-start gap-3.5">
                  {/* Every sample stands in a box of the same width, so the texts start on one line. */}
                  <span className="flex h-5 w-9 shrink-0 items-center justify-center">{i.mark}</span>
                  <span className="min-w-0 flex-1">
                    {i.text}
                    {working && i.internal && <Badge variant="outline" className="ml-2 align-middle">internal</Badge>}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </aside>
  )
}

// The legend of a C4 diagram. It lists only the kinds of shape that this diagram has.
function c4Legend(flow: Flow): LegendItem[] {
  const has = (test: (n: C4Shape) => boolean) => flow.nodes.some((n) => n.type === "c4" && test(n))
  const swatch = "inline-block h-4 w-7 shrink-0 rounded-[5px] border-2"
  const items: LegendItem[] = []
  if (has((n) => n.kind === "person" && n.scope !== "external")) items.push({ key: "p", group: "shape", mark: <Avatar external={false} size={20} />, text: "Person in the organisation" })
  if (has((n) => n.kind === "person" && n.scope === "external")) items.push({ key: "pe", group: "shape", mark: <Avatar external size={20} />, text: "Person outside the organisation" })
  if (has((n) => n.scope === "focus")) items.push({ key: "f", group: "shape", mark: <span className={cn(swatch, "bg-foreground border-foreground border-t-primary")} />, text: "The system in focus" })
  if (has((n) => n.kind === "container")) items.push({ key: "c", group: "shape", mark: <span className={cn(swatch, "bg-card border-[color-mix(in_oklab,var(--foreground)_28%,var(--border))]")} />, text: "Container (a part that runs or stores data)" })
  // A process drawing calls the systems of the organisation "existing systems". The C4 drawings give them no special name.
  const existing = has((n) => n.kind === "system" && n.scope === "internal" && /^existing/i.test(n.role))
  if (has((n) => n.kind === "system" && n.scope === "internal")) items.push({ key: "s", group: "shape", mark: <span className={cn(swatch, "bg-secondary border-border")} />, text: existing ? "Existing system" : "Other system" })
  if (has((n) => n.kind === "system" && n.scope === "external")) items.push({ key: "se", group: "shape", mark: <span className={cn(swatch, "bg-background border-edge border-dashed")} />, text: "System outside the organisation" })
  if (flow.edges.some((e) => e.dashed)) items.push({ key: "d", group: "line", mark: <span className="inline-block w-7 shrink-0 border-t-2 border-dashed" style={{ borderColor: "var(--edge)" }} />, text: "Dashed line: not clear from the sources" })
  return items
}

// The information about one shape of a C4 diagram: what the drawing says about it, and its relations.
// A relation is a button that opens the shape at its other end.
function C4Panel({ flow, node, onClose, onOpen }: { flow: Flow; node: FlowNode & C4Shape; onClose: () => void; onOpen: (id: string) => void }) {
  const scope = useCommentScope()
  const relations = flow.edges
    .filter((e) => e.source === node.id || e.target === node.id)
    .map((e) => {
      const out = e.source === node.id
      const other = flow.nodes.find((n) => n.id === (out ? e.target : e.source))
      return { id: e.id, out, both: e.arrowStart && e.arrowEnd, other, text: e.label.filter((l) => !/^\[.*\]$/.test(l)).join(" "), tech: e.label.filter((l) => /^\[.*\]$/.test(l)).join(" ").replace(/^\[|\]$/g, "") }
    })
  const icon = node.kind === "container" ? techIcon(node.technology) : undefined
  return (
    <aside {...markOverlay(nodePanelKey(flow.id, node.id), scope.sectionId)} className="bg-card z-10 flex flex-col border-l max-sm:absolute max-sm:inset-0 sm:w-[21rem] sm:shrink-0 xl:w-[24rem]" aria-label={`About ${node.title}`}>
      <div className="flex items-start gap-4 border-b p-6 max-sm:px-5 max-sm:py-4">
        {node.kind === "person" ? <Avatar external={node.scope === "external"} size={44} /> : icon ? <img src={icon} alt="" className="size-10 shrink-0" /> : null}
        <div className="min-w-0 flex-1">
          <h3 className="text-lg leading-snug font-bold">{node.title}</h3>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Badge variant="outline">{node.role}</Badge>
            {node.note && <Badge variant="secondary">{node.note}</Badge>}
          </div>
        </div>
        <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="Close"><X /></Button>
      </div>
      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-6 max-sm:p-5 text-[0.9375rem] leading-relaxed">
        {node.description && <p className="text-base">{node.description}</p>}
        {node.technology && <Part title="Technology"><p>{node.technology}</p></Part>}
        {relations.length > 0 && (
          <Part title="Relations">
            <ul className="space-y-1">
              {relations.map((r) => (
                <li key={r.id}>
                  <Button variant="ghost" onClick={() => r.other && onOpen(r.other.id)} className="h-auto w-full flex-col items-start gap-0.5 px-2 py-1.5 text-left font-normal whitespace-normal">
                    <span className="text-muted-foreground text-xs">
                      {r.both ? "with" : r.out ? "to" : "from"} <span className="text-foreground font-semibold">{nodeName(r.other)}</span>
                    </span>
                    <span>{r.text}</span>
                    {r.tech && <span className="text-muted-foreground text-xs">{r.tech}</span>}
                  </Button>
                </li>
              ))}
            </ul>
          </Part>
        )}
      </div>
    </aside>
  )
}

// The legend of a process drawing.
function processLegend(flow: Flow): LegendItem[] {
  const has = (test: (n: FlowNode & ProcessShape) => boolean) => flow.nodes.some((n) => n.type === "process" && test(n))
  const swatch = "inline-block h-4 w-7 shrink-0 rounded-[5px] border-2"
  const diamond = (sign: string) => (
    <span className="relative inline-flex size-5 shrink-0 items-center justify-center">
      <span className="bg-secondary absolute inset-[2px] rotate-45 border-[1.5px]" style={{ borderColor: "var(--edge)" }} />
      <span className="text-foreground relative text-[11px] leading-none font-bold">{sign}</span>
    </span>
  )
  // A to-be drawing has three kinds of step, by who does the step. Then the legend names those, in place of the plain "Step".
  const modes = has((n) => n.mode !== undefined)
  const pill = "inline-block h-4 w-7 shrink-0 rounded-full border"
  const items: LegendItem[] = modes
    ? [
        { key: "me", group: "shape", mark: <span className={cn(swatch, MODE_CLASS.engine)} />, text: "Done in the product" },
        { key: "ma", group: "shape", mark: <span className={cn(swatch, MODE_CLASS.assisted)} />, text: "Decision of a person, with output of the engine" },
        { key: "mm", group: "shape", mark: <span className={cn(swatch, MODE_CLASS.manual)} />, text: "Manual, outside the engine" },
      ]
    : [{ key: "s", group: "shape", mark: <span className={cn(swatch, "bg-card border-border")} />, text: "Step" }]
  if (has((n) => n.kind === "feature" && !n.later)) items.push({ key: "f1", group: "shape", mark: <span className={cn(pill, "bg-accent border-brand-strong/50")} />, text: "Feature of the first release" })
  if (has((n) => n.kind === "feature" && n.later === true)) items.push({ key: "f2", group: "shape", mark: <span className={cn(pill, "border-edge/70 bg-background border-dashed")} />, text: "Feature for later" })
  if (has((n) => n.solves !== undefined))
    items.push({
      key: "v",
      group: "sign",
      mark: <span className="flex size-5 shrink-0 items-center justify-center rounded-full text-[10px] leading-none font-bold text-white" style={{ background: "var(--status-done)" }}>✓</span>,
      text: "Addresses a pain point of today",
    })
  if (has((n) => n.pains !== undefined)) items.push({ key: "p", group: "shape", mark: <span className={swatch} style={{ background: PAIN_BG, borderColor: PAIN_BORDER }} />, text: "Step with a pain point" })
  if (has((n) => n.optional === true)) items.push({ key: "o", group: "shape", mark: <span className={cn(swatch, "bg-card border-border border-dashed")} />, text: "Step in some cases only" })
  if (has((n) => n.kind === "decision")) items.push({ key: "d", group: "shape", mark: diamond(""), text: "Decision" })
  if (has((n) => n.kind === "parallel")) items.push({ key: "+", group: "shape", mark: diamond("+"), text: "All branches run" })
  if (has((n) => n.kind === "inclusive")) items.push({ key: "i", group: "shape", mark: diamond("○"), text: "One or more branches run" })
  return items
}

// The information about one step or decision of a process drawing: who does it, what the drawing says, its pain points,
// and the steps before and after it. A step before or after is a button that opens that step.
function ProcessPanel({
  flow, node, painOf, onClose, onOpen,
}: {
  flow: Flow
  node: FlowNode & ProcessShape
  painOf?: (id: string) => { title: string; text: string } | undefined
  onClose: () => void
  onOpen: (id: string) => void
}) {
  const scope = useCommentScope()
  const byId = new Map(flow.nodes.map((n) => [n.id, n]))
  // The next real step or decision at the end of a line. A split without a question is passed, because it has no name.
  const links = (out: boolean) =>
    flow.edges
      .filter((e) => (out ? e.source : e.target) === node.id)
      .map((e) => ({ id: e.id, other: byId.get(out ? e.target : e.source), text: e.label.join(" ") }))
      .filter((l) => l.other && nodeName(l.other))
  const before = links(false), after = links(true)
  const pains = (node.pains ?? []).map((id) => painOf?.(id)).filter((p): p is { title: string; text: string } => Boolean(p))
  // A to-be drawing names the pain points of today that a step addresses, and the features of the product that support the step.
  const solved = (node.solves ?? []).map((id) => painOf?.(id)).filter((p): p is { title: string; text: string } => Boolean(p))
  const now = (node.features ?? []).filter((f) => !f.later), later = (node.features ?? []).filter((f) => f.later)
  const MODE_TEXT = { engine: "Done in the product", assisted: "Decision of a person, with output of the product", manual: "Manual, outside the product" } as const
  const list = (title: string, items: typeof before) =>
    items.length > 0 && (
      <Part title={title}>
        <ul className="space-y-1">
          {items.map((l) => (
            <li key={l.id}>
              <Button variant="ghost" onClick={() => l.other && clickable(l.other) && onOpen(l.other.id)} className="h-auto w-full flex-col items-start gap-0.5 px-2 py-1.5 text-left font-normal whitespace-normal">
                {l.text && <span className="text-muted-foreground text-xs">{l.text}</span>}
                <span>{nodeName(l.other)}</span>
              </Button>
            </li>
          ))}
        </ul>
      </Part>
    )
  return (
    <aside {...markOverlay(nodePanelKey(flow.id, node.id), scope.sectionId)} className="bg-card z-10 flex flex-col border-l max-sm:absolute max-sm:inset-0 sm:w-[21rem] sm:shrink-0 xl:w-[24rem]" aria-label={`About ${nodeName(node)}`}>
      <div className="flex items-start gap-4 border-b p-6 max-sm:px-5 max-sm:py-4">
        <div className="min-w-0 flex-1">
          <h3 className="text-lg leading-snug font-bold">
            {node.code && <span className="text-brand-strong mr-2 tabular-nums">{node.code}</span>}
            {node.title}
          </h3>
          <div className="mt-2 flex flex-wrap gap-1.5 empty:hidden">
            {node.kind === "decision" && <Badge variant="outline">Decision</Badge>}
            {node.mode && <Badge variant={node.mode === "engine" ? "default" : "outline"} className={node.mode === "engine" ? "bg-foreground text-background" : undefined}>{MODE_TEXT[node.mode]}</Badge>}
            {node.optional && <Badge variant="outline">In some cases only</Badge>}
            {node.pains !== undefined && <Badge variant="outline" style={{ background: PAIN_BG, borderColor: PAIN_BORDER }}>Pain point</Badge>}
          </div>
        </div>
        <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="Close"><X /></Button>
      </div>
      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-6 max-sm:p-5 text-[0.9375rem] leading-relaxed">
        {node.role && <Part title="Who"><p>{node.role}</p></Part>}
        {node.detail.length > 0 && <Part title="In the process map"><Bullets items={node.detail} /></Part>}
        {pains.length > 0 && (
          <Part title={pains.length === 1 ? "Pain point" : "Pain points"}>
            <ul className="space-y-3">
              {pains.map((p) => (
                <li key={p.title}>
                  <p className="font-semibold">{p.title}</p>
                  <p>{p.text}</p>
                </li>
              ))}
            </ul>
          </Part>
        )}
        {now.length > 0 && <Part title="Features of the first release"><Bullets items={now.map((f) => f.name)} /></Part>}
        {later.length > 0 && <Part title="Features for later"><Bullets items={later.map((f) => f.name)} /></Part>}
        {solved.length > 0 && (
          <Part title={solved.length === 1 ? "Pain point of today that this step addresses" : "Pain points of today that this step addresses"}>
            <ul className="space-y-3">
              {solved.map((p) => (
                <li key={p.title}>
                  <p className="font-semibold">{p.title}</p>
                  <p>{p.text}</p>
                </li>
              ))}
            </ul>
          </Part>
        )}
        {list("Before", before)}
        {list("After", after)}
      </div>
    </aside>
  )
}

function Part({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    // A line above each part, except the first, shows where one part ends and the next begins.
    <section className="border-t pt-6 first:border-t-0 first:pt-0">
      <h4 className="text-muted-foreground mb-2 text-xs font-semibold tracking-wide uppercase">{title}</h4>
      {children}
    </section>
  )
}

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="list-disc space-y-1.5 pl-5">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  )
}
