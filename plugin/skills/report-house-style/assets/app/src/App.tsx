import { useEffect } from "react"
import { WorkingViewSwitch } from "@/components/working-view-switch"
import { app } from "@/content/app"
import { cn } from "@/lib/utils"
import { href, useRoute } from "@/lib/views"
import { WorkingViewProvider } from "@/lib/working-view"
import { CollectionPage } from "@/views/CollectionPage"
import { OverviewPage } from "@/views/OverviewPage"
import { SectionsViewPage } from "@/views/SectionsViewPage"
import logo from "@/assets/brand/logo.svg"

/*
 * The frame of a small app: a top bar with the navigation, and one view at a time.
 * The content lives in src/content/app.ts. Change the look in the shared components, so every deliverable stays alike.
 */
export default function App() {
  const route = useRoute()
  const view = app.views.find((v) => v.id === route.viewId)

  useEffect(() => {
    document.title = view ? `${view.title} – ${app.title}` : `${app.title} – ${app.kind}`
    // A new view starts at the top. A link to an item or a section scrolls in the view itself.
    if (!route.itemId) window.scrollTo({ top: 0 })
  }, [view, route.itemId])

  return (
    // The working view (team notes) exists while the app is developed only. The build never shows it.
    <WorkingViewProvider enabled={import.meta.env.DEV}>
      <div className="min-h-full">
        <header className="bg-background/90 sticky top-0 z-10 border-b backdrop-blur">
          <div className="mx-auto flex h-14 max-w-[92rem] items-center gap-4 px-5 sm:px-10 xl:px-16">
            <a href={href()} className="flex min-w-0 items-center gap-3">
              <img src={logo} alt="" className="h-6 w-auto" />
              <span className="truncate text-sm font-semibold">{app.title}</span>
            </a>
            <span className="text-muted-foreground ml-auto hidden shrink-0 text-sm tabular-nums sm:inline">{app.date}</span>
            {import.meta.env.DEV && <WorkingViewSwitch />}
          </div>
          {/* The navigation scrolls sideways on a phone, so every view stays one tap away. */}
          <nav className="mx-auto max-w-[92rem] overflow-x-auto px-5 sm:px-10 xl:px-16" aria-label="Views">
            <ul className="flex gap-1">
              {[{ id: undefined, label: "Overview" }, ...app.views.map((v) => ({ id: v.id, label: v.navTitle ?? v.title }))].map((entry) => {
                const current = entry.id === view?.id
                return (
                  <li key={entry.id ?? "overview"}>
                    <a
                      href={href(entry.id)}
                      aria-current={current ? "page" : undefined}
                      className={cn(
                        "block border-b-2 px-3 py-2.5 text-sm whitespace-nowrap",
                        current ? "border-primary text-foreground font-semibold" : "text-muted-foreground hover:text-foreground border-transparent",
                      )}>
                      {entry.label}
                    </a>
                  </li>
                )
              })}
            </ul>
          </nav>
        </header>

        <main>
          {!view && <OverviewPage />}
          {view?.kind === "sections" && <SectionsViewPage key={view.id} view={view} itemId={route.itemId} />}
          {view?.kind === "collection" && <CollectionPage key={view.id} view={view} itemId={route.itemId} />}
        </main>
      </div>
    </WorkingViewProvider>
  )
}
