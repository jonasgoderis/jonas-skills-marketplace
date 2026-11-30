import { memo } from "react"
import { Handle, Position, useInternalNode, useStore, ViewportPortal, type NodeProps } from "@xyflow/react"
import { cn } from "@/lib/utils"
import type { FxNode } from "./nodes"
import { markNode } from "@/comments/marks"
import { opensPanel } from "./openMark"

/*
 * The shapes of a process drawing in the style of the report: a step, a decision, the start and the end, and a track.
 * draw.io gives the place and the size of a shape. The look is made here.
 *
 * A process drawing is large, so the viewer often shows it zoomed out. Then normal text is too small to read.
 * So a step has two states. Zoomed out, it shows its number and its name in letters that fill the box.
 * Zoomed in, it also shows who does the step and what the drawing says about it. The information panel always shows everything.
 */

// Edges are drawn from their own points, so the handles only exist to satisfy React Flow.
function Handles() {
  return (
    <>
      <Handle type="target" position={Position.Top} isConnectable={false} />
      <Handle type="source" position={Position.Bottom} isConnectable={false} />
    </>
  )
}

const clamp = (low: number, value: number, high: number) => Math.min(high, Math.max(low, value))

// The largest font size, between `min` and `max`, at which a text fits in a box of the given width and height.
function fitFont(text: string, width: number, height: number, min: number, max: number): number {
  const words = text.split(/\s+/).filter(Boolean)
  for (let size = Math.round(max); size > min; size--) {
    const perLine = Math.max(1, Math.floor(width / (size * 0.56)))
    let lines = 1, used = 0
    for (const word of words) {
      if (used > 0 && used + 1 + word.length > perLine) {
        lines++
        used = word.length
      } else used += (used > 0 ? 1 : 0) + word.length
    }
    if (lines * size * 1.18 <= height) return size
  }
  return min
}

/**
 * The look of a step in a to-be drawing, by who does it.
 * A step of the product is dark brown, like the focus system in the C4 diagrams. A decision of a person who uses the output
 * of the product is a light card with a brown border. Manual work outside the product is a quiet beige card.
 */
export const MODE_CLASS = {
  engine: "bg-foreground text-background border-foreground",
  assisted: "bg-card border-foreground",
  manual: "bg-secondary border-border",
} as const

/** The colours of a step with a pain point. A quiet red-brown, so orange stays the accent of a lit step. */
export const PAIN_BG = "color-mix(in oklab, var(--destructive) 10%, var(--card))"
export const PAIN_BORDER = "color-mix(in oklab, var(--destructive) 55%, var(--border))"

