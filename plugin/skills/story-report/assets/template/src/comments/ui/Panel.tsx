import { useEffect, useMemo, useState } from "react"
import { Check, LocateFixed, X } from "lucide-react"
import { cn } from "cn"
import { Button } from "@/components/ui/button"
import type { VisibleCommentStatus } from ".."
import { useCommentUi, type Placed } from "./context"
import { placeOf, shortId, STATUS_COLOR, targetLabel } from "./names"
import { findNote, StatusPill, ThreadBody } from "./Thread"

type Filter = "all" | VisibleCommentStatus

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "open", label: "Open" },
  { id: "needs-input", label: "Needs your answer" },
  { id: "resolved", label: "To check" },
]

/** From this window width on, the report makes room for the list. Below it, the list lies over the right side of the page. */
const ROOM_FROM = 1700

/**
 * The list of all comments of the report, at the right side of the window.
 * It does not cover the page with a dark layer, so the reader can look at an element and at its comment together.
 */
export function Panel() {
  const { placed, setPanel, jumpTo, run, mode } = useCommentUi()
  const [filter, setFilter] = useState<Filter>("all")
  const [thisPage, setThisPage] = useState(false)
  const [openId, setOpenId] = useState<string | null>(null)

  // An information box also opens at the right side. While the list is open, the box moves to the left of the list (see ui.css).
  useEffect(() => {
    document.documentElement.classList.add("cm-panel")
    return () => document.documentElement.classList.remove("cm-panel")
  }, [])

  // On a very wide screen the report makes room for the list, so the list covers no content.
  // On a smaller screen the list lies over the right side of the page. Less room would make the tables too narrow.
  useEffect(() => {
    const inset = document.querySelector<HTMLElement>('[data-slot="sidebar-inset"]')
    if (!inset) return
    const fit = () => {
      inset.style.paddingRight = window.innerWidth >= ROOM_FROM ? "27rem" : ""
    }
    fit()
    window.addEventListener("resize", fit)
    return () => {
      window.removeEventListener("resize", fit)
      inset.style.paddingRight = ""
    }
  }, [])

  const inScope = useMemo(() => placed.filter((p) => !thisPage || p.found.status !== "other-page"), [placed, thisPage])
  const count = (id: Filter) => inScope.filter((p) => id === "all" || p.record.status === id).length
  const list = inScope.filter((p) => filter === "all" || p.record.status === filter)
  const toConfirm = placed.filter((p) => p.record.status === "resolved" && p.found.status !== "other-page" && !p.record.claimedBy)

  const confirmAll = () => void run(async (store) => { for (const p of toConfirm) await store.archive(p.record.id) })

  return (
    <aside data-comment-ui aria-label="Comments" className="bg-card fixed top-14 right-0 bottom-0 z-[58] flex w-full flex-col border-l shadow-xl sm:w-[27rem]">
      <header className="flex items-center justify-between gap-3 border-b px-6 py-4">
        <div>
          <h2 className="text-xl font-bold">Comments</h2>
          <p className="text-muted-foreground text-sm">{placed.length === 0 ? "No comments yet" : `${placed.length} in the report`}</p>
        </div>
        <Button variant="ghost" size="icon-sm" onClick={() => setPanel(false)} aria-label="Close the list">
          <X />
        </Button>
      </header>

      <div className="space-y-3 border-b px-6 py-4">
        <div className="bg-secondary inline-flex rounded-lg p-1 text-sm">
          {[false, true].map((value) => (
            <button
              key={String(value)}
              type="button"
              onClick={() => setThisPage(value)}
              aria-pressed={thisPage === value}
              className={cn("rounded-md px-3 py-1.5", thisPage === value ? "bg-card font-semibold shadow-sm" : "text-muted-foreground")}
            >
              {value ? "This page" : "All pages"}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              aria-pressed={filter === item.id}
              className={cn(
                "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm",
                filter === item.id ? "bg-foreground text-background border-foreground font-semibold" : "hover:bg-secondary",
              )}
            >
              {item.id !== "all" && <span className="size-2 rounded-full" style={{ background: STATUS_COLOR[item.id] }} aria-hidden />}
              {item.label}
              <span className="tabular-nums opacity-70">{count(item.id)}</span>
            </button>
          ))}
        </div>
        {toConfirm.length > 1 && (
          <Button variant="outline" size="sm" onClick={confirmAll}>
            <Check /> Confirm all {toConfirm.length} on this page
          </Button>
        )}
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto px-6 py-5">
        {list.length === 0 && (
          <p className="text-muted-foreground text-[15px] leading-relaxed">
            {placed.length === 0
              ? mode
                ? "Click an element of the report to write the first comment."
                : "Turn on the comment mode in the side panel, or press C. Then click an element of the report."
              : "No comments with this filter."}
          </p>
        )}
        {list.map((item) =>
          openId === item.record.id ? (
            <div key={item.record.id} className="bg-background rounded-xl border p-5">
              <ThreadBody record={item.record} found={item.found} onClose={() => setOpenId(null)} />
              <Button variant="ghost" size="sm" className="mt-3 -ml-2" onClick={() => jumpTo(item.record)}>
                <LocateFixed /> Show in the report
              </Button>
            </div>
          ) : (
            <Row
              key={item.record.id}
              item={item}
              onOpen={() => {
                // On a smaller screen the list would cover the element. The list then closes, and the comment opens next to its element.
                if (window.innerWidth < ROOM_FROM && item.found.status !== "not-found") {
                  setPanel(false)
                  jumpTo(item.record, true)
                  return
                }
                setOpenId(item.record.id)
                jumpTo(item.record)
              }}
            />
          ),
        )}
      </div>
    </aside>
  )
}

/** One comment in the list, closed. A click opens it and shows its element in the report. */
function Row({ item, onOpen }: { item: Placed; onOpen: () => void }) {
  const { record, found } = item
  const place = placeOf(record)
  const note = findNote(found)
  return (
    <button type="button" onClick={onOpen} className="hover:border-foreground/40 bg-background block w-full rounded-xl border p-4 text-left transition-colors">
      <span className="mb-2 flex flex-wrap items-center gap-2">
        <span className="text-muted-foreground text-xs font-semibold tabular-nums">#{shortId(record.id)}</span>
        <StatusPill record={record} />
      </span>
      <span className="line-clamp-3 block text-[15px] leading-relaxed">{record.text}</span>
      <span className="text-muted-foreground mt-2 block text-xs leading-relaxed">
        {targetLabel(record.anchor)} · {place.page}
        {place.section ? ` · ${place.section}` : ""}
      </span>
      {note && <span className="mt-2 block text-xs font-semibold">{found.status === "not-found"
            ? "Element not found"
            : found.status === "closed"
              ? "In a closed information box"
              : found.status === "moved"
                ? "Element moved"
                : "Text changed"}</span>}
    </button>
  )
}
