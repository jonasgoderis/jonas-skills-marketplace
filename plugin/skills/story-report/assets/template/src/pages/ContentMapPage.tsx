import { kindInfo, sourceLabel, StatusBadge } from "@/components/SectionBlock"
import { chapters } from "@/content/story"
import { statusOf } from "@/content/chapters"
import type { Section } from "@/content/types"
import { href } from "@/lib/router"

/** The table of the sections of one chapter, or of one page below a chapter. */
function SectionTable({ chapterId, pageId, sections }: { chapterId: string; pageId?: string; sections: Section[] }) {
  const link = (sectionId: string) => (pageId ? href.subPage(chapterId, pageId, sectionId) : href.chapter(chapterId, sectionId))
  return (
    <div className="overflow-x-auto rounded-xl border">
      <table className="w-full min-w-[44rem] text-left text-[0.9375rem]">
        <thead className="bg-secondary text-xs tracking-wide uppercase">
          <tr>
            <th className="w-[28%] px-5 py-3 font-semibold">Section</th>
            <th className="w-[16%] px-5 py-3 font-semibold">Form</th>
            <th className="w-[10%] px-5 py-3 font-semibold">Status</th>
            <th className="px-5 py-3 font-semibold">Source</th>
          </tr>
        </thead>
        <tbody className="bg-card divide-y">
          {sections.map((section) => (
            <tr key={section.id} className="align-top">
              <td className="px-5 py-3.5">
                <a href={link(section.id)} className="font-semibold hover:underline">
                  {section.title}
                </a>
              </td>
              <td className="px-5 py-3.5">{kindInfo[section.kind].label}</td>
              <td className="px-5 py-3.5">
                <StatusBadge status={statusOf(chapterId, section, pageId)} />
              </td>
              <td className="px-5 py-3.5">
                {section.sources.length === 0 ? (
                  <span className="text-destructive">No source yet</span>
                ) : (
                  section.sources.map((source) => (
                    <div key={source.where + source.name}>
                      <span className="text-muted-foreground">{sourceLabel[source.where]}:</span> {source.name}
                    </div>
                  ))
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/**
 * The content map, for the team only. It lists every section with its form, status and source.
 * We use it to plan the content and to see what is still missing.
 * The pages below a chapter (for example the flows) are listed under their chapter and count in the totals.
 */
export function ContentMapPage() {
  // Every section of the report with its status: the sections of the chapters and of the pages below them.
  const all = chapters.flatMap((c) => [
    ...c.sections.map((s) => ({ section: s, status: statusOf(c.id, s) })),
    ...(c.pages ?? []).flatMap((p) => p.sections.map((s) => ({ section: s, status: statusOf(c.id, s, p.id) }))),
  ])
  const count = (status: string) => all.filter((entry) => entry.status === status).length
  const withoutSource = all.filter((entry) => entry.section.sources.length === 0).length

  return (
    <div className="mx-auto max-w-[92rem] px-5 py-10 sm:px-10 lg:py-16 xl:px-16">
      <p className="text-brand-strong mb-2 text-sm font-semibold tracking-wide uppercase">Working view</p>
      <h1 className="mb-5 text-4xl font-bold sm:text-5xl">Content map</h1>
      <p className="text-muted-foreground mb-12 max-w-[46rem] text-lg leading-relaxed">
        Every section of the report, with its form, its status and the place where the material lives today. The client does not see this page.
      </p>

      <dl className="mb-16 grid grid-cols-2 gap-5 sm:grid-cols-5">
        {[
          ["Sections", all.length],
          ["To do", count("empty")],
          ["Draft", count("draft")],
          ["Ready", count("ready")],
          ["Without a source", withoutSource],
        ].map(([label, value]) => (
          <div key={label} className="bg-card rounded-xl border p-6">
            <dt className="text-muted-foreground mb-1 text-sm">{label}</dt>
            <dd className="font-serif text-3xl font-bold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="space-y-14">
        {chapters.map((chapter) => (
          <section key={chapter.id}>
            <h2 className="mb-5 text-2xl font-bold">
              <a href={href.chapter(chapter.id)} className="hover:underline">
                {chapter.number}. {chapter.title}
              </a>
            </h2>
            <SectionTable chapterId={chapter.id} sections={chapter.sections} />

            {chapter.pages?.map((page) => (
              <div key={page.id} className="mt-8 ml-0 border-l-2 pl-5 sm:ml-4 sm:pl-8">
                <h3 className="mb-4 text-lg font-bold">
                  <span className="text-muted-foreground mr-2 text-xs font-semibold tracking-wide uppercase">{chapter.pagesLabel ?? "Page"}</span>
                  <a href={href.subPage(chapter.id, page.id)} className="hover:underline">
                    {page.title}
                  </a>
                </h3>
                <SectionTable chapterId={chapter.id} pageId={page.id} sections={page.sections} />
              </div>
            ))}
          </section>
        ))}
      </div>
    </div>
  )
}
