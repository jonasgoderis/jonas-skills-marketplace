import { BookOpen, ClipboardList, Eye, EyeOff, Home } from "lucide-react"
import { useEffect, useRef } from "react"
import { cn } from "cn"
import logo from "@/assets/brand/logo.svg"
import { report } from "@/content/report"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
} from "@/components/ui/sidebar"
import { parts, chapterById } from "@/content/story"
import { href, type Route } from "@/lib/router"
import { useWorkingView } from "@/lib/working-view"

/** The left navigation: the cover, the four parts with their chapters and the pages below a chapter, and the working tools. */
export function AppSidebar({ route }: { route: Route }) {
  const workingView = useWorkingView()
  const activeChapter = route.page === "chapter" ? route.chapterId : undefined
  const activePage = route.page === "chapter" ? route.pageId : undefined

  // The list of chapters scrolls when the window is low. This part keeps the scroll position sensible.
  const listRef = useRef<HTMLDivElement>(null)
  const pageKey = `${route.page}/${activeChapter ?? ""}/${activePage ?? ""}`
  useEffect(() => {
    const list = listRef.current
    if (!list) return

    // The top and the bottom of the list fade out when more items lie beyond that edge.
    // Without the fade, a scrolled list looks as if its first items are cut off.
    const setFades = () => {
      const rest = list.scrollHeight - list.clientHeight - list.scrollTop
      list.style.setProperty("--fade-top", list.scrollTop > 2 ? "1.75rem" : "0px")
      list.style.setProperty("--fade-bottom", rest > 2 ? "1.75rem" : "0px")
    }

    // The marked item must be in sight, with the least scrolling.
    // The list stays at its start when the marked item is visible from there.
    const place = () => {
      const active = list.querySelector<HTMLElement>('[data-active="true"]')
      const margin = 16
      if (!active) list.scrollTop = 0
      else {
        const top = active.getBoundingClientRect().top - list.getBoundingClientRect().top + list.scrollTop
        const bottom = top + active.offsetHeight
        const last = list.scrollHeight - list.clientHeight
        if (bottom + margin <= list.clientHeight) list.scrollTop = 0
        // The last items stand at the very end of the list, so the list scrolls to its end for them.
        else if (bottom + 3 * margin >= list.scrollHeight) list.scrollTop = last
        else list.scrollTop = Math.min(last, Math.max(0, bottom + margin - list.clientHeight, Math.min(list.scrollTop, top - margin)))
      }
      setFades()
    }

    place()
    list.addEventListener("scroll", setFades, { passive: true })
    // The space for the list changes with the window and with the tools under it. Then the marked item is placed again.
    const observer = new ResizeObserver(place)
    observer.observe(list)
    return () => {
      list.removeEventListener("scroll", setFades)
      observer.disconnect()
    }
  }, [pageKey])

  return (
    <Sidebar collapsible="offcanvas">
      <SidebarHeader className="gap-3 px-4 pt-5 pb-2">
        <a href={href.cover()} className="flex items-center gap-3">
          <img src={logo} alt="" className="h-10 w-auto" />
        </a>
        <div>
          <p className="font-serif text-base leading-tight font-bold">{report.title}</p>
          <p className="text-muted-foreground text-xs">{report.kind} for {report.client}</p>
        </div>
      </SidebarHeader>

      <SidebarContent ref={listRef} className="sidebar-list pb-3">
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={route.page === "cover"}>
                  <a href={href.cover()}>
                    <Home />
                    <span>The story at a glance</span>
                  </a>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {parts.map((part) => (
          <SidebarGroup key={part.id} className="py-0.5">
            <SidebarGroupLabel className="tracking-wide uppercase">{part.title}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {part.chapterIds.map((id) => {
                  const chapter = chapterById(id)!
                  return (
                    <SidebarMenuItem key={id}>
                      {/* The chapter is marked when its own page is open, not when one of the pages below it is open. */}
                      {/* When one of its pages is open, the chapter gets a bold name, so the reader sees where the page belongs. */}
                      <SidebarMenuButton
                        asChild
                        isActive={activeChapter === id && !activePage}
                        className={cn("h-auto py-1.5", activeChapter === id && activePage && "font-semibold")}
                      >
                        <a href={href.chapter(id)}>
                          <span className="text-muted-foreground w-4 shrink-0 text-xs tabular-nums">{chapter.number}</span>
                          <span className="whitespace-normal">{chapter.navTitle}</span>
                          {/* An empty place. The tools of the team may show a count here in development. */}
                          <span data-dev-slot={`chapter:${id}`} className="ml-auto empty:hidden" />
                        </a>
                      </SidebarMenuButton>
                      {/* The pages below a chapter, for example one page per flow. */}
                      {/* They show only when the chapter or one of its pages is open. This keeps the list short on a low window. */}
                      {chapter.pages && activeChapter === id && (
                        <SidebarMenuSub className="mr-0 ml-5 pr-0">
                          {chapter.pages.map((page) => (
                            <SidebarMenuSubItem key={page.id}>
                              <SidebarMenuSubButton asChild isActive={activeChapter === id && activePage === page.id}>
                                <a href={href.subPage(id, page.id)}>
                                  <span>{page.navTitle}</span>
                                </a>
                              </SidebarMenuSubButton>
                            </SidebarMenuSubItem>
                          ))}
                        </SidebarMenuSub>
                      )}
                    </SidebarMenuItem>
                  )
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}

        {/* The reference pages. They stand under the chapters, because they are not part of the story. */}
        <SidebarGroup className="py-0.5">
          <SidebarGroupLabel className="tracking-wide uppercase">Reference</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={route.page === "definitions"}>
                  <a href={href.definitions()}>
                    <BookOpen />
                    <span>Definitions</span>
                  </a>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-sidebar-border border-t">
        <SidebarMenu>
          {workingView.on && (
            <SidebarMenuItem>
              <SidebarMenuButton asChild isActive={route.page === "content-map"}>
                <a href={href.contentMap()}>
                  <ClipboardList />
                  <span>Content map</span>
                </a>
              </SidebarMenuButton>
            </SidebarMenuItem>
          )}
          <SidebarMenuItem>
            <SidebarMenuButton onClick={workingView.toggle} aria-pressed={workingView.on}>
              {workingView.on ? <Eye /> : <EyeOff />}
              <span>Working view: {workingView.on ? "on" : "off"}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        {/* An empty place under the working view switch. The tools of the team fill it in development. */}
        <div data-dev-slot="sidebar-footer" className="empty:hidden" />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
