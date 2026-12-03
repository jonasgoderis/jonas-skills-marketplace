import { useEffect, useMemo, useState } from "react"
import { ArrowLeft, Search, X } from "lucide-react"
import { cn } from "cn"
import { Input } from "@/components/ui/input"
import { PageList } from "@/components/content/page-list"
import { sourceLabel } from "@/components/SectionBlock"
import { groups, terms, termsOfGroup, type GlossaryTerm } from "@/content/glossary"
import { IGNORE, markBlock, markFixed, markItem, markPage } from "@/comments/marks"
import { href } from "@/lib/router"
import { useWorkingView } from "@/lib/working-view"

/** The id of the row of a term on this page. A link to a term scrolls to it. */
const rowId = (termId: string) => `term-${termId}`

const matches = (term: GlossaryTerm, query: string) =>
  [term.term, ...(term.also ?? []), term.definition].some((text) => text.toLowerCase().includes(query))

/**
 * The definitions of the words that come back often in the report.
 * It is a reference page for the client. It stands next to the story, not inside it.
 * A term in the text of the report links to its row on this page.
 */
export function DefinitionsPage({ termId }: { termId?: string }) {
  const workingView = useWorkingView()
  const [query, setQuery] = useState("")
  const [marked, setMarked] = useState<string | undefined>(undefined)
  const needle = query.trim().toLowerCase()
  const shown = useMemo(() => (needle ? terms.filter((term) => matches(term, needle)) : terms), [needle])

  // A link to one term scrolls to its row and marks it for a moment. Without a term the page starts at the top.
  useEffect(() => {
    const row = termId ? document.getElementById(rowId(termId)) : null
    if (!row) {
      window.scrollTo({ top: 0 })
      return
    }
    row.scrollIntoView({ block: "center" })
    setMarked(termId)
    const timer = window.setTimeout(() => setMarked(undefined), 2400)
    return () => window.clearTimeout(timer)
  }, [termId])

  return (
    <div className="mx-auto flex max-w-[92rem] justify-center gap-8 px-5 py-10 sm:px-10 lg:py-16 xl:px-16 min-[90rem]:px-8 2xl:gap-16 2xl:px-16">
      <article {...markPage({ page: "definitions" })} className="w-full max-w-5xl min-w-0">
        <header className="mb-10 lg:mb-14">
          <p className="text-brand-strong mb-3 text-sm font-semibold tracking-wide uppercase">Reference</p>
          <h1 {...markFixed("page-title")} className="mb-5 text-4xl leading-tight font-bold sm:text-5xl lg:text-6xl">
            Definitions
          </h1>
          <p {...markFixed("page-question")} className="text-muted-foreground max-w-[46rem] text-xl leading-snug lg:text-2xl">
            The words that come back often in this report, each with a short definition.
          </p>
          <div {...IGNORE} className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
            <div className="relative w-full max-w-sm">
              <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2" aria-hidden />
              {/* The field is a plain text field with its own clear button. The clear button of the browser does not fit the style. */}
              <Input
                type="text"
                inputMode="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => event.key === "Escape" && setQuery("")}
                placeholder="Find a word"
                aria-label="Find a word"
                className="bg-card h-11 rounded-lg px-10 text-base md:text-base"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear the search"
                  className="text-muted-foreground hover:text-foreground hover:bg-secondary focus-visible:outline-ring absolute top-1/2 right-2 flex size-7 -translate-y-1/2 items-center justify-center rounded-md focus-visible:outline-2"
                >
                  <X className="size-4" aria-hidden />
                </button>
              )}
            </div>
            {/* The number of words tells the reader that the list below is filtered. */}
            <p className="text-muted-foreground text-sm" aria-live="polite">
              {needle ? `${shown.length} of ${terms.length} words` : `${terms.length} words`}
            </p>
          </div>
        </header>

        {shown.length === 0 && (
          <p {...IGNORE} className="text-muted-foreground text-[1.0625rem] leading-[1.7]">
            No word matches “{query.trim()}”.
          </p>
        )}

        {/* The groups have the same build as the sections of a chapter: a number, a title, then the content. */}
        <div className="space-y-20 lg:space-y-28">
          {groups.map((group, index) => {
            const rows = termsOfGroup(group.id).filter((term) => shown.includes(term))
            if (rows.length === 0) return null
            return (
              <section key={group.id} id={`group-${group.id}`} aria-labelledby={`group-${group.id}-title`} className="scroll-mt-24">
                <div className="mb-6 lg:mb-8">
                  <p {...IGNORE} className="text-brand-strong mb-2 text-sm font-semibold tracking-wide tabular-nums">
                    {String(index + 1).padStart(2, "0")}
                  </p>
                  <h2 id={`group-${group.id}-title`} className="text-3xl leading-tight font-bold lg:text-4xl">
                    {group.title}
                  </h2>
                </div>
                <p className="mb-8 max-w-[46rem] text-[1.0625rem] leading-[1.7] lg:mb-10">{group.intro}</p>
                {/* The list looks like the tables of the report: the same frame, header row, text size and cell padding. */}
                <div className="overflow-hidden rounded-xl border">
                  <div {...IGNORE} aria-hidden className="bg-secondary hidden grid-cols-[15rem_1fr] gap-x-10 px-6 py-3.5 text-[0.8125rem] font-semibold tracking-wide uppercase xl:grid">
                    <span>Word</span>
                    <span>Definition</span>
                  </div>
                  <dl {...markBlock("definitions")} className="bg-card divide-y text-base leading-normal">
                    {rows.map((term) => (
                      <div
                        key={term.id}
                        id={rowId(term.id)}
                        {...markItem("definition")}
                        className={cn(
                          // On a narrow page the word stands above its definition. On a wide page they stand next to each other.
                          "grid scroll-mt-24 gap-x-10 gap-y-1 px-6 py-4 transition-[background-color,box-shadow] duration-700 xl:grid-cols-[15rem_1fr]",
                          // After a jump the row is marked for a moment: a beige row with a thin orange line at the left.
                          marked === term.id ? "bg-secondary shadow-[inset_3px_0_0_var(--primary)]" : "shadow-[inset_0_0_0_transparent]",
                        )}
                      >
                        <dt className="font-bold xl:font-semibold">{term.term}</dt>
                        <dd>
                          {term.definition}
                          {workingView.on && term.source && (
                            <span {...IGNORE} className="text-muted-foreground mt-1.5 block text-[0.8125rem] leading-relaxed">
                              <span className="text-xs font-semibold tracking-wide uppercase">Source</span>{" "}
                              <span className="ml-2">
                                {sourceLabel[term.source.where]}: <span className="text-foreground">{term.source.name}</span>
                              </span>
                            </span>
                          )}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </section>
            )
          })}
        </div>

        {/* The end of the page. It has the same build as the end of a chapter, with one link back to the start. */}
        <footer {...IGNORE} className="mt-20 border-t pt-10 lg:mt-28 lg:pt-14">
          <div className="grid gap-5 sm:grid-cols-2">
            <a href={href.cover()} className="hover:bg-secondary rounded-xl border px-6 py-5 transition-colors">
              <span className="text-muted-foreground mb-1 flex items-center gap-1.5 text-sm">
                <ArrowLeft className="size-3" aria-hidden /> Back
              </span>
              <span className="text-lg font-semibold">The story at a glance</span>
            </a>
          </div>
        </footer>
      </article>

      {/* The same list as on a chapter page. It also keeps the page at the same place as a chapter on a very wide screen. */}
      <PageList
        entries={groups.map((group, index) => ({
          key: group.id,
          title: group.title,
          // The same number as above the group title.
          number: String(index + 1).padStart(2, "0"),
          onSelect: () => document.getElementById(`group-${group.id}`)?.scrollIntoView({ block: "start" }),
          element: () => document.getElementById(`group-${group.id}`),
        }))}
      />
    </div>
  )
}
