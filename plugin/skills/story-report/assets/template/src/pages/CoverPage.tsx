import { ArrowRight, Package } from "lucide-react"
import { Button } from "@/components/ui/button"
import { HeroStory } from "@/components/HeroStory"
import { report } from "@/content/report"
import { parts, chapterById, chapters } from "@/content/story"
import { href } from "@/lib/router"
import { markBlock, markFixed, markPage } from "@/comments/marks"

/** The cover: the title, and the whole story on one page (four parts, nine chapters). */
export function CoverPage() {
  return (
    <div {...markPage({ page: "cover" })}>
      <section className="@container relative overflow-hidden border-b">
        {/* The brand arc: a large circle that runs off the edge of the page. Its fill is `--cover-arc` in the theme. On a wide page, the hero story stands in front of it. */}
        <div
          aria-hidden
          className="absolute -top-40 -right-56 size-[38rem] rounded-full bg-cover bg-center opacity-90 max-md:hidden"
          style={{ backgroundImage: "var(--cover-arc)" }}
        />
        {/* On a wide page, the text and the hero story stand next to each other. Otherwise the story stands under the text. */}
        {/* On a mid-wide page the story card is narrower, so the title keeps one line. */}
        <div className="relative mx-auto grid max-w-[92rem] items-center gap-x-14 gap-y-12 px-5 py-14 sm:px-10 lg:py-20 xl:px-16 @[62rem]:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] @[62rem]:gap-x-12 @[72rem]:gap-x-14 @[84rem]:grid-cols-[minmax(0,1fr)_minmax(0,33rem)] @[84rem]:gap-x-24">
          <div>
            <p className="text-brand-strong mb-5 text-sm font-semibold tracking-wide uppercase">{report.client} · {report.kind}</p>
            <h1 {...markFixed("cover-title")} className="mb-6 max-w-2xl text-5xl leading-tight font-bold sm:text-6xl lg:text-7xl @[62rem]:text-[3.25rem] @[72rem]:text-[4rem] @[84rem]:text-7xl">{report.title}</h1>
            <p {...markFixed("cover-lead")} className="text-muted-foreground mb-10 max-w-xl text-xl leading-relaxed">
              {report.lead}
            </p>
            <Button asChild size="lg">
              <a href={href.chapter(chapters[0].id)}>
                Start the story <ArrowRight aria-hidden />
              </a>
            </Button>
          </div>
          <HeroStory className="w-full max-w-[34rem]" />
        </div>
      </section>

      <section className="mx-auto max-w-[92rem] px-5 py-14 sm:px-10 lg:py-20 xl:px-16">
        <h2 className="mb-4 text-3xl font-bold lg:text-4xl">The story at a glance</h2>
        <p className="text-muted-foreground mb-12 max-w-[46rem] text-lg leading-relaxed">
          {report.storyIntro}
        </p>

        {/* Each part has two rows: its summary and its cards. The rows are shared with the parts next to it, */}
        {/* so the cards of all parts in one row start at the same height, however long a summary is. */}
        <div className="grid gap-x-8 gap-y-12 md:grid-cols-2 2xl:grid-cols-4">
          {parts.map((part) => (
            <div key={part.id} className="row-span-2 grid grid-rows-subgrid gap-y-5">
              <div className="border-primary border-t-2 pt-4">
                <h3 className="text-brand-strong mb-1 text-sm font-bold tracking-wide uppercase">{part.title}</h3>
                <p className="text-muted-foreground leading-snug">{part.summary}</p>
              </div>
              <ul className="flex flex-col gap-4">
                {part.chapterIds.map((id) => {
                  const chapter = chapterById(id)!
                  return (
                    <li key={id}>
                      <a href={href.chapter(id)} {...markBlock("chapter-card")} className="bg-card hover:border-primary block rounded-xl border p-6 transition-colors">
                        <span className="text-muted-foreground mb-1 block text-xs font-semibold tracking-wide uppercase tabular-nums">Chapter {chapter.number}</span>
                        <span className="block font-serif text-xl leading-snug font-bold">{chapter.navTitle}</span>
                        <span className="text-muted-foreground mt-2 block leading-snug">{chapter.question}</span>
                      </a>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </div>

        {/* The real case that runs through the chapters. A report without a real case shows no box here. */}
        {report.thread && (
          <div {...markFixed("cover-thread")} className="bg-secondary mt-16 flex gap-5 rounded-xl p-6 sm:p-8">
            <Package className="text-brand-strong mt-1 size-6 shrink-0" aria-hidden />
            <div>
              <h3 className="mb-2 text-lg font-bold">
                {report.thread.heading}: {report.thread.name}
              </h3>
              <p className="max-w-[46rem] text-[1.0625rem] leading-[1.7]">{report.thread.summary}</p>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
