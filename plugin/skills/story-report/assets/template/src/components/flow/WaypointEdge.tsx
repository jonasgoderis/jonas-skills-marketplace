import { memo } from "react"
import { EdgeLabelRenderer, useStore, type Edge, type EdgeProps } from "@xyflow/react"
import { cn } from "@/lib/utils"
import { EDGE_COLOR } from "./theme"
import type { FlowEdge, Point } from "./types"
import type { PlayState } from "./nodes"
import { jumpRadiusAt, pathWithJumps, type Jump } from "./jumps"
import { COMMENTS_ENABLED, markEdge } from "@/comments/marks"

export type FxEdgeData = {
  edge: FlowEdge
  state: PlayState
  showLabel: boolean
  /** The line is a relation of a C4 diagram. Its label always shows, and it grows when the diagram is zoomed out. */
  relation?: boolean
  speed: number
  activeKeys: string[]
  /** The places where this line jumps over another line. */
  jumps?: Jump[]
}
export type FxEdge = Edge<FxEdgeData>

function lengthOf(pts: Point[]) {
  let l = 0
  for (let i = 1; i < pts.length; i++) l += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y)
  return l
}
// Point at fraction f (0..1) of the polyline.
function pointAt(pts: Point[], f: number): Point {
  let rest = lengthOf(pts) * f
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i]
    const seg = Math.hypot(b.x - a.x, b.y - a.y)
    if (rest <= seg || i === pts.length - 1) {
      const r = seg ? Math.min(1, rest / seg) : 0
      return { x: a.x + (b.x - a.x) * r, y: a.y + (b.y - a.y) * r }
    }
    rest -= seg
  }
  return pts[0]
}
function arrow(from: Point, to: Point, size = 9) {
  const ang = Math.atan2(to.y - from.y, to.x - from.x)
  const p1 = { x: to.x - size * Math.cos(ang - 0.42), y: to.y - size * Math.sin(ang - 0.42) }
  const p2 = { x: to.x - size * Math.cos(ang + 0.42), y: to.y - size * Math.sin(ang + 0.42) }
  return `M${to.x},${to.y} L${p1.x},${p1.y} L${p2.x},${p2.y} Z`
}

