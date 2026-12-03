import { useEffect, useRef } from "react"
import { ArrowLeft, Package, Quote } from "lucide-react"
import { ChapterFooter, SubPageFooter } from "@/components/ChapterFooter"
import { PageList, type PageListEntry } from "@/components/content/page-list"
import { TermScope, withTerms } from "@/components/content/terms"
import { SectionBlock } from "@/components/SectionBlock"
import { report } from "@/content/report"
import { partOfChapter } from "@/content/story"
import { keyMessageOf } from "@/content/chapters"
import type { Chapter, SubPage } from "@/content/types"
import { href } from "@/lib/router"
import { IGNORE, markFixed, markPage } from "@/comments/marks"
import { findSubpart, PAGE_LIST_QUERY, useMediaQuery, useSubparts } from "@/lib/subparts"
import { useWorkingView } from "@/lib/working-view"

/**
 * A chapter, or a page below a chapter (for example one flow).
 *
 * Every chapter has the same build-up:
 * the question, the key message, the thread (when the report has a real case), the sections, and the bridge to the next chapter.
 * A page below a chapter has its own title, question and sections.
 * It shows the key message and the thread box only when it has them.
 */
export function ChapterPage({
  chapter,
  subPage,
  sectionId,
  subpartId,
}: {
  chapter: Chapter
  subPage?: SubPage
  sectionId?: string
  /** A sub-part of the section, for example one part of a sequence. */
  subpartId?: string
}) {
  const workingView = useWorkingView()
  const part = partOfChapter(chapter.id)
  const keyMessage = keyMessageOf(chapter.id, subPage ? "" : chapter.keyMessage, subPage?.id)
  const sections = subPage ? subPage.sections : chapter.sections
  // The thread box shows only when the report has a real case and this page says something about it.
  const thread = report.thread ? (subPage ? subPage.thread : chapter.thread) : undefined
  // A chapter always shows the key message box. A page below it shows the box only when a key message is written.
  const showKeyMessage = !subPage || Boolean(keyMessage)
  const sectionHref = (id: string, part?: string) => (subPage ? href.subPage(chapter.id, subPage.id, id, part) : href.chapter(chapter.id, id, part))
  const article = useRef<HTMLElement>(null)

  // A new page starts at the top. A link to a section, or to a sub-part of it, scrolls there.
  useEffect(() => {
    const section = sectionId ? document.getElementById(sectionId) : null
    if (!section) {
      // The page scrolls as a whole, so the window goes back to the top.
      window.scrollTo({ top: 0 })
      return
    }
    // Without a sub-part, or when the sub-part is not on the page, the link goes to the section.
    const target = () => (subpartId ? (findSubpart(section, subpartId) ?? section) : section)
    target().scrollIntoView({ block: "start" })
    // A diagram above the target can be drawn a moment later, and then the target moves down.
    // Until the reader scrolls, clicks or types, the target is placed again whenever the page changes its height.
    const page = article.current
    if (!page || typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(() => target().scrollIntoView({ block: "start" }))
    observer.observe(page)
    const stop = () => {
      observer.disconnect()
      window.clearTimeout(timer)
      for (const type of STOP_EVENTS) window.removeEventListener(type, stop)
    }
    const timer = window.setTimeout(stop, 8000)
    for (const type of STOP_EVENTS) window.addEventListener(type, stop, { passive: true })
    return stop
  }, [chapter.id, subPage?.id, sectionId, subpartId])

  // The list "On this page": every section with its sub-parts. The sub-parts are read from the page, only while the list shows.
  const listShown = useMediaQuery(PAGE_LIST_QUERY)
  const subparts = useSubparts(
    article,
    sections.map((section) => section.id),
    listShown,
  )
  const entries: PageListEntry[] = sections.map((section, index) => ({
    key: section.id,
    title: section.title,
    // The same number as above the section title (see SectionBlock).
    number: String(index + 1).padStart(2, "0"),
    href: sectionHref(section.id),
    element: () => document.getElementById(section.id),
    children: (subparts[section.id] ?? []).map((part) => ({
      key: `${section.id}/${part.id}`,
      title: part.title,
      full: part.full,
      href: sectionHref(section.id, part.id),
      element: () => part.element,
    })),
  }))

  return (
    <div className="mx-auto flex max-w-[92rem] justify-center gap-8 px-5 py-10 sm:px-10 lg:py-16 xl:px-16 min-[90rem]:px-8 2xl:gap-16 2xl:px-16">
      {/* The article has a fixed largest width, so tables and cards get room and the page keeps white space around them. */}
      <article ref={article} {...markPage({ chapterId: chapter.id, pageId: subPage?.id })} className="w-full max-w-5xl min-w-0">
        <header className="mb-10 lg:mb-14">
          {subPage && (
            <a href={href.chapter(chapter.id)} className="text-muted-foreground hover:text-foreground mb-6 inline-flex items-center gap-2 text-sm">
              <ArrowLeft className="size-4" aria-hidden /> {chapter.number}. {chapter.navTitle}
            </a>
          )}
          <p className="text-brand-strong mb-3 text-sm font-semibold tracking-wide uppercase">
            {subPage ? `${chapter.navTitle} · ${chapter.pagesLabel ?? "Page"}` : `${part?.title} · Chapter ${chapter.number}`}
          </p>
          <h1 {...markFixed("page-title")} className="mb-5 text-4xl leading-tight font-bold sm:text-5xl lg:text-6xl">{subPage ? subPage.title : chapter.title}</h1>
          <p {...markFixed("page-question")} className="text-muted-foreground max-w-[46rem] text-xl leading-snug lg:text-2xl">{subPage ? subPage.question : chapter.question}</p>
          {workingView.on && !subPage && (
            <p {...IGNORE} className="text-muted-foreground mt-5 text-sm">Most relevant for: {chapter.audience.join(", ")}</p>
          )}
        </header>

        {(showKeyMessage || thread) && (
          <div className={`mb-16 grid gap-5 lg:mb-24 ${showKeyMessage && thread ? "md:grid-cols-2" : ""}`}>
            {showKeyMessage && (
              <div {...markFixed("key-message")} className="bg-foreground text-background rounded-xl p-6 sm:p-8">
                <p className="mb-4 flex items-center gap-2 text-xs font-semibold tracking-wide uppercase opacity-80">
                  <Quote className="size-4" aria-hidden /> Key message
                </p>
                {keyMessage ? (
                  <p className="font-serif text-xl leading-snug lg:text-2xl">{keyMessage}</p>
                ) : (
                  <p className="leading-relaxed opacity-70">The one sentence the reader must remember from this chapter. We write it when the content is in place.</p>
                )}
              </div>
            )}
            {thread && (
              <div {...markFixed("thread")} className="bg-secondary rounded-xl p-6 sm:p-8">
                <p className="mb-4 flex items-center gap-2 text-xs font-semibold tracking-wide uppercase">
                  <Package className="text-brand-strong size-4" aria-hidden /> {report.thread?.name} {subPage ? "on this page" : "in this chapter"}
                </p>
                {/* Terms with a definition are marked in this box too. A term is marked once per page. */}
                <TermScope>
                  <p className="text-[1.0625rem] leading-[1.7]">{withTerms(thread)}</p>
                </TermScope>
              </div>
            )}
          </div>
        )}

        <div className="space-y-20 lg:space-y-28">
          {sections.map((section, index) => (
            <SectionBlock key={section.id} chapterId={chapter.id} pageId={subPage?.id} section={section} index={index} />
          ))}
        </div>

        {subPage ? <SubPageFooter chapter={chapter} subPage={subPage} /> : <ChapterFooter chapter={chapter} />}
      </article>

      {/* The list of sections shows on a very wide screen only. On a smaller screen the article needs the width. */}
      <PageList entries={entries} />
    </div>
  )
}

/** A scroll, a click or a key of the reader ends the automatic placement after a link. */
const STOP_EVENTS = ["wheel", "touchstart", "keydown", "mousedown"] as const
