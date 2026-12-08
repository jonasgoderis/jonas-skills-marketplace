import { SectionsPage } from "@/components/sections-page"
import { WorkingViewSwitch } from "@/components/working-view-switch"
import { page } from "@/content/page"
import { WorkingViewProvider } from "@/lib/working-view"
import logo from "@/assets/brand/logo.svg"

/*
 * The frame of a single page: a slim top bar, then the header, the key message, the key figures and the numbered sections.
 * The content lives in src/content/page.ts. Change the look in the shared components, never here, so every page stays alike.
 */
export default function App() {
  document.title = `${page.title} – ${page.kind}`
  return (
    // The working view (team notes) exists while the page is developed only. The built file never shows it.
    <WorkingViewProvider enabled={import.meta.env.DEV}>
      <div className="min-h-full">
        <div data-print="hide" className="bg-background/90 sticky top-0 z-10 border-b backdrop-blur">
          <div className="mx-auto flex h-14 max-w-[92rem] items-center gap-4 px-5 sm:px-10 xl:px-16">
            <img src={logo} alt="" className="h-6 w-auto" />
            <span className="text-muted-foreground truncate text-sm">{page.kind}</span>
            <span className="text-muted-foreground ml-auto shrink-0 text-sm tabular-nums">{page.date}</span>
            {import.meta.env.DEV && <WorkingViewSwitch />}
          </div>
        </div>
        <SectionsPage
          eyebrow={[page.kind, page.client].filter(Boolean).join(" · ")}
          title={page.title}
          lead={page.lead}
          keyMessage={page.keyMessage}
          figures={page.figures}
          sections={page.sections}
          sectionHref={(id) => `#${id}`}
          footer={[page.client, page.kind, page.date].filter(Boolean).join(" · ")}
        />
      </div>
    </WorkingViewProvider>
  )
}
