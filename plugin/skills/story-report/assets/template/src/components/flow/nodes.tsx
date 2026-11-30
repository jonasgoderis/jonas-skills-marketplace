import { memo } from "react"
import { Handle, Position, useStore, type Node, type NodeProps } from "@xyflow/react"
import { Activity } from "lucide-react"
import { cn } from "@/lib/utils"
import { BoundaryNode, C4Node } from "./c4"
import { iconUrl } from "./icons"
import { LaneNode, ProcessNode } from "./process"
import { TONE_STYLE } from "./theme"
import type { FlowNode } from "./types"
import { markNode } from "@/comments/marks"
import { opensPanel } from "./openMark"

export type PlayState = "idle" | "active" | "dim"
export type FxData = {
  node: FlowNode
  state: PlayState
  clickable: boolean
  /** The id of the diagram. It is part of the key that opens the panel of a node. */
  flowId: string
  selected: boolean
  nameScale?: number
  /** The distance to the nearest icon in the same row. The name under an icon stays narrower than this. */
  room?: number
  /** True for a loose title above a frame. It grows when the diagram is zoomed out. */
  caption?: boolean
}
export type FxNode = Node<FxData>

// Edges are drawn from their own points, so the handles only exist to satisfy React Flow.
function Handles() {
  return (
    <>
      <Handle type="target" position={Position.Top} isConnectable={false} />
      <Handle type="source" position={Position.Bottom} isConnectable={false} />
    </>
  )
}

const stateClass = (s: PlayState) => (s === "dim" ? "fx-dim" : "")

// A large diagram is shown zoomed out, and then the names under the icons are too small to read.
// This gives the factor that makes a name larger when the diagram is zoomed out.
function useLabelScale(max: number) {
  return useStore((s) => Math.min(max, Math.max(1, 0.9 / s.transform[2])))
}

// A label like "Orders API <Container Apps>" shows the part in <> as a smaller second line.
export function splitLabel(lines: string[]) {
  const text = lines.join(" ")
  const m = text.match(/^(.*?)\s*<([^>]+)>\s*(.*)$/)
  if (m) return { name: m[1], kind: m[2], extra: m[3] }
  return { name: text, kind: "", extra: "" }
}

export const IconNode = memo(({ id, data }: NodeProps<FxNode>) => {
  const n = data.node
  const scale = useLabelScale(data.nameScale ?? 1.7)
  if (n.type !== "icon") return null
  const { name, kind, extra } = splitLabel(n.label)
  const src = iconUrl(n)
  return (
    <div
      {...markNode(id, n.label.join(" "))}
      {...opensPanel(data, id)}
      className={cn(
        "fx-node relative h-full w-full",
        stateClass(data.state),
        (data.state === "active" || data.selected) && "fx-icon-active",
        data.clickable && "cursor-pointer",
      )}
    >
      <Handles />
      {src ? (
        <img src={src} alt="" draggable={false} className="h-full w-full object-contain transition-transform duration-300" />
      ) : (
        <div className="bg-card flex h-full w-full items-center justify-center rounded-lg border">
          <Activity className="text-muted-foreground size-1/2" />
        </div>
      )}
      {(name || kind) && (
        <div
          className="pointer-events-none absolute top-full left-1/2 mt-1 w-max text-center leading-tight"
          // A small icon is a marker in the corner of a box and stands close to other markers. Its name keeps its size, so the names do not overlap.
          // The name of a normal icon grows when the diagram is zoomed out. Its largest width shrinks by the same factor,
          // and it never gets wider than the distance to the next icon. So a long name breaks over more lines and does not cover its neighbour.
          style={{
            transform: `translateX(-50%) scale(${n.w < 48 ? 1 : scale})`,
            transformOrigin: "top center",
            maxWidth: n.w < 48 ? 150 : Math.max(52, Math.min(150, ((data.room ?? 150) - 8) / scale)),
          }}
        >
          <div
            className={cn(
              "rounded px-1 text-[12px] font-medium",
              data.state === "active" || data.selected ? "bg-primary/25 text-foreground" : "bg-background/85",
            )}
          >
            {name}
          </div>
          {kind && <div className="bg-background/85 text-muted-foreground rounded px-1 text-[10.5px]">{kind}</div>}
          {extra && <div className="bg-background/85 text-muted-foreground rounded px-1 text-[10.5px]">{extra}</div>}
        </div>
      )}
    </div>
  )
})

