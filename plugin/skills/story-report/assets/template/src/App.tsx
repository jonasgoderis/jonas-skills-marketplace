import { lazy, Suspense, useEffect } from "react"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { TooltipProvider } from "@/components/ui/tooltip"
import { AppSidebar } from "@/components/AppSidebar"
import { TopBar } from "@/components/TopBar"
import { chapters } from "@/content/story"
import { navigate, useRoute } from "@/lib/router"
import { neighbours } from "@/lib/story"
import { WorkingViewProvider } from "@/lib/working-view"
import { ChapterPage } from "@/pages/ChapterPage"
import { ContentMapPage } from "@/pages/ContentMapPage"
import { CoverPage } from "@/pages/CoverPage"
import { DefinitionsPage } from "@/pages/DefinitionsPage"

// The commenting tools of the team. They are loaded in development only, so the build for the client does not hold them.
const DevTools = import.meta.env.DEV ? lazy(() => import("@/comments/ui/CommentLayer")) : null

export default function App() {
  const route = useRoute()

  // The left and right arrow keys move through the story, for a presenter.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return
      if (event.metaKey || event.ctrlKey || event.altKey) return
      const { previous, next } = neighbours(route)
      if (event.key === "ArrowRight" && next) navigate(next.href)
      if (event.key === "ArrowLeft" && previous) navigate(previous.href)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [route])

  const chapter = route.page === "chapter" ? chapters.find((c) => c.id === route.chapterId) : undefined
  // A page below the chapter, for example one flow. An unknown page id falls back to the chapter itself.
  const subPage = route.page === "chapter" && route.pageId ? chapter?.pages?.find((p) => p.id === route.pageId) : undefined

  return (
    <WorkingViewProvider>
      <TooltipProvider>
        <SidebarProvider>
          <AppSidebar route={route} />
          <SidebarInset className="min-w-0">
            <TopBar route={route} />
            {/* The page scrolls as a whole. A scroll area on <main> would break the sticky list of sections. */}
            <main id="main" className="flex-1">
              {route.page === "content-map" ? (
                <ContentMapPage />
              ) : route.page === "definitions" ? (
                <DefinitionsPage termId={route.termId} />
              ) : chapter ? (
                <ChapterPage
                  key={`${chapter.id}/${subPage?.id ?? ""}`}
                  chapter={chapter}
                  subPage={subPage}
                  sectionId={route.page === "chapter" ? route.sectionId : undefined}
                  subpartId={route.page === "chapter" ? route.subpartId : undefined}
                />
              ) : (
                <CoverPage />
              )}
            </main>
          </SidebarInset>
          {DevTools && (
            <Suspense fallback={null}>
              <DevTools route={route} />
            </Suspense>
          )}
        </SidebarProvider>
      </TooltipProvider>
    </WorkingViewProvider>
  )
}
