import { memo } from "react"
import { Handle, Position, useStore, type NodeProps } from "@xyflow/react"
import { User } from "lucide-react"
import { cn } from "@/lib/utils"
import { iconUrl } from "./icons"
import type { FxNode } from "./nodes"
import type { C4Shape } from "./types"
import { markNode } from "@/comments/marks"
import { opensPanel } from "./openMark"

/*
 * The shapes of a C4 model diagram in the style of the report: a person, a software system, a container and a boundary.
 * draw.io gives the place and the size of a shape. The look is made here.
 *
 * A C4 diagram is wide, so the viewer shows it zoomed out. Then normal text is too small to read.
 * So a shape has two states. Zoomed out, it shows its name and its type in letters that grow with the distance.
 * Zoomed in, it also shows its description. The information panel always shows everything.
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

// The zoom of the diagram, and whether a shape has room for its description at that zoom.
function useZoom() {
  const zoom = useStore((s) => s.transform[2])
  return { zoom, detail: zoom >= 0.8 }
}

// The largest font size, between `min` and `max`, at which a text fits in a box of the given width and height.
// It counts the lines that the words need, in the way a browser breaks them.
function fitFont(text: string, width: number, height: number, min: number, max: number): number {
  const words = text.split(/\s+/).filter(Boolean)
  for (let size = Math.round(max); size > min; size--) {
    const perLine = Math.max(1, Math.floor(width / (size * 0.58)))
    let lines = 1, used = 0
    for (const word of words) {
      if (used > 0 && used + 1 + word.length > perLine) {
        lines++
        used = word.length
      } else used += (used > 0 ? 1 : 0) + word.length
      if (word.length > perLine) lines += Math.ceil(word.length / perLine) - 1
    }
    if (lines * size * 1.15 <= height) return size
  }
  return min
}
const clamp = (low: number, value: number, high: number) => Math.min(high, Math.max(low, value))

// The number of lines that a text needs in a box of the given width, at the given font size. It never returns more than `most`.
function linesOf(text: string, width: number, size: number, most: number): number {
  const perLine = Math.max(1, Math.floor(width / (size * 0.54)))
  let lines = 1, used = 0
  for (const word of text.split(/\s+/).filter(Boolean)) {
    if (used > 0 && used + 1 + word.length > perLine) {
      lines++
      used = word.length
    } else used += (used > 0 ? 1 : 0) + word.length
  }
  return Math.min(most, lines)
}

// The icon that fits the technology line of a container. A technology without a match gets no icon.
// The paths are those of draw.io's azure2 icon library. Change this list when your project uses other icons.
// An icon whose file is not in src/assets/diagram-icons/ is not shown.
const TECH_ICON: [RegExp, string][] = [
  [/static web app/i, "preview/Static_Apps.svg"],
  [/container apps/i, "other/Worker_Container_App.svg"],
  [/functions/i, "compute/Function_Apps.svg"],
  [/sql/i, "databases/SQL_Server.svg"],
  [/blob/i, "general/Blob_Block.svg"],
  [/service bus/i, "integration/Service_Bus.svg"],
  [/ai search/i, "app_services/Search_Services.svg"],
  [/key vault/i, "security/Key_Vaults.svg"],
  [/monitor|application insights/i, "devops/Application_Insights.svg"],
]
export function techIcon(technology: string | undefined): string | undefined {
  const hit = technology ? TECH_ICON.find(([pattern]) => pattern.test(technology)) : undefined
  return hit ? iconUrl({ icon: hit[1] }) : undefined
}

/** The round picture of a person. A person of the organisation is solid, a person outside it is a quiet outline. */
export function Avatar({ external, size }: { external: boolean; size: number }) {
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full",
        external ? "border-edge/70 bg-card text-muted-foreground border-2" : "bg-foreground text-background",
      )}
      style={{ width: size, height: size }}
    >
      <User style={{ width: size * 0.54, height: size * 0.54 }} strokeWidth={1.75} aria-hidden />
    </span>
  )
}

// The colours of the card of a shape, by its kind and its scope.
function surface(n: C4Shape): string {
  if (n.scope === "focus") return "bg-foreground text-background border-foreground"
  if (n.scope === "external") return "bg-background text-foreground border-edge border-dashed"
  if (n.kind === "system") return "bg-secondary text-foreground border-border"
  return "bg-card text-foreground border-[color-mix(in_oklab,var(--foreground)_28%,var(--border))]"
}

