import { useRef, type ReactNode } from "react"
import { cn } from "cn"
import { useFrame } from "./hooks"

/** The height of the bar at the top of the application. A floating box stays below it. */
const TOP = 68
const EDGE = 16

/**
 * A box that floats next to an element of the page and follows it when the page scrolls.
 * It stands under the element when there is room, otherwise above it, and it always stays inside the window.
 */
export function Floating({
  anchor,
  children,
  className,
  offset,
}: {
  anchor: () => Element | null
  children: ReactNode
  className?: string
  /** A point inside the element, counted from its upper left corner. A very tall element uses it as the place of the box. */
  offset?: { dx: number; dy: number } | null
}) {
  const box = useRef<HTMLDivElement>(null)
  useFrame(() => {
    const card = box.current
    const element = anchor()
    if (!card || !element || !element.isConnected) return
    const rect = element.getBoundingClientRect()
    const width = card.offsetWidth
    // The height that the content asks for. It is larger than the box when the box was made lower in an earlier frame.
    const height = Math.max(card.scrollHeight, card.offsetHeight)
    let left = Math.max(EDGE, Math.min(rect.right - width, window.innerWidth - width - EDGE))
    const below = window.innerHeight - EDGE - (rect.bottom + 10)
    const above = rect.top - 10 - TOP
    let top = rect.bottom + 10
    let limit = 0
    if (height > below) {
      if (height <= above) top = rect.top - height - 10
      else if (Math.max(below, above) >= 240) {
        // The box fits neither under nor above the element. It takes the larger side and scrolls inside, so it does not cover the element.
        limit = Math.max(below, above)
        top = below >= above ? rect.bottom + 10 : rect.top - 10 - limit
      }
    }
    card.style.maxHeight = limit ? `${Math.floor(limit)}px` : ""
    // A very tall element, such as a whole page or a section, leaves no room under or above it.
    // The box then opens next to the place of the click, so it does not jump to a far corner.
    const tall = rect.height > window.innerHeight * 0.6
    if (tall && offset) {
      const x = rect.left + offset.dx
      const y = rect.top + offset.dy
      left = x + 16 + width > window.innerWidth - EDGE ? x - 16 - width : x + 16
      top = y + 16
      left = Math.max(EDGE, Math.min(left, window.innerWidth - width - EDGE))
      limit = 0
      card.style.maxHeight = ""
    }
    top = Math.max(TOP, Math.min(top, window.innerHeight - (limit || height) - EDGE))
    card.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`
    card.style.visibility = "visible"
  })
  return (
    <div
      ref={box}
      data-comment-ui
      data-comment-floating
      className={cn("bg-card text-card-foreground fixed top-0 left-0 z-[60] w-[min(24rem,calc(100vw-2rem))] overflow-y-auto rounded-xl border shadow-xl", className)}
      style={{ visibility: "hidden" }}
    >
      {children}
    </div>
  )
}