export const WaypointEdge = memo(({ id, data }: EdgeProps<FxEdge>) => {
  if (!data) return null
  const { edge, state, showLabel, speed, activeKeys, relation, jumps } = data
  const pts = edge.points
  if (pts.length < 2) return null
  // The line with its jumps over the lines that it crosses. The moving dot of a playing step follows the same path.
  // In a zoomed-out diagram the arcs are drawn larger, so they stay visible.
  const radius = useStore((st) => (jumps?.length ? jumpRadiusAt(st.transform[2]) : 0))
  const d = pathWithJumps(pts, jumps, radius)
  const active = state === "active"
  const color = active && edge.tone === "grey" ? "var(--status-running)" : EDGE_COLOR[edge.tone]
  const width = active ? 3.5 : 2
  const labelAt = edge.labelAt ?? pointAt(pts, (edge.labelPos + 1) / 2)
  // The label of a relation grows when the diagram is zoomed out, so it stays readable in the overview.
  const relationScale = useStore((st) => Math.min(1.9, Math.max(1, 0.85 / st.transform[2])))
  // Zoomed out, the label leaves out the technology in square brackets. The information panel still gives it.
  const brief = relationScale > 1.25
  // The label of a playing step is scaled up when the diagram is zoomed out, so it stays readable.
  // The lines of a clicked component keep their size: there are several of them, and large labels would cover the components.
  const activeScale = useStore((st) => Math.min(2.2, Math.max(1, 1 / st.transform[2])))
  const dur = Math.max(0.6, lengthOf(pts) / 420) / speed
  // A label that is not part of the playing step is hidden when the diagram is zoomed far out.
  // It would be too small to read there, and it would cover the names of the components.
  const tooSmall = useStore((st) => st.transform[2] < 0.6)
  // While a step plays, the label shows only the lines of that step.
  // In a zoomed-out diagram the full text would cover the components, so the label shows only the step numbers there.
  // The text box in the corner of the diagram gives the full text.
  const playing = active && activeKeys.length > 0
  const mine = edge.steps.filter((s) => activeKeys.includes(s.key))
  // A line without a step number of its own keeps its label, for example the answer "Yes" of a decision in a process drawing.
  const lines = playing && (mine.length > 0 || !relation) ? (tooSmall ? [mine.map((s) => s.key).join(" · ")] : mine.map((s) => `${s.key}. ${s.text}`)) : edge.label
  // The mark that makes this line a target for a comment of the team. It is empty in the build for the client.
  const mark = markEdge(id, edge.label.join(" "))
  return (
    <>
      <g className="fx-edge" style={{ opacity: state === "dim" ? 0.18 : 1 }} {...mark}>
        {/* A wide invisible line. It lets the mouse point at the thin line while the team picks a target. It never catches the mouse otherwise. */}
        {COMMENTS_ENABLED && <path className="cm-edge-hit" d={d} fill="none" stroke="transparent" strokeWidth={18} style={{ pointerEvents: "none" }} />}
        <path className="fx-edge-line" d={d} fill="none" stroke={color} strokeWidth={width} strokeDasharray={edge.dashed ? "7 5" : undefined} />
        {edge.arrowEnd && <path d={arrow(pts[pts.length - 2], pts[pts.length - 1])} fill={color} />}
        {edge.arrowStart && <path d={arrow(pts[1], pts[0])} fill={color} />}
        {active && (
          <circle r={5.5} fill={color} stroke="var(--background)" strokeWidth={1.5}>
            <animateMotion dur={`${dur}s`} repeatCount="indefinite" path={d} />
          </circle>
        )}
      </g>
      {showLabel && lines.length > 0 && relation && (
        <EdgeLabelRenderer>
          <div
            {...mark}
            className={cn(
              "nodrag nopan pointer-events-none absolute w-max max-w-[260px] rounded-md px-2 py-1 text-center text-[12px] leading-tight transition-opacity duration-300",
              active ? "bg-card text-foreground z-10 font-medium shadow-md ring-2 ring-[var(--status-running)]" : "bg-background/95 text-foreground/85",
            )}
            style={{ transform: `translate(-50%, -50%) translate(${labelAt.x}px, ${labelAt.y}px) scale(${relationScale})`, opacity: state === "dim" ? 0.25 : 1 }}
          >
            {lines
              .filter((l) => !(brief && /^\[.*\]$/.test(l)))
              .map((l, i) => (
                // A line in square brackets is the technology of the relation. It is shown quieter.
                <div key={i} className={/^\[.*\]$/.test(l) ? "text-muted-foreground text-[10.5px]" : undefined}>
                  {l}
                </div>
              ))}
          </div>
        </EdgeLabelRenderer>
      )}
      {showLabel && lines.length > 0 && !relation && (

        <EdgeLabelRenderer>
          <div
            {...mark}
            className={cn(
              "nodrag nopan pointer-events-none absolute max-w-[300px] rounded px-1.5 py-0.5 text-center text-[11px] leading-tight transition-opacity duration-300",
              playing && tooSmall && "rounded-full px-2 font-bold tabular-nums",
              active ? "z-10 bg-card font-medium text-foreground shadow-md ring-2 ring-[var(--status-running)]" : "bg-background/90 text-muted-foreground",
            )}
            style={{ transform: `translate(-50%, -50%) translate(${labelAt.x}px, ${labelAt.y}px) scale(${active && activeKeys.length ? activeScale : 1})`, opacity: state === "dim" ? 0.15 : !active && tooSmall ? 0 : 1 }}
          >
            {lines.map((l, i) => (
              <div key={i}>{l}</div>
            ))}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  )
})

export const edgeTypes = { waypoint: WaypointEdge }
