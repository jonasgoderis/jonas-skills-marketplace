import type { HTMLAttributes, ReactNode } from "react"
import { Quote } from "lucide-react"
import { cn } from "@/lib/utils"

/*
 * The frame of a page in the house style: the parts around the content blocks.
 * Every deliverable uses them, from a one-page memo to a chapter of a story report, so the pages look alike.
 *
 *   Eyebrow       the small line above the title, in the accent colour, for example "Advice note · Acme"
 *   PageTitle     the h1
 *   PageLead      the question or the lead sentence under the title
 *   KeyMessage    the dark box with the one sentence the reader must remember
 *   SectionHeading  the number and the h2 of a section
 *
 * Every part passes extra attributes to its element. A story report uses that for its comment marks.
 */

type Attrs = HTMLAttributes<HTMLElement> & Record<`data-${string}`, string>

export function Eyebrow({ children, className, ...rest }: { children: ReactNode; className?: string } & Attrs) {
  return (
    <p {...rest} className={cn("text-brand-strong mb-3 text-sm font-semibold tracking-wide uppercase", className)}>
      {children}
    </p>
  )
}

export function PageTitle({ children, className, ...rest }: { children: ReactNode; className?: string } & Attrs) {
  return (
    <h1 {...rest} className={cn("mb-5 text-4xl leading-tight font-bold sm:text-5xl lg:text-6xl", className)}>
      {children}
    </h1>
  )
}

export function PageLead({ children, className, ...rest }: { children: ReactNode; className?: string } & Attrs) {
  return (
    <p {...rest} className={cn("text-muted-foreground max-w-[46rem] text-xl leading-snug lg:text-2xl", className)}>
      {children}
    </p>
  )
}

/**
 * The key message: the one sentence the reader must remember. It stands right under the header, before any detail.
 * Without a message it shows `placeholder`, so an unfinished page shows that the sentence is still missing.
 */
export function KeyMessage({
  children,
  placeholder = "The one sentence the reader must remember. We write it when the content is in place.",
  label = "Key message",
  ...rest
}: { children?: ReactNode; placeholder?: string; label?: string } & Attrs) {
  return (
    <div {...rest} className="bg-foreground text-background rounded-xl p-6 sm:p-8">
      <p className="mb-4 flex items-center gap-2 text-xs font-semibold tracking-wide uppercase opacity-80">
        <Quote className="size-4" aria-hidden /> {label}
      </p>
      {children ? (
        <p className="font-serif text-xl leading-snug lg:text-2xl">{children}</p>
      ) : (
        <p className="leading-relaxed opacity-70">{placeholder}</p>
      )}
    </div>
  )
}

/**
 * The heading of a section: a two-digit number above the h2, so a long title keeps a clean left edge.
 * `extra` stands next to the number, for example a status badge in a working view.
 */
export function SectionHeading({
  index,
  title,
  extra,
  titleProps,
}: {
  /** The position of the section, from 0. */
  index: number
  title: ReactNode
  extra?: ReactNode
  titleProps?: Attrs
}) {
  return (
    <div className="mb-6 lg:mb-8">
      <p className="text-brand-strong mb-2 flex items-center gap-3 text-sm font-semibold tracking-wide tabular-nums">
        {String(index + 1).padStart(2, "0")}
        {extra}
      </p>
      <h2 {...titleProps} className="text-3xl leading-tight font-bold lg:text-4xl">
        {title}
      </h2>
    </div>
  )
}
