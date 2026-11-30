import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react"
import { cn } from "cn"
import { PAGE_LIST_QUERY, useMediaQuery } from "@/lib/subparts"

/*
 * The list "On this page" at the right of a chapter, a flow page and the definitions.
 * It shows the sections and, under each section, its sub-parts.
 * It shows on a wide screen only (from 1440 pixels). On a smaller screen it is hidden and does no work.
 * While the reader scrolls, the list marks the section and the sub-part that are at the top of the window.
 * The list stands outside the article, so the comment mode never makes it a target.
 */

export interface PageListEntry {
  /** Unique within the page. */
  key: string
  /** The text in the list. */
  title: string
  /** The full title, when the list shows a shorter text or may cut the text. */
  full?: string
  /** The address of the entry. Without it, `onSelect` handles the click. */
  href?: string
  onSelect?: () => void
  /** The element in the page, for the mark while the reader scrolls. */
  element: () => HTMLElement | null
  /** The sub-parts, in page order. */
  children?: PageListEntry[]
}

/** An element whose top is above this line (in pixels from the top of the window) has been reached. It is a little lower than the top bar and the scroll margin of a section. */
const LINE = 120

interface Active {
  /** The section that the reader is in. */
  section?: string
  /** The deepest entry that the reader is in: a sub-part, or the section when no sub-part is reached yet. */
  current?: string
}

/** The last entry whose element has reached the line. Elements that are not on the page count as not reached. */
function reached(entries: PageListEntry[], line: number): PageListEntry | undefined {
  let found: PageListEntry | undefined
  for (const entry of entries) {
    const element = entry.element()
    if (!element) continue
    if (element.getBoundingClientRect().top <= line) found = entry
    else break
  }
  return found
}

