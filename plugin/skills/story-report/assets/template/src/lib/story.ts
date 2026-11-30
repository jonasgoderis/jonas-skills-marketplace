import { chapters } from "@/content/story"
import { href, type Route } from "@/lib/router"

/*
 * The order of the story, for the previous and next links and for the arrow keys.
 *
 * The main line is the cover and then the chapters.
 * A page below a chapter (for example one flow) is a deep dive next to the main line.
 * From such a page, "previous" and "next" move between the pages of the same chapter.
 * Before the first page comes the chapter itself. After the last page comes the next chapter.
 */
export interface Step {
  href: string
  /** The text for a link, for example "6. How it works" or "Question flow". */
  label: string
}

const chapterStep = (index: number): Step | undefined => {
  const chapter = chapters[index]
  return chapter && { href: href.chapter(chapter.id), label: `${chapter.number}. ${chapter.navTitle}` }
}

const cover: Step = { href: href.cover(), label: "The story at a glance" }

export function neighbours(route: Route): { previous?: Step; next?: Step } {
  if (route.page === "cover") return { next: chapterStep(0) }
  if (route.page !== "chapter") return {}

  const index = chapters.findIndex((c) => c.id === route.chapterId)
  if (index < 0) return {}
  const chapter = chapters[index]

  if (route.pageId && chapter.pages) {
    const at = chapter.pages.findIndex((p) => p.id === route.pageId)
    if (at >= 0) {
      const step = (i: number): Step | undefined => {
        const page = chapter.pages![i]
        return page && { href: href.subPage(chapter.id, page.id), label: page.navTitle }
      }
      return { previous: step(at - 1) ?? chapterStep(index), next: step(at + 1) ?? chapterStep(index + 1) }
    }
  }

  return { previous: index === 0 ? cover : chapterStep(index - 1), next: chapterStep(index + 1) }
}
