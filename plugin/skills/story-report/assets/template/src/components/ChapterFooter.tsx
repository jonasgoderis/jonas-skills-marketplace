import { ArrowLeft, ArrowRight, CornerLeftUp } from "lucide-react"
import type { Chapter, SubPage } from "@/content/types"
import { href } from "@/lib/router"
import { neighbours, type Step } from "@/lib/story"
import { markFixed } from "@/comments/marks"

/** The two large links at the end of a page: the previous page on the left, the next page on the right. */
function PreviousNext({ previous, next }: { previous?: Step; next?: Step }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      {previous ? (
        <a href={previous.href} className="hover:bg-secondary rounded-xl border px-6 py-5 transition-colors">
          <span className="text-muted-foreground mb-1 flex items-center gap-1.5 text-sm">
            <ArrowLeft className="size-3" aria-hidden /> Previous
          </span>
          <span className="text-lg font-semibold">{previous.label}</span>
        </a>
      ) : (
        <span />
      )}
      {next && (
        <a href={next.href} className="border-primary hover:bg-accent rounded-xl border px-6 py-5 text-right transition-colors">
          <span className="text-muted-foreground mb-1 flex items-center justify-end gap-1.5 text-sm">
            Next <ArrowRight className="size-3" aria-hidden />
          </span>
          <span className="text-lg font-semibold">{next.label}</span>
        </a>
      )}
    </div>
  )
}

/** The end of a chapter: the sentence that leads to the next chapter, and the previous and next links. */
export function ChapterFooter({ chapter }: { chapter: Chapter }) {
  const { previous, next } = neighbours({ page: "chapter", chapterId: chapter.id })

  return (
    <footer className="mt-20 border-t pt-10 lg:mt-28 lg:pt-14">
      {chapter.bridge && next && (
        <p {...markFixed("bridge")} className="mb-10 max-w-[46rem] font-serif text-2xl leading-snug">
          {chapter.bridge}
        </p>
      )}
      <PreviousNext previous={previous} next={next} />
    </footer>
  )
}

/**
 * The end of a page below a chapter, for example one flow.
 * It links back to the chapter, and to the previous and the next page of that chapter.
 */
export function SubPageFooter({ chapter, subPage }: { chapter: Chapter; subPage: SubPage }) {
  const { previous, next } = neighbours({ page: "chapter", chapterId: chapter.id, pageId: subPage.id })

  return (
    <footer className="mt-20 border-t pt-10 lg:mt-28 lg:pt-14">
      <a href={href.chapter(chapter.id)} className="text-brand-strong mb-8 inline-flex items-center gap-2 font-semibold hover:underline">
        <CornerLeftUp className="size-4" aria-hidden /> Back to {chapter.number}. {chapter.navTitle}
      </a>
      <PreviousNext previous={previous} next={next} />
    </footer>
  )
}
