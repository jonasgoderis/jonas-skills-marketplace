import { useRef, type ReactNode } from "react"
import { Blocks, inline } from "@/components/content/blocks"
import { KeyFigures } from "@/components/content"
import { PageList, type PageListEntry } from "@/components/content/page-list"
import { Eyebrow, KeyMessage, PageLead, PageTitle, SectionHeading } from "@/components/frame"
import type { Block, Figure, Text } from "@/content/blocks"
import { PAGE_LIST_QUERY, useMediaQuery, useSubparts } from "@/lib/subparts"

/*
 * A page of numbered sections: the header, the key message, the key figures, the sections, and the list "On this page".
 * A single page is one of these. A "sections" view of a small app is one too.
 * A story report has its own chapter page, built from the same frame parts.
 */

export interface PageSection {
  id: string
  title: string
  blocks: Block[]
}

export function SectionsPage({
  eyebrow,
  title,
  lead,
  keyMessage,
  figures = [],
  sections,
  sectionHref,
  footer,
}: {
  eyebrow: string
  title: string
  lead?: Text
  /** Leave it out to show no key message box at all. An empty text shows the placeholder. */
  keyMessage?: Text
  figures?: Figure[]
  sections: PageSection[]
  /** The address of a section, for the list "On this page". */
  sectionHref: (id: string) => string
  footer?: ReactNode
}) {
  const article = useRef<HTMLElement>(null)
  const listShown = useMediaQuery(PAGE_LIST_QUERY)
  // The list helps from three sections on. With fewer it only repeats what the reader already sees.
  const withList = sections.length >= 3
  const subparts = useSubparts(
    article,
    sections.map((section) => section.id),
    listShown && withList,
  )
  const entries: PageListEntry[] = sections.map((section, index) => ({
    key: section.id,
    title: section.title,
    number: String(index + 1).padStart(2, "0"),
    href: sectionHref(section.id),
    element: () => document.getElementById(section.id),
    children: (subparts[section.id] ?? []).map((part) => ({
      key: `${section.id}/${part.id}`,
      title: part.title,
      full: part.full,
      href: sectionHref(section.id),
      element: () => part.element,
    })),
  }))
  const opening = keyMessage !== undefined || figures.length > 0

  return (
    <div className="mx-auto flex max-w-[92rem] justify-center gap-8 px-5 py-10 sm:px-10 lg:py-16 xl:px-16 min-[90rem]:px-8 2xl:gap-16 2xl:px-16">
      <article ref={article} className="w-full max-w-5xl min-w-0">
        <header className="mb-10 lg:mb-14">
          <Eyebrow>{eyebrow}</Eyebrow>
          <PageTitle>{title}</PageTitle>
          {lead && <PageLead>{inline(lead)}</PageLead>}
        </header>

        {opening && (
          <div data-print="keep" className="mb-16 space-y-8 lg:mb-20">
            {keyMessage !== undefined && <KeyMessage>{keyMessage && inline(keyMessage)}</KeyMessage>}
            {figures.length > 0 && <KeyFigures figures={figures} />}
          </div>
        )}

        <div className="space-y-16 lg:space-y-20">
          {sections.map((section, index) => (
            <section key={section.id} id={section.id} className="scroll-mt-32">
              <SectionHeading index={index} title={section.title} />
              <Blocks blocks={section.blocks} />
            </section>
          ))}
        </div>

        {footer && <footer className="text-muted-foreground mt-16 border-t pt-6 text-sm lg:mt-20">{footer}</footer>}
      </article>

      {withList && (
        <div data-print="hide" className="contents">
          <PageList entries={entries} />
        </div>
      )}
    </div>
  )
}
