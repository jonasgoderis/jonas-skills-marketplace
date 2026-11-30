import { cn } from "cn"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { chapters } from "@/content/story"
import { report } from "@/content/report"
import { href, type Route } from "@/lib/router"

/** The name that the bar shows on a small screen for a page outside the chapters. */
const pageNames: Partial<Record<Route["page"], string>> = {
  definitions: "Definitions",
  "content-map": "Content map",
}

/**
 * The bar above every page. It shows the chapters as one line,
 * so the reader always sees where the current page sits in the story.
 */
export function TopBar({ route }: { route: Route }) {
  const current = route.page === "chapter" ? (chapters.find((c) => c.id === route.chapterId)?.number ?? 0) : 0

  return (
    <header className="bg-background sticky top-0 z-10 flex h-14 shrink-0 items-center gap-3 border-b px-4">
      <SidebarTrigger />
      <nav aria-label="Chapters" className="flex min-w-0 flex-1 items-center justify-center">
        <ol className="hidden items-center md:flex">
          {chapters.map((chapter, index) => {
            const state = chapter.number === current ? "current" : chapter.number < current ? "done" : "todo"
            return (
              <li key={chapter.id} className="flex items-center">
                {index > 0 && <span aria-hidden className={cn("h-px w-4 sm:w-7", state === "todo" ? "bg-border" : "bg-brand-strong")} />}
                <Tooltip>
                  <TooltipTrigger asChild>
                    <a
                      href={href.chapter(chapter.id)}
                      aria-current={state === "current" ? "step" : undefined}
                      aria-label={`Chapter ${chapter.number}: ${chapter.navTitle}`}
                      className={cn(
                        "flex size-7 items-center justify-center rounded-full border text-xs font-semibold tabular-nums transition-colors",
                        state === "current" && "border-primary bg-primary text-primary-foreground",
                        state === "done" && "border-brand-strong text-brand-strong",
                        state === "todo" && "text-muted-foreground hover:border-foreground hover:text-foreground",
                      )}
                    >
                      {chapter.number}
                    </a>
                  </TooltipTrigger>
                  <TooltipContent>{chapter.navTitle}</TooltipContent>
                </Tooltip>
              </li>
            )
          })}
        </ol>
        {/* On a small screen the circles of all chapters do not fit, so the bar shows the position as text. */}
        <p className="text-muted-foreground truncate text-sm md:hidden">
          {current > 0 ? `Chapter ${current} of ${chapters.length}` : (pageNames[route.page] ?? report.title)}
        </p>
      </nav>
      <span className="text-muted-foreground hidden w-7 text-right text-xs lg:block" aria-hidden>
        {current > 0 ? `${current}/${chapters.length}` : ""}
      </span>
    </header>
  )
}
