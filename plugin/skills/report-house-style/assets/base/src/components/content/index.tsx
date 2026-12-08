import { useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { cn } from "cn"
import { PencilLine, Workflow } from "lucide-react"
import { markBlock, markItem } from "@/comments/marks"
import { PROSE, subpart } from "@/lib/subparts"
import { useWorkingView } from "@/lib/working-view"
import { withTerms } from "./terms"

export { TermScope, withTerms } from "./terms"

/*
 * The building blocks for section content. The renderer in `blocks.tsx` uses them for the block data in `src/content/chapters/`,
 * so every chapter looks the same.
 */

/** The wrapper of a section. It puts the same generous space between the blocks of every section. */
export function Stack({ children }: { children: ReactNode }) {
  return <div className="space-y-8 lg:space-y-10">{children}</div>
}

/**
 * A block that may be wider than the text column, for example a large diagram.
 * It grows to both sides by the same amount, into the free space of the page.
 * It keeps a margin to the edge of the page and to the "On this page" list.
 */
export function Wide({ children, margin = 40, most = 160 }: { children: ReactNode; margin?: number; most?: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const [extra, setExtra] = useState(0)
  useLayoutEffect(() => {
    const el = ref.current
    const column = el?.parentElement
    const page = document.getElementById("main")
    if (!el || !column || !page) return
    const measure = () => {
      const c = column.getBoundingClientRect()
      const p = page.getBoundingClientRect()
      // The list "On this page" stands to the right of the column on a very wide screen.
      const list = document.querySelector<HTMLElement>("[data-page-list]")
      const listLeft = list && list.offsetParent !== null ? list.getBoundingClientRect().left : p.right
      const free = Math.min(c.left - p.left, Math.min(p.right, listLeft) - c.right) - margin
      setExtra(Math.max(0, Math.min(most, Math.floor(free))))
    }
    measure()
    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(measure)
    observer.observe(page)
    observer.observe(column)
    return () => observer.disconnect()
  }, [margin, most])
  return (
    <div ref={ref} style={{ marginLeft: -extra, marginRight: -extra }}>
      {children}
    </div>
  )
}

/** Running text. Use plain <p>, <ul>, <ol>, <h3> and <strong> inside. An <h3> is a sub-heading, so it is listed under its section in "On this page". */
export function Prose({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      {...markBlock("text")}
      {...PROSE}
      className={cn(
        "max-w-[46rem] space-y-5 text-[1.0625rem] leading-[1.7] [&_h3]:mt-8 [&_h3]:text-xl [&_h3]:font-bold [&_li]:pl-1.5 [&_ol]:list-decimal [&_ol]:space-y-2.5 [&_ol]:pl-6 [&_ul]:list-disc [&_ul]:space-y-2.5 [&_ul]:pl-6",
        className,
      )}
    >
      {withTerms(children)}
    </div>
  )
}

export interface KeyFigure {
  /** The number, written as it should be read, for example "5,000" or "2 weeks". */
  value: string
  /** What the number means. */
  label: string
  /** Where the number comes from, for example "Interview, sales manager". */
  source?: string
}

/** A row of a few large numbers. Use at most four. */
export function KeyFigures({ figures }: { figures: KeyFigure[] }) {
  // Four figures stand next to each other only on a wide screen. Otherwise the cards get too narrow for their text.
  // Five or more figures stand in rows of three, so the last row is never one lonely card next to four.
  const columns =
    figures.length >= 5
      ? "sm:grid-cols-2 lg:grid-cols-3"
      : figures.length === 4
        ? "sm:grid-cols-2 min-[1400px]:grid-cols-4"
        : figures.length === 3
          ? "md:grid-cols-3"
          : "sm:grid-cols-2"
  return (
    <dl {...markBlock("figures")} className={cn("grid gap-5", columns)}>
      {figures.map((figure) => (
        <div key={figure.label} {...markItem("figure")} className="bg-card @container flex flex-col rounded-xl border p-6 lg:p-7">
          {/* The number stays on one line. In a narrow card it is a size smaller, so it never runs into the edge of the card. A long value, such as a range, steps down sooner. */}
          <dd
            className={cn(
              "text-brand-strong font-serif font-bold whitespace-nowrap tabular-nums",
              figure.value.length > 9 ? "text-2xl @[12.5rem]:text-3xl @[17rem]:text-4xl" : "text-3xl @[12rem]:text-4xl",
              // After the sizes, because cn drops a line height that stands before a text size.
              "leading-none",
            )}
          >{figure.value}</dd>
          {/* The label takes the free height, so the source lines of all cards start at the same height. */}
          <dt className="mt-4 flex-1 pb-5 text-base leading-snug">{withTerms(figure.label)}</dt>
          {figure.source && <p className="text-muted-foreground border-t pt-3 text-sm">Source: {figure.source}</p>}
        </div>
      ))}
    </dl>
  )
}

/** A quote from an interview or a meeting. Name the role of the speaker, not the person. */
export function QuoteCard({ quote, role }: { quote: string; role: string }) {
  return (
    <figure {...markBlock("quote")} className="border-primary bg-card rounded-r-xl border-l-4 px-7 py-6 lg:px-8 lg:py-7">
      <blockquote className="font-serif text-xl leading-snug">“{quote}”</blockquote>
      <figcaption className="text-muted-foreground mt-3 text-sm">{role}</figcaption>
    </figure>
  )
}

/** Two or three quotes next to each other. On a narrow screen they stand below each other. */
export function QuoteRow({ children }: { children: ReactNode }) {
  return <div className="grid gap-5 lg:grid-cols-3 [&>figure]:h-full">{children}</div>
}

/** A block that stands out from the text. "accent" is for the main point, "neutral" for extra information. */
export function Callout({ title, children, tone = "neutral" }: { title?: string; children: ReactNode; tone?: "neutral" | "accent" }) {
  return (
    <div {...markBlock("callout")} className={cn("rounded-xl p-6 sm:p-8", tone === "accent" ? "bg-accent" : "bg-secondary")}>
      {title && <p className="mb-3 text-lg font-bold">{title}</p>}
      {/* A link in a callout is dark with an orange underline: orange text on the beige or light orange background is below a contrast of 4.5:1. */}
      <div className="[&_a]:text-foreground [&_a]:decoration-brand-strong max-w-[46rem] space-y-3 text-[1.0625rem] leading-[1.7] [&_a]:underline [&_a]:decoration-2 [&_a]:underline-offset-4 [&_li]:pl-1.5 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-6">{withTerms(children)}</div>
    </div>
  )
}

/**
 * A sub-heading with the block that belongs to it, for example one table per topic. It keeps the heading close to its block.
 * A group is a sub-part of its section, so it is listed under the section in "On this page".
 * `listTitle` replaces a long title in that list. `listId` replaces the id in the address, which is made from the title.
 */
export function Group({ title, children, listTitle, listId }: { title: string; children: ReactNode; listTitle?: string; listId?: string }) {
  return (
    <div {...markBlock("group")} {...subpart(title, { short: listTitle, id: listId })}>
      <h3 className="mb-4 text-xl leading-snug font-bold lg:mb-5">{title}</h3>
      {children}
    </div>
  )
}

/**
 * A table. Every row has one cell per column, in the same order as the columns.
 * `widths` gives every column a fixed width, for example ["11rem", "", "32%"]. An empty text lets that column take the rest.
 * Use it when several tables stand below each other, so their columns line up.
 * `mutedColumns` lists the columns that hold side information, for example a source. They get smaller grey text.
 * `minWidth` is the smallest width of the table, for example "58rem". Give it to a table with four or more columns of text,
 * so its columns stay readable on a phone. Below this width the table scrolls sideways.
 */
export function DataTable({
  columns,
  rows,
  caption,
  widths,
  mutedColumns = [],
  minWidth,
}: {
  columns: string[]
  rows: ReactNode[][]
  caption?: string
  widths?: string[]
  mutedColumns?: number[]
  minWidth?: string
}) {
  return (
    <figure {...markBlock("table")}>
      <div className="overflow-x-auto rounded-xl border">
        {/* The minimum width keeps the columns readable on a phone. There the table scrolls sideways. */}
        <table className={cn("w-full text-left text-base leading-normal", widths ? "min-w-[42rem] table-fixed" : "min-w-[40rem]")} style={minWidth ? { minWidth } : undefined}>
          {widths && (
            <colgroup>
              {widths.map((width, index) => (
                <col key={index} style={width ? { width } : undefined} />
              ))}
            </colgroup>
          )}
          <thead className="bg-secondary text-[0.8125rem] tracking-wide uppercase">
            <tr>
              {columns.map((column) => (
                <th key={column} className="px-6 py-3.5 font-semibold">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-card divide-y">
            {rows.map((row, rowIndex) => (
              <tr key={rowIndex} className="align-top">
                {row.map((cell, cellIndex) => (
                  <td
                    key={cellIndex}
                    className={cn(
                      "px-6 py-4",
                      cellIndex === 0 && "font-semibold",
                      cellIndex === 0 && !widths && "min-w-[11rem]",
                      mutedColumns.includes(cellIndex) && "text-muted-foreground text-[0.9375rem]",
                    )}
                  >
                    {/* The first cell is the title of the row. A title gets no marked terms. */}
                    {cellIndex === 0 ? cell : withTerms(cell)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {caption && <figcaption className="text-muted-foreground mt-3 px-1 text-sm">{caption}</figcaption>}
    </figure>
  )
}

/** One group of a grouped table: its name and its rows. Every row has one cell per column. */
export interface TableGroup {
  label: string
  rows: ReactNode[][]
}

/**
 * A table whose rows belong to groups, for example pain points per process step.
 * The name of a group is shown once, next to all its rows. A stronger line separates two groups.
 * `groupColumn` is the heading of the column with the group names. `columns` are the headings of the other columns.
 * The first cell of a row is its title and is shown in bold.
 * On a phone or a small tablet the table becomes a list: the group name, and under it each row as a title with its text.
 */
export function GroupedTable({
  groupColumn,
  columns,
  groups,
  widths,
  caption,
}: {
  groupColumn: string
  columns: string[]
  groups: TableGroup[]
  /** The widths of all columns, the group column first. An empty text lets that column take the rest. */
  widths?: string[]
  caption?: string
}) {
  return (
    <figure {...markBlock("grouped-table")}>
      {/* Wide screens: a real table. Below "lg" the column with the fixed widths leaves no room for the last column. */}
      <div className="hidden overflow-x-auto rounded-xl border lg:block">
        <table className={cn("w-full text-left text-base leading-normal", widths && "table-fixed")}>
          {widths && (
            <colgroup>
              {widths.map((width, index) => (
                <col key={index} style={width ? { width } : undefined} />
              ))}
            </colgroup>
          )}
          <thead className="bg-secondary text-[0.8125rem] tracking-wide uppercase">
            <tr>
              {[groupColumn, ...columns].map((column) => (
                <th key={column} className="px-6 py-3.5 font-semibold">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-card">
            {groups.map((group, groupIndex) =>
              group.rows.map((row, rowIndex) => (
                <tr key={group.label + rowIndex} className="align-top">
                  {rowIndex === 0 && (
                    // The group name is quieter than the row titles, so the eye goes to the rows first.
                    <th
                      scope="rowgroup"
                      rowSpan={group.rows.length}
                      className={cn("text-muted-foreground px-6 py-5 text-left font-semibold", groupIndex > 0 && "border-foreground/25 border-t")}
                    >
                      {group.label}
                    </th>
                  )}
                  {row.map((cell, cellIndex) => (
                    <td
                      key={cellIndex}
                      className={cn(
                        "px-6",
                        // Rows of one group stand closer together and have only a light line between them.
                        rowIndex === 0 ? "pt-5" : "pt-4",
                        rowIndex === group.rows.length - 1 ? "pb-5" : "pb-4",
                        cellIndex === 0 && "font-bold",
                        rowIndex === 0 ? groupIndex > 0 && "border-foreground/25 border-t" : "border-t",
                      )}
                    >
                      {cellIndex === 0 ? cell : withTerms(cell)}
                    </td>
                  ))}
                </tr>
              )),
            )}
          </tbody>
        </table>
      </div>

      {/* Phones and small tablets: a list per group. A table with three columns does not fit there. */}
      <div className="bg-card divide-foreground/25 divide-y rounded-xl border lg:hidden">
        {groups.map((group) => (
          <section key={group.label} className="px-5 py-5">
            <h3 className="text-brand-strong mb-3 text-[0.8125rem] font-semibold tracking-wide uppercase">{group.label}</h3>
            <ul className="divide-y">
              {group.rows.map((row, rowIndex) => (
                <li key={rowIndex} className="space-y-1.5 py-3.5 first:pt-0 last:pb-0">
                  <p className="leading-snug font-bold">{row[0]}</p>
                  {row.slice(1).map((cell, cellIndex) => (
                    <p key={cellIndex} className="leading-relaxed">
                      {withTerms(cell)}
                    </p>
                  ))}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      {caption && <figcaption className="text-muted-foreground mt-3 px-1 text-sm">{caption}</figcaption>}
    </figure>
  )
}

/** An image, for example a diagram. A click opens the image at full size in a new tab. */
export function Figure({ src, alt, caption }: { src: string; alt: string; caption?: string }) {
  return (
    <figure {...markBlock("figure")}>
      <a href={src} target="_blank" rel="noreferrer" className="bg-card block overflow-hidden rounded-xl border" title="Open at full size">
        <img src={src} alt={alt} className="h-auto w-full" loading="lazy" />
      </a>
      {caption && <figcaption className="text-muted-foreground mt-3 px-1 text-sm">{caption}</figcaption>}
    </figure>
  )
}

/**
 * A reserved place for a diagram or image that is not ready yet.
 * `text` is shown to every reader, so keep it neutral and fit for the client.
 * `note` is for the team. Pass it only in the working view, for example with the source of the diagram.
 */
export function FigurePlaceholder({ title, text, note }: { title: string; text: string; note?: string }) {
  return (
    <figure {...markBlock("placeholder")} className="bg-card flex min-h-[18rem] flex-col items-center justify-center rounded-xl border border-dashed px-8 py-12 text-center lg:min-h-[22rem]">
      <Workflow className="text-muted-foreground mb-5 size-10" strokeWidth={1.5} aria-hidden />
      <p className="text-xl font-bold">{title}</p>
      <figcaption className="text-muted-foreground mt-2 max-w-[34rem] text-[1.0625rem] leading-[1.7]">{text}</figcaption>
      {note && <p className="text-muted-foreground mt-6 max-w-[40rem] border-t pt-4 text-sm leading-relaxed">{note}</p>}
    </figure>
  )
}

/**
 * A note for the team about content that is still missing or still open, for example a figure without a source.
 * It shows only in the working view. With the working view off, the client sees nothing of it.
 * `title` says what is missing. The text says why it is missing and where the answer must come from.
 * The reviewer can comment on it, like on any other block. The comment points to the chapter file that holds the note.
 */
export function WorkingNote({ title, children }: { title: string; children: ReactNode }) {
  const workingView = useWorkingView()
  if (!workingView.on) return null
  return (
    <aside {...markBlock("working-note")} className="border-brand-strong/70 bg-card rounded-xl border-2 border-dashed px-6 py-5 sm:px-7 sm:py-6">
      <p className="text-brand-strong mb-2 flex items-center gap-2 text-xs font-semibold tracking-wide uppercase">
        <PencilLine aria-hidden className="size-4" /> To complete · working view only
      </p>
      <p className="mb-2 text-lg leading-snug font-bold">{title}</p>
      <div className="text-muted-foreground max-w-[46rem] space-y-2 text-[0.9375rem] leading-relaxed [&_li]:pl-1 [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5">
        {children}
      </div>
    </aside>
  )
}

/** Cards next to each other, for example one per role or per pain. */
export function CardGrid({ children, columns = 2 }: { children: ReactNode; columns?: 2 | 3 }) {
  return <div className={cn("grid gap-5", columns === 3 ? "md:grid-cols-2 xl:grid-cols-3" : "md:grid-cols-2")}>{children}</div>
}

export function Card({ title, eyebrow, children }: { title: string; eyebrow?: string; children: ReactNode }) {
  return (
    <div {...markBlock("card")} className="bg-card rounded-xl border p-6 lg:p-7">
      {eyebrow && <p className="text-brand-strong mb-2 text-xs font-semibold tracking-wide uppercase">{eyebrow}</p>}
      <h3 className="mb-3 text-xl leading-snug font-bold">{title}</h3>
      <div className="space-y-3 text-base leading-relaxed [&_li]:pl-1 [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5">{withTerms(children)}</div>
    </div>
  )
}

/** A card that is a link to another page of the report. Use it inside CardGrid. */
export function LinkCard({ href, title, eyebrow, children }: { href: string; title: string; eyebrow?: string; children: ReactNode }) {
  return (
    <a href={href} {...markBlock("link-card")} className="bg-card hover:border-primary group flex flex-col rounded-xl border p-6 transition-colors lg:p-7">
      {eyebrow && <p className="text-brand-strong mb-2 text-xs font-semibold tracking-wide uppercase">{eyebrow}</p>}
      <h3 className="mb-3 text-xl leading-snug font-bold">{title}</h3>
      <div className="space-y-3 text-base leading-relaxed">{children}</div>
      <p className="text-brand-strong mt-auto pt-5 text-sm font-semibold group-hover:underline">Open this page →</p>
    </a>
  )
}