export const C4Node = memo(({ id, data }: NodeProps<FxNode>) => {
  const n = data.node
  const { zoom, detail } = useZoom()
  if (n.type !== "c4") return null
  const lit = data.state === "active" || data.selected
  const person = n.kind === "person"
  const focus = n.scope === "focus"
  const icon = n.kind === "container" ? techIcon(n.technology) : undefined
  // The second line: the technology of a container, otherwise the C4 type.
  const second = n.kind === "container" && n.technology ? n.technology : n.role
  // The round picture of a person stands inside the card, above the name. So the card keeps the full size that draw.io gives it,
  // the lines end on its border, and the picture never touches the title of a boundary.
  const avatar = person ? clamp(40, n.h * 0.27, 52) : 0

  // The sizes of the text. Zoomed out, the name aims at about 13.5 pixels on screen and the second line at about 10.
  // The name never grows beyond what fits in the card.
  const base = focus ? 18 : 15
  const tech = n.kind === "container" && Boolean(n.technology)
  // A container has an icon and a technology line next to its name, so its text is a little smaller than that of a person or a system.
  // All containers then get about the same name size, with or without a long technology.
  const small = detail ? 11.5 : tech ? clamp(11, 8.75 / zoom, 20) : clamp(11.5, 10.5 / zoom, 22)
  const iconSize = icon ? clamp(34, 26 / zoom, 52) : 0
  const padX = icon ? 14 : 16
  const padY = person ? 14 : 12
  const textWidth = n.w - 2 * padX - 4 - (icon ? iconSize + 10 : 0)
  // The technology of a container may take two lines, so it is not cut off. Other second lines are short.
  const most = tech ? clamp(base, 12 / zoom, 26) : clamp(base, 13.5 / zoom, 30)
  const nameFor = (lines: number) => {
    const others = (second ? lines * small * 1.25 + 5 : 0) + (n.note ? small * 1.25 + 2 : 0)
    return fitFont(n.title, textWidth, n.h - 2 * padY - 4 - (person ? avatar + 10 : 0) - others, base, most)
  }
  let secondLines = second ? (tech ? linesOf(second, textWidth, small, 2) : 1) : 0
  let name = detail ? base : nameFor(secondLines)
  // The name is the most important line. If two lines of technology would make it smaller than the technology, the technology gets one line.
  if (!detail && secondLines > 1 && name < small * 1.1) {
    secondLines = 1
    name = nameFor(1)
  }

  const text = (
    <div className={cn("min-w-0", icon ? "text-left" : "text-center")}>
      <div className="leading-[1.15] font-bold" style={{ fontSize: name }}>
        {n.title}
      </div>
      {second && (
        <div
          className={cn("mt-[5px] leading-[1.25]", secondLines > 1 ? "line-clamp-2" : "truncate", focus ? "text-brand-soft" : "text-muted-foreground")}
          style={{ fontSize: small }}
        >
          {second}
        </div>
      )}
      {n.note && (
        <div className="text-brand-strong mt-0.5 truncate leading-[1.25] font-semibold" style={{ fontSize: small }}>
          {n.note}
        </div>
      )}
      {detail && n.description && <div className={cn("mt-1.5 line-clamp-4 text-[11.5px] leading-snug text-pretty", focus && "opacity-90")}>{n.description}</div>}
    </div>
  )
  return (
    <div {...markNode(id, [n.title, n.role, n.technology, n.description].filter(Boolean).join(" · "))} {...opensPanel(data, id)} className={cn("fx-node relative h-full w-full", data.state === "dim" && "fx-dim", data.clickable && "cursor-pointer")}>
      <Handles />
      <div
        className={cn(
          "absolute inset-0 flex items-center justify-center overflow-hidden rounded-2xl border-2 transition-shadow duration-300",
          person ? "flex-col gap-2.5" : "gap-2.5",
          surface(n),
          lit && "fx-active",
        )}
        style={{ padding: `${padY}px ${padX}px` }}
      >
        {/* A thin orange line marks the system that the diagram is about. Orange stays an accent. */}
        {focus && <span className="bg-primary absolute inset-x-0 top-0 h-1.5" aria-hidden />}
        {person && <Avatar external={n.scope === "external"} size={avatar} />}
        {/* A container shows the icon of its technology at the left of its name. */}
        {icon && <img src={icon} alt="" draggable={false} className="shrink-0" style={{ width: iconSize, height: iconSize }} />}
        {text}
      </div>
    </div>
  )
})

/**
 * A boundary: a quiet frame around the shapes that belong together.
 * Its name stands on the top line of the frame, like the title of a form group.
 * So the name needs no room inside the frame, and it never touches the first row of shapes.
 */
export const BoundaryNode = memo(({ id, data }: NodeProps<FxNode>) => {
  const n = data.node
  const { zoom } = useZoom()
  if (n.type !== "boundary") return null
  const label = n.role ? `${n.title} · ${n.role}` : n.title
  return (
    <div
      {...markNode(id, label)}
      className={cn(
        "fx-node border-edge/60 pointer-events-none relative h-full w-full rounded-3xl border-2 border-dashed",
        n.scope === "internal" ? "bg-card/70" : "bg-secondary/45",
        data.state === "dim" && "opacity-60",
      )}
    >
      <Handles />
      <div
        className="bg-card absolute top-0 left-6 -translate-y-1/2 rounded-md px-3 py-0.5 leading-tight whitespace-nowrap"
        // The name grows when the diagram is zoomed out. It never gets wider than the frame.
        style={{ fontSize: clamp(12, Math.min(11 / zoom, (n.w - 72) / (label.length * 0.55)), 24) }}
      >
        <span className="font-bold">{n.title}</span>
        {n.role && <span className="text-muted-foreground"> · {n.role}</span>}
      </div>
    </div>
  )
})
