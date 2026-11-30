import {
  Children,
  cloneElement,
  createContext,
  Fragment,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactElement,
  type ReactNode,
} from "react"
import { createPortal } from "react-dom"
import { findTerms, termById } from "@/content/glossary"
import { markOpens, markOverlay } from "@/comments/marks"
import { href } from "@/lib/router"

/*
 * Terms with a definition, inside the text of the report.
 *
 * The shared text blocks call `withTerms` on their content. It wraps every place where a term stands in a `TermSpan`.
 * A `TermScope` stands around the content of a section. On one page, only the first visible place of each term becomes a real term:
 * it gets a quiet dotted underline, and a hover or a click shows the definition in a small box.
 * All other places stay plain text. The words, the layout and the line breaks do not change.
 */

/* ---------- The scope: one page ---------- */

/*
 * A term is marked once per page, at its first visible place.
 * Some words stand in almost every section, so one mark per section made the page restless.
 * All scopes on the page share one list of places, so the first place is chosen over the whole page.
 */

/** Every place of a term on the page, with its term. */
const places = new Map<HTMLElement, string>()
/** The places that are the first visible one of their term. */
let firstPlaces: ReadonlySet<HTMLElement> = new Set()
const listeners = new Set<() => void>()
let queued = false

const sameSet = (a: ReadonlySet<HTMLElement>, b: ReadonlySet<HTMLElement>) => a.size === b.size && [...a].every((item) => b.has(item))

// The first place of a term is the first one in the order of the page that the reader can see.
// A hidden copy does not count, for example the phone version of a table on a wide screen.
function choose() {
  queued = false
  const chosen = new Map<string, HTMLElement>()
  for (const [element, termId] of places) {
    if (!element.isConnected || element.getClientRects().length === 0) continue
    const current = chosen.get(termId)
    if (!current || current.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_PRECEDING) chosen.set(termId, element)
  }
  const next = new Set(chosen.values())
  if (sameSet(firstPlaces, next)) return
  firstPlaces = next
  listeners.forEach((listener) => listener())
}

function chooseLater() {
  if (queued) return
  queued = true
  queueMicrotask(choose)
}

/** A place where a term stands tells the page that it exists. The result removes it again. */
function register(element: HTMLElement, termId: string) {
  places.set(element, termId)
  chooseLater()
  return () => {
    places.delete(element)
    chooseLater()
  }
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
const firstNow = () => firstPlaces

/** True inside a `TermScope`. Text outside every scope gets no marked terms. */
const ScopeContext = createContext(false)

/**
 * The area in which terms are marked, for example the content of one section.
 * Text outside every scope gets no marked terms.
 */
export function TermScope({ children }: { children: ReactNode }) {
  // The places register first, then this runs. So the choice is made before the browser paints.
  useLayoutEffect(choose)

  // A new window size can hide or show a copy of the text, so the choice is made again.
  useEffect(() => {
    let frame = 0
    const onResize = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(choose)
    }
    window.addEventListener("resize", onResize)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("resize", onResize)
    }
  }, [])

  return <ScopeContext.Provider value={true}>{children}</ScopeContext.Provider>
}

/* ---------- The walker: find the terms in the content of a block ---------- */

/** Text inside these tags is never marked: headings, links, buttons, quoted words and code. */
const SKIP_TAGS = new Set(["h1", "h2", "h3", "h4", "h5", "h6", "a", "button", "blockquote", "q", "cite", "code", "pre", "label"])

function splitText(text: string): ReactNode {
  const matches = findTerms(text)
  if (matches.length === 0) return text
  const parts: ReactNode[] = []
  let at = 0
  matches.forEach((match, index) => {
    if (match.start > at) parts.push(text.slice(at, match.start))
    parts.push(
      <TermSpan key={index} termId={match.termId} explained={match.explained}>
        {text.slice(match.start, match.end)}
      </TermSpan>,
    )
    at = match.end
  })
  if (at < text.length) parts.push(text.slice(at))
  return parts
}

/**
 * It returns the same content, with every place of a term wrapped in a `TermSpan`.
 * It looks inside plain tags such as <p>, <ul>, <li> and <strong>.
 * It does not look inside other components. A shared block marks its own content.
 */
