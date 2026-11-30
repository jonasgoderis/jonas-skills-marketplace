import { useEffect, useState } from "react"
import { openCommentStore, type CommentStore } from ".."
import type { Route } from "@/lib/router"
import { useWorkingView } from "@/lib/working-view"
import { Composer } from "./Composer"
import { CommentUiProvider, useCommentUi } from "./context"
import { isTyping } from "./hooks"
import { Markers } from "./Markers"
import { Panel } from "./Panel"
import { Outline, Picker } from "./Picker"
import { SidebarTools } from "./SidebarTools"
import "./ui.css"

/*
 * The commenting tools of the report, for the team only.
 *
 * The application loads this file in development only, and only then.
 * The tools show nothing when the comment store has no back end, or when the working view is off.
 * With the working view off, the page looks as the client sees it.
 */
export default function CommentLayer({ route }: { route: Route }) {
  const [store, setStore] = useState<CommentStore | null>(null)
  const workingView = useWorkingView()

  useEffect(() => {
    let alive = true
    void openCommentStore().then((found) => {
      if (alive) setStore(found)
    })
    return () => {
      alive = false
    }
  }, [])

  if (!store || !workingView.on) return null
  const routeKey = route.page === "chapter" ? `chapter/${route.chapterId}/${route.pageId ?? ""}` : route.page
  return (
    <CommentUiProvider store={store} routeKey={routeKey}>
      <Tools />
    </CommentUiProvider>
  )
}

function Tools() {
  const { mode, setMode, panel, draft, setDraft, threadId, openThread, flash } = useCommentUi()

  // The key C turns the comment mode on and off. Esc closes the open box first, and then leaves the mode.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (isTyping(event.target) || event.metaKey || event.ctrlKey || event.altKey) return
      if (event.key === "c" || event.key === "C") setMode(!mode)
      if (event.key === "Escape") {
        if (draft) setDraft(null)
        else if (threadId) {
          openThread(null)
          // A diagram that covers the whole window listens to the keys only while it has the focus. The focus goes back to it.
          document.querySelector<HTMLElement>("[data-comment-diagram].fixed")?.focus()
        }
        // An open information box closes on Esc by itself. The comment mode then stays on.
        else if (mode && !document.querySelector("[data-comment-overlay]")) setMode(false)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [mode, setMode, draft, setDraft, threadId, openThread])

  return (
    <>
      <SidebarTools />
      <Markers />
      {mode && <Picker />}
      <Composer />
      {flash && <Outline element={flash} flash />}
      {panel && <Panel />}
      {mode && (
        // The sign that the comment mode is on. It stands in the bar at the top, so it covers no content of the report.
        // On a phone the bar has no room, so the sign stands at the bottom of the window.
        <div
          data-comment-ui
          className="cm-mode-sign bg-foreground text-background pointer-events-none fixed z-[57] rounded-full px-4 py-1.5 text-sm whitespace-nowrap shadow-md max-sm:bottom-4 max-sm:left-1/2 max-sm:-translate-x-1/2 sm:top-3 sm:right-4"
        >
          Comment mode is on
          {/* A phone has no key C. */}
          <span className="max-sm:hidden">
            {" "}
            · <kbd className="font-bold">C</kbd> to leave
          </span>
        </div>
      )}
    </>
  )
}