export function PageList({ entries }: { entries: PageListEntry[] }) {
  const shown = useMediaQuery(PAGE_LIST_QUERY)
  const [active, setActive] = useState<Active>({})
  const scroller = useRef<HTMLDivElement>(null)
  // The entry that the reader clicked. Near the end of the page its element can never reach the line,
  // so the mark stays on the clicked entry while its element is in the window, until the reader scrolls by hand.
  const picked = useRef<PageListEntry | undefined>(undefined)
  // The handler of the scroll event reads the latest entries without subscribing again on every render.
  const latest = useRef(entries)
  useLayoutEffect(() => {
    latest.current = entries
  })
  // The entries change only when a section or a sub-part changes. Then the mark is measured again.
  const shape = entries.map((entry) => `${entry.key}(${(entry.children ?? []).map((child) => child.key).join(",")})`).join(" ")

  // The mark follows the scroll position. It reads positions once per frame at most, and writes nothing to the page.
  useEffect(() => {
    if (!shown) return
    let frame = 0
    const measure = () => {
      frame = 0
      const root = document.documentElement
      // At the end of the page the last sections can never reach the top. Then the line moves to the middle of the window.
      const atEnd = window.innerHeight + window.scrollY >= root.scrollHeight - 2
      const line = atEnd ? Math.max(LINE, window.innerHeight / 2) : LINE
      let section = reached(latest.current, line)
      let part = section?.children ? reached(section.children, line) : undefined
      const pick = picked.current
      const box = pick?.element()?.getBoundingClientRect()
      if (pick && box && box.top < window.innerHeight && box.bottom > 0) {
        section = latest.current.find((entry) => entry.key === pick.key || entry.children?.some((child) => child.key === pick.key))
        part = section?.key === pick.key ? undefined : pick
      }
      const next = { section: section?.key, current: part?.key ?? section?.key }
      setActive((previous) => (previous.section === next.section && previous.current === next.current ? previous : next))
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure)
    }
    const release = () => {
      if (picked.current) {
        picked.current = undefined
        schedule()
      }
    }
    measure()
    window.addEventListener("scroll", schedule, { passive: true })
    window.addEventListener("resize", schedule)
    for (const type of HAND_EVENTS) window.addEventListener(type, release, { passive: true })
    return () => {
      window.removeEventListener("scroll", schedule)
      window.removeEventListener("resize", schedule)
      for (const type of HAND_EVENTS) window.removeEventListener(type, release)
      cancelAnimationFrame(frame)
    }
  }, [shown, shape])

  // A long list scrolls inside itself. The marked entry stays in view.
  useEffect(() => {
    const box = scroller.current
    if (!shown || !box || !active.current) return
    const item = box.querySelector<HTMLElement>(`[data-entry="${CSS.escape(active.current)}"]`)
    if (!item) return
    const outer = box.getBoundingClientRect()
    const inner = item.getBoundingClientRect()
    if (inner.top < outer.top + 8) box.scrollTop += inner.top - outer.top - 8
    else if (inner.bottom > outer.bottom - 8) box.scrollTop += inner.bottom - outer.bottom + 8
  }, [shown, active.current])

  const pick = (entry: PageListEntry) => {
    picked.current = entry
    window.requestAnimationFrame(() => window.dispatchEvent(new Event("scroll")))
  }

  return (
    <aside data-page-list className="hidden w-48 shrink-0 min-[90rem]:block 2xl:w-56">
      <nav aria-label="On this page" className="sticky top-24 flex max-h-[calc(100dvh-7.5rem)] flex-col">
        <p className="text-muted-foreground mb-4 text-xs font-semibold tracking-wide uppercase">On this page</p>
        {/* The links overlap the line at the left by one pixel. The line belongs to the list, so nothing sticks out of the scroll box. */}
        <div ref={scroller} className="page-list min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <ul className="space-y-3 border-l text-sm leading-snug">
            {entries.map((entry) => (
              <li key={entry.key}>
                <EntryLink entry={entry} level={1} active={active} onPick={pick} />
                {entry.children && entry.children.length > 0 && (
                  <ul className="mt-2 space-y-1.5">
                    {entry.children.map((child) => (
                      <li key={child.key}>
                        <EntryLink entry={child} level={2} active={active} onPick={pick} />
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </div>
      </nav>
    </aside>
  )
}

/** A scroll by hand ends the mark on a clicked entry. */
const HAND_EVENTS = ["wheel", "touchstart", "keydown"] as const

function EntryLink({ entry, level, active, onPick }: { entry: PageListEntry; level: 1 | 2; active: Active; onPick: (entry: PageListEntry) => void }) {
  const current = active.current === entry.key
  // The section of the marked sub-part gets the quiet mark: dark text, no orange line.
  const inPath = !current && level === 1 && active.section === entry.key
  const className = cn(
    "-ml-px block rounded-r-sm border-l text-left transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
    // A sub-part stands deeper and is a little smaller than a section. It keeps the same grey, so its text stays readable (contrast 4.5:1).
    level === 1 ? "pl-4" : "pl-7 text-[0.8125rem] leading-snug",
    current
      ? "border-primary text-foreground"
      : inPath
        ? "text-foreground border-transparent"
        : "text-muted-foreground hover:text-foreground hover:border-primary border-transparent",
  )
  // A long sub-part title takes two lines at most. The full title shows on hover.
  const text = level === 2 ? <span className="line-clamp-2">{entry.title}</span> : entry.title
  const tooltip = entry.full && entry.full !== entry.title ? entry.full : level === 2 ? entry.title : undefined

  if (!entry.href) {
    return (
      <button type="button" data-entry={entry.key} onClick={() => { onPick(entry); entry.onSelect?.() }} title={tooltip} aria-current={current ? "location" : undefined} className={cn(className, "w-full cursor-pointer")}>
        {text}
      </button>
    )
  }

  // A second click on the same link changes no address, so it scrolls by itself.
  const onClick = (event: MouseEvent) => {
    onPick(entry)
    if (window.location.hash !== entry.href) return
    event.preventDefault()
    entry.element()?.scrollIntoView({ block: "start" })
  }
  return (
    <a href={entry.href} data-entry={entry.key} onClick={onClick} title={tooltip} aria-current={current ? "location" : undefined} className={className}>
      {text}
    </a>
  )
}