export function withTerms(node: ReactNode): ReactNode {
  return Children.map(node, (child) => {
    if (typeof child === "string") return splitText(child)
    if (!isValidElement(child)) return child
    const element = child as ReactElement<{ children?: ReactNode }>
    const isPlainTag = typeof element.type === "string" && !SKIP_TAGS.has(element.type)
    if ((isPlainTag || element.type === Fragment) && element.props.children !== undefined) {
      return cloneElement(element, undefined, withTerms(element.props.children))
    }
    return child
  })
}

/* ---------- One place of a term ---------- */

/** Only one definition is open at a time. This closes the one that is open. */
let closeOpenBox: (() => void) | null = null

/** The comment key of the definition box of a term. The box is an information box, so the team can comment on its text. */
const boxKey = (termId: string) => `term-${termId}`

type OpenState = false | "hover" | "pinned"

function TermSpan({ termId, explained, children }: { termId: string; explained: boolean; children: string }) {
  const inScope = useContext(ScopeContext)
  const first = useSyncExternalStore(subscribe, firstNow)
  const ref = useRef<HTMLSpanElement>(null)
  const boxRef = useRef<HTMLDivElement>(null)
  const timer = useRef<number | undefined>(undefined)
  const [open, setOpen] = useState<OpenState>(false)
  const [focusBox, setFocusBox] = useState(false)
  const boxId = useId()

  useLayoutEffect(() => {
    if (!inScope || !ref.current) return
    return register(ref.current, termId)
  }, [inScope, termId])

  const term = termById(termId)
  // A place that the text itself explains in brackets still counts as the first place, but it gets no mark.
  // So the term is not marked a second time one sentence later.
  const isFirst = Boolean(inScope && term && !explained && ref.current && first.has(ref.current))

  const close = useCallback(() => {
    window.clearTimeout(timer.current)
    setOpen(false)
    setFocusBox(false)
  }, [])

  const show = useCallback(
    (state: Exclude<OpenState, false>) => {
      window.clearTimeout(timer.current)
      if (closeOpenBox && closeOpenBox !== close) closeOpenBox()
      closeOpenBox = close
      setOpen(state)
    },
    [close],
  )

  // A place that is no longer the first one closes its box.
  useEffect(() => {
    if (!isFirst && open) close()
  }, [isFirst, open, close])

  useEffect(
    () => () => {
      window.clearTimeout(timer.current)
      if (closeOpenBox === close) closeOpenBox = null
    },
    [close],
  )

  // While the box is open: Esc, a click elsewhere and a new page close it.
  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      const hadFocus = boxRef.current?.contains(document.activeElement)
      close()
      if (hadFocus) ref.current?.focus()
    }
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node
      if (ref.current?.contains(target) || boxRef.current?.contains(target)) return
      close()
    }
    document.addEventListener("keydown", onKey)
    document.addEventListener("pointerdown", onPointer, true)
    window.addEventListener("hashchange", close)
    return () => {
      document.removeEventListener("keydown", onKey)
      document.removeEventListener("pointerdown", onPointer, true)
      window.removeEventListener("hashchange", close)
    }
  }, [open, close])

  // Outside a scope, and for an unknown term, the text stays plain text.
  if (!inScope || !term) return <>{children}</>

  // In comment mode a click of the team never reaches the term: the picker takes it.
  // Only "Show in the report" clicks the term then, to open the box of a comment. So the box opens.
  const toggle = (byKeyboard: boolean) => {
    if (open === "pinned") close()
    else {
      show("pinned")
      setFocusBox(byKeyboard)
    }
  }

  const onKeyDown = (event: ReactKeyboardEvent) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault()
      toggle(true)
    }
  }

  // A hover opens the box after a short wait, so a mouse that only passes does not open it.
  // In comment mode a hover opens it too, so the team can move into the box and comment on the definition.
  const onEnter = () => {
    if (open) return
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => show("hover"), 250)
  }
  const onLeave = () => {
    window.clearTimeout(timer.current)
    if (open === "hover") timer.current = window.setTimeout(close, 200)
  }

  // Every place is the same <span>, so the element stays the same when the choice changes.
  // Only the first place of a term on the page gets the underline and reacts.
  const active = isFirst
    ? {
        "data-term": termId,
        ...markOpens(boxKey(termId)),
        role: "button",
        tabIndex: 0,
        "aria-expanded": Boolean(open),
        "aria-describedby": open ? boxId : undefined,
        className:
          "decoration-muted-foreground/70 hover:decoration-brand-strong focus-visible:outline-ring cursor-help rounded-xs underline decoration-dotted decoration-1 underline-offset-[0.22em] focus-visible:outline-2 focus-visible:outline-offset-2",
        onClick: () => toggle(false),
        onKeyDown,
        onMouseEnter: onEnter,
        onMouseLeave: onLeave,
      }
    : {}

  return (
    <>
      <span ref={ref} {...active}>
        {children}
      </span>
      {isFirst && open && (
        <TermBox
          id={boxId}
          boxRef={boxRef}
          anchor={ref}
          termId={termId}
          takeFocus={focusBox}
          onMouseEnter={() => window.clearTimeout(timer.current)}
          onMouseLeave={onLeave}
        />
      )}
    </>
  )
}