export const ProcessNode = memo(({ id, data }: NodeProps<FxNode>) => {
  const n = data.node
  const zoom = useStore((s) => s.transform[2])
  if (n.type !== "process") return null
  const lit = data.state === "active" || data.selected
  const mark = { ...markNode(id, [n.code, n.title, n.role, ...n.detail].filter(Boolean).join(" · ")), ...opensPanel(data, id) }
  const wrap = cn("fx-node relative h-full w-full", data.state === "dim" && "fx-dim", data.clickable && "cursor-pointer")

  // A feature label of a to-be drawing: a small rounded label. A feature that comes later has a dashed border and quiet text.
  if (n.kind === "feature") {
    // A short name stands on one line. A long name takes two lines, so it is not cut and its letters stay large.
    // The drawing leaves a little room above and under a label, so a label with two lines may be a little higher than its box.
    const oneLine = (n.w - 16) / (n.title.length * 0.6)
    const two = oneLine < 12.5
    const size = two ? clamp(10, (n.w - 16) / (Math.ceil(n.title.length / 2 + 3) * 0.58), 13) : Math.min(n.h * 0.6, oneLine)
    return (
      <div {...mark} className={cn("fx-node relative h-full w-full", data.state === "dim" && "fx-dim")}>
        <Handles />
        <div
          className={cn(
            "absolute inset-x-0 flex items-center justify-center overflow-hidden border px-[6px] text-center font-semibold",
            two ? "-inset-y-[3px] rounded-[10px] leading-[1.08] text-balance" : "inset-y-0 rounded-full leading-none whitespace-nowrap",
            n.later ? "border-edge/70 text-muted-foreground bg-background border-dashed" : "bg-accent border-brand-strong/50 text-foreground",
          )}
          style={{ fontSize: size }}
        >
          <span className={two ? "line-clamp-2" : "truncate"}>{n.title}</span>
        </div>
      </div>
    )
  }

  if (n.kind === "step") {
    // The drawing marks a step with a pain point. The list of its pain points may be empty when the drawing names none.
    const pain = n.pains !== undefined
    // From this zoom on, the box has room for the role and the detail at a readable size.
    // Below it, the role would be smaller than 10 px on the screen, so the name takes the whole box.
    const detail = zoom >= 1
    const padX = 12, padY = 7
    const head = n.code ? `${n.code} ${n.title}` : n.title
    // The height that the text may take. The role needs one line. The detail needs a higher box, otherwise it is cut.
    const rows = n.h - 2 * padY
    const showRole = detail && Boolean(n.role) && rows >= 30
    const showDetail = detail && n.detail.length > 0 && rows >= 50
    // Zoomed out, the name takes the whole box. Zoomed in, it leaves room for the lines under it.
    const size = detail ? fitFont(head, n.w - 2 * padX, rows - (showRole ? 14 : 0) - (showDetail ? 13 : 0), 9, 13) : fitFont(head, n.w - 2 * padX, rows, 10, clamp(13, 15.5 / zoom, 22))
    return (
      <div {...mark} className={wrap}>
        <Handles />
        <div
          className={cn(
            "absolute inset-0 flex flex-col justify-center overflow-hidden rounded-xl border-2 transition-shadow duration-300",
            n.mode ? MODE_CLASS[n.mode] : "bg-card",
            n.optional && "border-dashed",
            lit && "fx-active",
          )}
          style={{ padding: `${padY}px ${padX}px`, ...(pain ? { background: PAIN_BG, borderColor: PAIN_BORDER } : {}) }}
        >
          <div className="leading-[1.16] font-bold text-pretty" style={{ fontSize: size }}>
            {n.code && <span className={cn("mr-[0.35em] tabular-nums", n.mode === "engine" ? "text-brand-soft" : "text-brand-strong")}>{n.code}</span>}
            {n.title}
          </div>
          {showRole && <div className={cn("mt-[2px] truncate text-[10.5px] leading-[1.15]", n.mode === "engine" ? "opacity-75" : "text-muted-foreground")}>{n.role}</div>}
          {showDetail && <div className="mt-[1px] truncate text-[10px] leading-[1.2]">{n.detail.join(" · ")}</div>}
        </div>
        {/* A step of a to-be drawing that addresses a pain point of today gets a small mark on its upper right corner. */}
        {n.solves && (
          <span
            aria-hidden
            className="border-background absolute -top-[7px] -right-[7px] flex size-[18px] items-center justify-center rounded-full border-2 text-[10px] leading-none font-bold text-white"
            style={{ background: "var(--status-done)" }}
          >
            ✓
          </span>
        )}
      </div>
    )
  }

  if (n.kind === "terminal" || n.kind === "stop") {
    const small = n.kind === "stop"
    return (
      <div {...mark} className={wrap}>
        <Handles />
        <div
          className={cn("bg-foreground text-background absolute inset-0 flex items-center justify-center rounded-full text-center leading-tight font-bold", !small && "px-4", lit && "fx-active")}
          style={{ fontSize: small ? 0 : fitFont(n.title, n.w - 36, n.h - 14, 10, 17) }}
        >
          {!small && n.title}
        </div>
        {small && <div className="text-muted-foreground absolute top-full left-1/2 mt-0.5 w-max -translate-x-1/2 text-[9px] leading-none">{n.title}</div>}
      </div>
    )
  }

  // A decision is a diamond with its question. A parallel or inclusive split is a small diamond with a sign.
  const sign = n.kind === "parallel" ? "+" : n.kind === "inclusive" ? "○" : ""
  return (
    <div {...mark} className={wrap}>
      <Handles />
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
        <polygon
          points="50,1 99,50 50,99 1,50"
          fill="var(--secondary)"
          stroke={lit ? "var(--status-running)" : "var(--edge)"}
          strokeWidth={lit ? 3 : 1.75}
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {sign ? (
        <div className="text-foreground/80 absolute inset-0 flex items-center justify-center text-[22px] leading-none font-bold">{sign}</div>
      ) : (
        // The question may run a little outside the diamond, so it stays readable when the diagram is zoomed out.
        // A soft edge in the colour of the diamond keeps the letters clear where they cross its border. A filled box behind the text would stick out of the diamond.
        <div className="absolute inset-0 flex items-center justify-center">
          <span
            className="max-w-[92%] px-1 text-center leading-[1.12] font-semibold text-balance"
            style={{
              fontSize: clamp(10, fitFont(n.title, n.w * 0.78, n.h * 0.62, 9, 15), 15),
              textShadow: "0 0 2px var(--secondary), 0 0 2px var(--secondary), 0 0 3px var(--secondary), 0 0 5px var(--secondary)",
            }}
          >
            {n.title}
          </span>
        </div>
      )}
    </div>
  )
})

