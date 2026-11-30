import { useMemo, useRef } from "react"
import { Check, CircleHelp, MessagesSquare } from "lucide-react"
import { cn } from "cn"
import type { VisibleCommentStatus } from ".."
import { keyOf } from "../anchor"
import { useCommentUi, type Placed } from "./context"
import { Floating } from "./Floating"
import { useFrame } from "./hooks"
import { shortId, STATUS_COLOR, STATUS_LABEL } from "./names"
import { ThreadBody } from "./Thread"

const SIZE = 24

/** The part of the window where a marker of an element may show. Outside it the element is under a bar or cut off by a frame. */
function clipOf(element: Element, fullView: Element | null, box: Element | null): { left: number; top: number; right: number; bottom: number } | null {
  // While an information box is open, only the markers inside that box show. The box covers the page behind it.
  if (box) {
    if (!box.contains(element)) return null
    const rect = box.getBoundingClientRect()
    return { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom }
  }
  const canvas = element.closest(".react-flow")
  // While a diagram covers the whole window, only the markers inside that diagram show.
  if (fullView && !fullView.contains(element)) return null
  const clip = { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight }
  if (!fullView) {
    const bar = document.querySelector('[data-slot="sidebar-inset"] > header')?.getBoundingClientRect()
    const main = document.getElementById("main")?.getBoundingClientRect()
    if (bar) clip.top = bar.bottom
    if (main) clip.left = main.left
  }
  if (canvas) {
    const rect = canvas.getBoundingClientRect()
    clip.left = Math.max(clip.left, rect.left)
    clip.top = Math.max(clip.top, rect.top)
    clip.right = Math.min(clip.right, rect.right)
    clip.bottom = Math.min(clip.bottom, rect.bottom)
  }
  return clip
}

/**
 * The markers: one small round button at the upper right corner of every element that has a comment.
 * A marker follows its element on every frame, so it stays attached when the page scrolls or a diagram moves.
 * A click opens the thread of the comment next to the element.
 */
export function Markers() {
  const { placed, threadId, openThread, setPanel } = useCommentUi()
  const buttons = useRef(new Map<string, HTMLButtonElement>())

  // The comments of the open page that have an element. Several comments on one element stand next to each other.
  const shown = useMemo(() => {
    const perElement = new Map<string, number>()
    return placed
      .filter((p): p is Placed & { found: { element: HTMLElement } } => "element" in p.found)
      .map((p) => {
        const key = keyOf(p.record)
        const index = perElement.get(key) ?? 0
        perElement.set(key, index + 1)
        return { ...p, element: p.found.element, index }
      })
  }, [placed])

  useFrame(() => {
    const fullView = document.querySelector("[data-comment-diagram].fixed")
    // The side panel of a phone lies over the page. The markers hide under it.
    const sheet = document.querySelector('[data-sidebar][data-mobile="true"]')
    const box = document.querySelector('[data-comment-overlay]:not([data-state="closed"])')
    for (const item of shown) {
      const button = buttons.current.get(item.record.id)
      if (!button) continue
      const clip = sheet || !item.element.isConnected || item.element.getClientRects().length === 0 ? null : clipOf(item.element, fullView, box)
      if (!clip) {
        button.style.display = "none"
        continue
      }
      const rect = item.element.getBoundingClientRect()
      // The marker sits on the upper right corner. A second comment on the same element stands to its left.
      let x = Math.min(rect.right - SIZE / 2, clip.right - SIZE - 4) - item.index * (SIZE + 4)
      let y = rect.top - SIZE / 2
      const tag = item.element.tagName
      if (tag === "TD" || tag === "TH") {
        // A table cell: the marker stands inside the cell, in its upper right corner. On the corner it would sit on the line between two rows.
        x = rect.right - SIZE - 6 - item.index * (SIZE + 4)
        y = rect.top + 6
      } else if (tag === "TR") {
        // A table row: the marker stands on the right border of the table, at the height of the first line of the row.
        y = rect.top + 14
      }
      const cx = x + SIZE / 2
      const cy = y + SIZE / 2
      // A marker on the upper edge of the window or of a frame is moved inside it, so it stays whole.
      const inside = cx >= clip.left && cx <= clip.right && cy >= clip.top - SIZE / 2 - 1 && cy <= clip.bottom
      button.style.display = inside ? "flex" : "none"
      if (inside) button.style.transform = `translate(${Math.round(x)}px, ${Math.round(Math.max(y, clip.top))}px)`
    }
  }, shown.length > 0)

  const open = shown.find((item) => item.record.id === threadId)

  return (
    <>
      <div data-comment-ui className="pointer-events-none fixed top-0 left-0 z-[55]">
        {shown.map(({ record }) => {
          const status = record.status as VisibleCommentStatus
          const label = record.claimedBy ? `${record.claimedBy} is working on this` : STATUS_LABEL[status]
          return (
            <button
              key={record.id}
              type="button"
              ref={(el) => {
                if (el) buttons.current.set(record.id, el)
                else buttons.current.delete(record.id)
              }}
              onClick={() => openThread(threadId === record.id ? null : record.id)}
              title={`Comment ${shortId(record.id)} · ${label}`}
              aria-label={`Comment ${shortId(record.id)}, ${label}`}
              className={cn(
                "pointer-events-auto absolute top-0 left-0 hidden items-center justify-center rounded-full border-2 border-[var(--background)] text-[11px] leading-none font-bold text-white tabular-nums shadow-md transition-[box-shadow] hover:brightness-110",
                record.claimedBy && "cm-claimed",
                threadId === record.id && "ring-foreground/40 ring-2",
              )}
              style={{ width: SIZE, height: SIZE, background: STATUS_COLOR[status] }}
            >
              {status === "resolved" ? <Check className="size-3.5" aria-hidden /> : status === "needs-input" ? <CircleHelp className="size-3.5" aria-hidden /> : shortId(record.id)}
            </button>
          )
        })}
      </div>

      {open && (
        <Floating anchor={() => open.element}>
          <div className="max-h-[min(34rem,calc(100vh-6rem))] overflow-y-auto p-5">
            <ThreadBody key={open.record.id} record={open.record} found={open.found} onClose={() => openThread(null)} />
            <button
              type="button"
              onClick={() => {
                openThread(null)
                setPanel(true)
              }}
              className="text-muted-foreground hover:text-foreground mt-4 inline-flex items-center gap-1.5 border-t pt-3 text-xs font-semibold w-full"
            >
              <MessagesSquare className="size-3.5" aria-hidden /> All comments
            </button>
          </div>
        </Floating>
      )}
    </>
  )
}
