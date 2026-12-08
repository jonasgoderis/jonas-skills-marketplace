import { ArrowRight } from "lucide-react"
import { inline } from "@/components/content/blocks"
import { KeyFigures } from "@/components/content"
import { Eyebrow, KeyMessage, PageLead, PageTitle } from "@/components/frame"
import { app } from "@/content/app"
import { href } from "@/lib/views"

/*
 * The overview: what the reader must know without opening any view.
 * The key message first, then the key figures and the key messages, then a card per view.
 */
export function OverviewPage() {
  return (
    <div className="mx-auto max-w-[92rem] px-5 py-10 sm:px-10 lg:py-16 xl:px-16">
      <div className="max-w-5xl">
        <header className="mb-10 lg:mb-14">
          <Eyebrow>{[app.kind, app.client].filter(Boolean).join(" · ")}</Eyebrow>
          <PageTitle>{app.title}</PageTitle>
          <PageLead>{inline(app.lead)}</PageLead>
        </header>

        <div className="space-y-8">
          <KeyMessage>{app.keyMessage && inline(app.keyMessage)}</KeyMessage>
          {app.figures.length > 0 && <KeyFigures figures={app.figures} />}
        </div>

        {app.keyPoints.length > 0 && (
          <section className="mt-16 lg:mt-20">
            <h2 className="mb-6 text-3xl leading-tight font-bold lg:text-4xl">Key messages</h2>
            <ol className="space-y-4">
              {app.keyPoints.map((point, index) => (
                <li key={index} className="bg-card flex gap-5 rounded-xl border p-5 sm:p-6">
                  <span className="text-brand-strong pt-0.5 text-sm font-semibold tabular-nums">{String(index + 1).padStart(2, "0")}</span>
                  <p className="[&_a]:decoration-brand-strong text-[1.0625rem] leading-[1.7] [&_a]:underline [&_a]:decoration-2 [&_a]:underline-offset-4">{inline(point)}</p>
                </li>
              ))}
            </ol>
          </section>
        )}

        <section className="mt-16 lg:mt-20">
          <h2 className="mb-6 text-3xl leading-tight font-bold lg:text-4xl">What you find here</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {app.views.map((view) => (
              <a key={view.id} href={href(view.id)} className="bg-card hover:border-brand-strong group flex flex-col rounded-xl border p-6 transition-colors">
                <span className="mb-2 flex items-center justify-between gap-3 text-lg font-semibold">
                  {view.title}
                  <ArrowRight className="text-brand-strong size-5 shrink-0 transition-transform group-hover:translate-x-0.5" aria-hidden />
                </span>
                <span className="text-muted-foreground leading-relaxed">{inline(view.lead)}</span>
                {view.kind === "collection" && (
                  <span className="text-muted-foreground mt-4 text-sm tabular-nums">
                    {view.items.length} {view.items.length === 1 ? view.itemName[0] : view.itemName[1]}
                  </span>
                )}
              </a>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