export const BoxNode = memo(({ id, data }: NodeProps<FxNode>) => {
  const n = data.node
  if (n.type !== "box") return null
  const t = TONE_STYLE[n.tone]
  return (
    <div
      {...markNode(id, [n.title, ...n.body].filter(Boolean).join(" "))}
      {...opensPanel(data, id)}
      className={cn(
        "fx-node text-card-foreground h-full w-full overflow-hidden rounded-md border-2 px-2.5 py-1.5 text-[11.5px] leading-snug",
        n.center && "flex flex-col items-center justify-center text-center",
        n.dashed && "border-dashed",
        stateClass(data.state),
        (data.state === "active" || data.selected) && "fx-active",
        data.clickable && "cursor-pointer hover:brightness-[0.98]",
      )}
      style={{ background: t.bg, borderColor: t.border }}
    >
      <Handles />
      {n.title && <div className={cn("font-semibold", !n.center && "text-[12.5px]", n.body.length > 0 && "mb-0.5")}>{n.title}</div>}
      {n.body.map((l, i) => (
        <div key={i}>{l}</div>
      ))}
    </div>
  )
})

export const DiamondNode = memo(({ id, data }: NodeProps<FxNode>) => {
  const n = data.node
  if (n.type !== "diamond") return null
  const lit = data.state === "active" || data.selected
  return (
    <div {...markNode(id, n.title)} {...opensPanel(data, id)} className={cn("fx-node relative h-full w-full", stateClass(data.state), data.clickable && "cursor-pointer")}>
      <Handles />
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
        <polygon
          points="50,1 99,50 50,99 1,50"
          fill="var(--accent)"
          stroke={lit ? "var(--status-running)" : "color-mix(in oklab, var(--primary) 60%, var(--border))"}
          strokeWidth={lit ? 3 : 2}
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center px-[18%] text-center text-[11.5px] leading-tight font-semibold">{n.title}</div>
    </div>
  )
})

export const GroupNode = memo(({ id, data }: NodeProps<FxNode>) => {
  const n = data.node
  const scale = useLabelScale(2)
  if (n.type !== "group") return null
  return (
    <div {...markNode(id, [n.title, ...n.body].filter(Boolean).join(" "))} className={cn("fx-node border-border pointer-events-none h-full w-full rounded-md border-2 border-dashed", data.state === "dim" && "opacity-60")}>
      <Handles />
      {(n.title || n.body.length > 0) && (
        // The title starts to the right of the small icon that draw.io puts in the corner of a group.
        // The title is scaled up when the diagram is zoomed out. Its largest width shrinks by the same factor, so it stays inside the frame.
        <div className="pt-3 pl-[76px]">
          <div className="w-max leading-tight" style={{ transform: `scale(${scale})`, transformOrigin: "top left", maxWidth: Math.max(90, (n.w - 88) / scale) }}>
            {n.title && <div className="text-[13px] font-semibold">{n.title}</div>}
            {n.body.map((l, i) => (
              <div key={i} className="text-muted-foreground text-[11px]">
                {l}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
})

export const TextNode = memo(({ id, data }: NodeProps<FxNode>) => {
  const n = data.node
  const scale = useLabelScale(2.6)
  if (n.type !== "text") return null
  return (
    <div {...markNode(id, [n.title, ...n.body].filter(Boolean).join(" "))} className={cn("fx-node h-full w-full text-[11.5px] leading-tight", stateClass(data.state))}>
      <Handles />
      {/* A caption above a frame names a whole part of the drawing. It grows when the diagram is zoomed out, from its lower left corner, so it stays above its frame. */}
      {n.title && (
        <div
          className={cn("font-semibold", data.caption && "flex h-full w-max items-end text-[13px]")}
          style={data.caption ? { transform: `scale(${scale})`, transformOrigin: "bottom left" } : undefined}
        >
          {n.title}
        </div>
      )}
      {n.body.map((l, i) => (
        <div key={i}>{l}</div>
      ))}
    </div>
  )
})

// "container" and not "group": React Flow has its own styling for a node type called "group".
export const nodeTypes = { icon: IconNode, box: BoxNode, diamond: DiamondNode, container: GroupNode, text: TextNode, c4: C4Node, boundary: BoundaryNode, process: ProcessNode, lane: LaneNode }
