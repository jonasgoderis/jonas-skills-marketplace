import { useEffect, useRef, useState } from "react"
import { programmaticClick, targetChain, type CommentTarget } from "../anchor"
import { useCommentUi } from "./context"
import { isVisible, useFrame } from "./hooks"

/**
 * The parts of the application that keep working while the reader picks elements:
 * the navigation, the commenting tools themselves, and the buttons of a diagram (Play, Full view, zoom).
 * So the reader can play a diagram to a step and then write about a block of that step.
 * The side panel on a phone is a sheet too.
 * Information boxes, diagram panels and definition boxes are not on this list: their content can get comments.
 * Only their buttons keep working. Do not add a bare element name such as "aside" here:
 * the diagram panels are <aside> elements, and a click in them would then never become a comment.
 */
const PASS =
  '[data-comment-ui], [data-slot="sidebar"], [data-slot="sidebar-container"], [data-slot="sidebar-rail"], [data-slot="sidebar-inset"] > header, ' +
  '[data-slot="sheet-content"][data-sidebar], [data-slot="sheet-overlay"], [data-slot="sheet-close"], [data-page-list], [data-comment-diagram] button'
/** Links that move through the report keep working too: previous, next and "back to the chapter". */
const NAV_LINK = 'footer a[href^="#/"], article > header a[href^="#/"]'

function passes(target: Element): boolean {
  return !!target.closest(PASS) || !!target.closest(NAV_LINK)
}

/** The place of the last click in the window. The box for a new comment opens near it when the element is very tall. */
export const lastClick = { x: 0, y: 0 }

function chainAt(target: EventTarget | null): CommentTarget[] {
  if (!(target instanceof Element) || passes(target)) return []
  return targetChain(target).filter((t) => isVisible(t.element))
}

/**
 * Put an outline box around an element, with 5 pixels of room.
 * The outline never lies over the bar at the top of the application: the part under the bar is cut off.
 */
function place(box: HTMLElement, element: Element) {
  const rect = element.getBoundingClientRect()
  const bar = document.querySelector('[data-slot="sidebar-inset"] > header')?.getBoundingClientRect().bottom ?? 0
  // A diagram in full view and an information box lie over the bar, so their outline is not cut.
  const fullView = !!element.closest("[data-comment-diagram].fixed, [data-comment-overlay]")
  const top = fullView ? rect.top - 5 : Math.max(rect.top - 5, bar)
  const bottom = rect.bottom + 5
  if (bottom <= top) {
    box.style.display = "none"
    return
  }
  box.style.transform = `translate(${rect.left - 5}px, ${top}px)`
  box.style.width = `${rect.width + 10}px`
  box.style.height = `${bottom - top}px`
}

/**
 * The picking of an element while the reader writes comments.
 * The element under the mouse gets a dashed outline with its name. A click opens the box for a new comment.
 * A click does not follow a link or press a button of the report then.
 */
export function Picker() {
  const { setDraft, draft, openThread } = useCommentUi()
  const [hover, setHover] = useState<CommentTarget | null>(null)
  const outline = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onMove = (event: MouseEvent) => {
      const first = chainAt(event.target)[0] ?? null
      setHover((old) => (old?.element === first?.element ? old : first))
    }
    const onClick = (event: MouseEvent) => {
      // "Show in the report" clicks the element that opens an information box. That click must reach the element.
      if (programmaticClick.active) return
      if (!(event.target instanceof Element) || passes(event.target)) return
      // Inside the report a click never reaches the link, the button or the diagram under it.
      event.preventDefault()
      event.stopPropagation()
      const chain = chainAt(event.target)
      if (chain.length === 0) return
      lastClick.x = event.clientX
      lastClick.y = event.clientY
      openThread(null)
      setDraft(chain)
    }
    const onLeave = () => setHover(null)
    document.addEventListener("mousemove", onMove, true)
    document.addEventListener("click", onClick, true)
    document.addEventListener("mouseleave", onLeave)
    document.documentElement.classList.add("cm-on")
    return () => {
      document.removeEventListener("mousemove", onMove, true)
      document.removeEventListener("click", onClick, true)
      document.removeEventListener("mouseleave", onLeave)
      document.documentElement.classList.remove("cm-on")
    }
  }, [setDraft, openThread])

  // While the box for a new comment is open, the outline stays on the element that the comment is about.
  const shown = draft ? null : hover
  useFrame(() => {
    const box = outline.current
    if (!box) return
    if (!shown || !shown.element.isConnected) {
      box.style.display = "none"
      return
    }
    box.style.display = "block"
    place(box, shown.element)
  })

  return (
    <div
      ref={outline}
      data-comment-ui
      className="pointer-events-none fixed top-0 left-0 z-[56] hidden rounded-lg border-2 border-dashed border-[var(--color-brand-strong)]/70 bg-[var(--color-brand-strong)]/[0.04]"
    >
      {shown && (
        <span className="bg-foreground text-background absolute -top-7 left-0 rounded-md px-2 py-0.5 text-xs font-semibold whitespace-nowrap shadow-sm">
          {shown.label} · click to comment
        </span>
      )}
    </div>
  )
}

/** A fixed outline around one element, for the target of an open box and for the highlight after a jump. */
export function Outline({ element, flash = false }: { element: Element | null; flash?: boolean }) {
  const box = useRef<HTMLDivElement>(null)
  useFrame(() => {
    const el = box.current
    if (!el) return
    if (!element || !element.isConnected) {
      el.style.display = "none"
      return
    }
    el.style.display = "block"
    place(el, element)
  })
  return (
    <div
      ref={box}
      data-comment-ui
      className={
        "pointer-events-none fixed top-0 left-0 z-[56] hidden rounded-lg border-2 " +
        (flash ? "cm-flash border-[var(--color-brand-strong)] bg-[var(--color-brand-strong)]/10" : "border-[var(--color-brand-strong)] bg-[var(--color-brand-strong)]/[0.05]")
      }
    />
  )
}