/**
 * A track: a quiet frame around the steps that belong together.
 * Its name stands inside the frame, in the upper left corner, where the drawing keeps room for it.
 */
export const LaneNode = memo(({ id, data }: NodeProps<FxNode>) => {
  const n = data.node
  const zoom = useStore((s) => s.transform[2])
  // The place of the track in the drawing, for the name that is drawn in the layer above the lines.
  const at = useInternalNode(id)?.internals.positionAbsolute
  if (n.type !== "lane") return null
  // The name grows when the diagram is zoomed out. It never gets wider than the frame.
  const size = clamp(n.main ? 13 : 11, Math.min((n.main ? 12 : 10) / zoom, (n.w - 40) / (n.title.length * 0.56)), n.main ? 26 : 18)
  return (
    <div
      {...markNode(id, [n.title, n.note].filter(Boolean).join(" · "))}
      className={cn(
        "fx-node pointer-events-none relative h-full w-full border-2",
        n.main ? "border-edge/55 bg-secondary/40 rounded-3xl border-dashed" : "border-edge/35 bg-card/60 rounded-2xl",
        data.state === "dim" && "opacity-60",
      )}
    >
      <Handles />
      {/*
        The name of a track, with its note on the same line. The drawing keeps room for one line only.
        The name is drawn in a layer above the lines of the diagram. A line of the drawing often runs along the top of a track,
        and it would strike through the name.
      */}
      <ViewportPortal>
        <div
          className={cn("pointer-events-none absolute top-0 left-0 flex items-baseline gap-2 leading-tight", n.main ? "px-3 pt-2" : "px-1.5 pt-1", data.state === "dim" && "opacity-60")}
          style={{ transform: `translate(${at?.x ?? n.x}px, ${at?.y ?? n.y}px)`, maxWidth: n.w }}
        >
          <div className={cn("shrink-0 rounded px-1 font-bold whitespace-nowrap", n.main ? "bg-secondary/85" : "bg-card/90")} style={{ fontSize: size }}>
            {n.title}
          </div>
          {n.note && zoom >= 0.7 && <div className={cn("text-muted-foreground min-w-0 truncate rounded px-1 text-[11px]", n.main ? "bg-secondary/85" : "bg-card/90")}>{n.note}</div>}
        </div>
      </ViewportPortal>
    </div>
  )
})
