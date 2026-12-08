import { useEffect, useMemo, useState } from "react"
import { ChevronDown, Link2, Search } from "lucide-react"
import { Blocks, inline } from "@/components/content/blocks"
import { Eyebrow, KeyMessage, PageLead, PageTitle } from "@/components/frame"
import { Badge } from "@/components/ui/badge"
import { app, type CollectionView, type Item } from "@/content/app"
import { cn } from "@/lib/utils"
import { href } from "@/lib/views"

/*
 * A collection: a list of items with a search box and a filter per facet.
 * An item opens in place, so the reader keeps the list around it. "#/<view>/<item>" opens one item and scrolls to it.
 */

const NOT_SET = "Not set"
const ALL = ""

/** The plain text of an item, for the search: the title, the summary, the facet values and the text of its blocks. */
function searchText(item: Item): string {
  const blocks = JSON.stringify(item.blocks).replace(/"[a-zA-Z]+":/g, " ")
  return [item.title, item.summary ?? "", ...Object.values(item.facets), blocks].join(" ").replace(/\*\*|\{\{\s*missing:/g, "").toLowerCase()
}

export function CollectionPage({ view, itemId }: { view: CollectionView; itemId?: string }) {
  const [query, setQuery] = useState("")
  const [filters, setFilters] = useState<Record<string, string>>({})
  const [open, setOpen] = useState<Set<string>>(() => new Set(itemId ? [itemId] : []))
  const texts = useMemo(() => new Map(view.items.map((item) => [item.id, searchText(item)])), [view.items])

  // A link to one item opens it and scrolls to it, also when the reader follows a second link on the same view.
  useEffect(() => {
    if (!itemId) return
    setOpen((current) => new Set(current).add(itemId))
    requestAnimationFrame(() => document.getElementById(itemId)?.scrollIntoView({ block: "start" }))
  }, [itemId])

  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const shown = view.items.filter(
    (item) =>
      words.every((word) => texts.get(item.id)!.includes(word)) &&
      view.facets.every((facet) => !filters[facet.id] || (item.facets[facet.id] ?? NOT_SET) === filters[facet.id]),
  )
  const filtered = words.length > 0 || Object.values(filters).some(Boolean)
  const [one, many] = view.itemName

  const toggle = (id: string) =>
    setOpen((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  return (
    <div className="mx-auto max-w-[92rem] px-5 py-10 sm:px-10 lg:py-16 xl:px-16">
      <div className="max-w-5xl">
        <header className="mb-10 lg:mb-14">
          <Eyebrow>{[app.kind, app.client].filter(Boolean).join(" · ")}</Eyebrow>
          <PageTitle>{view.title}</PageTitle>
          <PageLead>{inline(view.lead)}</PageLead>
        </header>

        {view.keyMessage !== undefined && (
          <div className="mb-12 lg:mb-16">
            <KeyMessage>{view.keyMessage && inline(view.keyMessage)}</KeyMessage>
          </div>
        )}

        <div className="bg-card mb-4 flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:flex-wrap sm:items-end">
          <label className="flex min-w-0 flex-1 flex-col gap-1.5 sm:min-w-[16rem]">
            <span className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">Search</span>
            <span className="relative">
              <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" aria-hidden />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={`Search the ${many}`}
                className="bg-background focus-visible:ring-ring/50 h-10 w-full rounded-md border pr-3 pl-9 text-base outline-none focus-visible:ring-[3px]"
              />
            </span>
          </label>
          {view.facets.map((facet) => {
            const values = [...facet.values, ...(view.items.some((item) => !item.facets[facet.id]) ? [NOT_SET] : [])]
            return (
              <label key={facet.id} className="flex flex-col gap-1.5 sm:w-48">
                <span className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">{facet.label}</span>
                <select
                  value={filters[facet.id] ?? ALL}
                  onChange={(event) => setFilters((current) => ({ ...current, [facet.id]: event.target.value }))}
                  className="bg-background focus-visible:ring-ring/50 h-10 rounded-md border px-3 text-base outline-none focus-visible:ring-[3px]">
                  <option value={ALL}>All</option>
                  {values.map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </select>
              </label>
            )
          })}
        </div>

        <p className="text-muted-foreground mb-6 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm tabular-nums" aria-live="polite">
          {filtered ? `${shown.length} of ${view.items.length} ${many}` : `${view.items.length} ${view.items.length === 1 ? one : many}`}
          {filtered && (
            <button
              type="button"
              onClick={() => {
                setQuery("")
                setFilters({})
              }}
              className="text-brand-strong font-semibold hover:underline">
              Clear the search and the filters
            </button>
          )}
        </p>

        {shown.length === 0 ? (
          <div className="bg-card text-muted-foreground rounded-xl border border-dashed p-8 text-center">No {many} match the search and the filters.</div>
        ) : (
          <ul className="space-y-4">
            {shown.map((item) => {
              const isOpen = open.has(item.id)
              return (
                <li key={item.id} id={item.id} className={cn("bg-card scroll-mt-32 rounded-xl border transition-colors", isOpen && "border-brand-strong/50")}>
                  <div className="flex items-start gap-2 p-5 sm:p-6">
                    <button type="button" onClick={() => toggle(item.id)} aria-expanded={isOpen} className="group flex min-w-0 flex-1 items-start gap-4 text-left">
                      <ChevronDown className={cn("text-brand-strong mt-1 size-5 shrink-0 transition-transform", isOpen && "rotate-180")} aria-hidden />
                      <span className="min-w-0 flex-1">
                        <span className="mb-2 flex flex-wrap gap-1.5">
                          {view.facets.map((facet) => (
                            <Badge key={facet.id} variant="secondary" className="font-normal">
                              {item.facets[facet.id] ?? NOT_SET}
                            </Badge>
                          ))}
                        </span>
                        <span className="block text-lg leading-snug font-semibold group-hover:underline">{inline(item.title)}</span>
                        {item.summary && <span className="text-muted-foreground mt-1.5 block leading-relaxed">{inline(item.summary)}</span>}
                      </span>
                    </button>
                    <a href={href(view.id, item.id)} className="text-muted-foreground hover:text-foreground shrink-0 rounded-md p-1.5" title={`Link to this ${one}`} aria-label={`Link to this ${one}`}>
                      <Link2 className="size-4" aria-hidden />
                    </a>
                  </div>
                  {isOpen && (
                    <div className="border-t px-5 py-6 sm:px-6 sm:pl-[3.75rem]">
                      <Blocks blocks={item.blocks} />
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