/* ---------- The small box with the definition ---------- */

const EDGE = 12
const GAP = 8

function TermBox({
  id,
  boxRef,
  anchor,
  termId,
  takeFocus,
  onMouseEnter,
  onMouseLeave,
}: {
  id: string
  boxRef: React.RefObject<HTMLDivElement | null>
  anchor: React.RefObject<HTMLSpanElement | null>
  termId: string
  takeFocus: boolean
  onMouseEnter: () => void
  onMouseLeave: () => void
}) {
  const term = termById(termId)!
  const linkRef = useRef<HTMLAnchorElement>(null)
  const [position, setPosition] = useState<{ left: number; top: number } | null>(null)

  // The box stands under the term. It moves above the term when there is no room below, and it never leaves the window.
  const place = useCallback(() => {
    const box = boxRef.current
    const span = anchor.current
    if (!box || !span) return
    // A term can break over two lines. The box follows its first part.
    const rect = span.getClientRects()[0] ?? span.getBoundingClientRect()
    const width = box.offsetWidth
    const height = box.offsetHeight
    const left = Math.max(EDGE, Math.min(rect.left + rect.width / 2 - width / 2, window.innerWidth - width - EDGE))
    const below = rect.bottom + GAP
    const above = rect.top - GAP - height
    const top = below + height > window.innerHeight - EDGE && above >= EDGE ? above : below
    setPosition((previous) => (previous && previous.left === left && previous.top === top ? previous : { left, top }))
  }, [anchor, boxRef])

  useLayoutEffect(() => {
    place()
    window.addEventListener("scroll", place, true)
    window.addEventListener("resize", place)
    return () => {
      window.removeEventListener("scroll", place, true)
      window.removeEventListener("resize", place)
    }
  }, [place])

  // A reader who opened the box with the keyboard gets the focus on its link.
  useEffect(() => {
    if (takeFocus && position) linkRef.current?.focus()
  }, [takeFocus, position])

  return createPortal(
    <div
      ref={boxRef}
      id={id}
      role="note"
      data-term-box=""
      {...markOverlay(boxKey(termId))}
      style={{ left: position?.left ?? 0, top: position?.top ?? 0, visibility: position ? "visible" : "hidden" }}
      className="bg-popover text-popover-foreground fixed z-50 w-[22rem] max-w-[calc(100vw-1.5rem)] rounded-xl border p-5 text-left shadow-lg"
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      <p className="text-muted-foreground mb-1.5 text-xs font-semibold tracking-wide uppercase">Definition</p>
      <p className="mb-2 font-sans text-base leading-snug font-bold">{term.term}</p>
      <p className="font-sans text-[0.9375rem] leading-relaxed font-normal">{term.definition}</p>
      <a ref={linkRef} href={href.definitions(term.id)} className="text-brand-strong mt-4 inline-block text-sm font-semibold hover:underline">
        All definitions →
      </a>
    </div>,
    document.body,
  )
}
