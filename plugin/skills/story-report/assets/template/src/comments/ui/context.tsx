import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react"
import type { CommentRecord, CommentStore } from ".."
import { findElement, openOverlay, type CommentTarget, type FindResult } from "../anchor"
import { usePageVersion } from "./hooks"

/*
 * The shared state of the commenting tools: the list of comments, what is open, and the actions.
 * Every part of the user interface reads it through `useCommentUi`.
 */

/** A comment together with the result of the search for its element on the open page. */
export interface Placed {
  record: CommentRecord
  found: FindResult
}

interface Ui {
  store: CommentStore
  comments: CommentRecord[]
  /** The comments with their element on the open page. A comment of another page has the status "other-page". */
  placed: Placed[]
  /** True while the reader picks elements to write about. */
  mode: boolean
  setMode: (on: boolean) => void
  panel: boolean
  setPanel: (open: boolean) => void
  /** The comment whose thread is open next to its marker. */
  threadId: string | null
  openThread: (id: string | null) => void
  /** The chain of targets of the last click, from small to large, while the box for a new comment is open. */
  draft: CommentTarget[] | null
  setDraft: (chain: CommentTarget[] | null) => void
  /** Go to the page of a comment, scroll to its element and highlight it. With `withThread`, the thread opens next to the element. */
  jumpTo: (record: CommentRecord, withThread?: boolean) => void
  /** The element that is highlighted for a short time after a jump. */
  flash: HTMLElement | null
  refresh: () => Promise<void>
  /** Run an action on the store and read the list again. The result is an error text, or null when it worked. */
  run: (action: (store: CommentStore) => Promise<unknown>) => Promise<string | null>
}

const Context = createContext<Ui | null>(null)

export function useCommentUi(): Ui {
  const ui = useContext(Context)
  if (!ui) throw new Error("The commenting tools are not loaded.")
  return ui
}

const MODE_KEY = "report.comment-picking"

function readMode(): boolean {
  try {
    return window.localStorage.getItem(MODE_KEY) === "1"
  } catch {
    return false
  }
}

export function CommentUiProvider({ store, routeKey, children }: { store: CommentStore; routeKey: string; children: ReactNode }) {
  const [comments, setComments] = useState<CommentRecord[]>([])
  const [mode, setModeState] = useState(readMode)
  const [panel, setPanel] = useState(false)
  const [threadId, setThreadId] = useState<string | null>(null)
  const [draft, setDraft] = useState<CommentTarget[] | null>(null)
  const [pending, setPending] = useState<string | null>(null)
  const [pendingThread, setPendingThread] = useState(false)
  const [flash, setFlash] = useState<HTMLElement | null>(null)
  const version = usePageVersion(routeKey)

  const refresh = useCallback(async () => {
    try {
      const list = await store.list()
      // The same list gives no new render, so an idle page stays idle.
      setComments((old) => (JSON.stringify(old) === JSON.stringify(list) ? old : list))
    } catch {
      // The development server may restart. The next event or poll reads the list again.
    }
  }, [store])

  // Read the list at the start, and again each time a comment file changes on disk.
  useEffect(() => {
    void refresh()
    return store.subscribe(() => void refresh())
  }, [store, refresh])

  const setMode = useCallback((on: boolean) => {
    setModeState(on)
    if (!on) setDraft(null)
    try {
      window.localStorage.setItem(MODE_KEY, on ? "1" : "0")
    } catch {
      // Without browser storage the choice lasts until the page is closed.
    }
  }, [])

  const openThread = useCallback((id: string | null) => {
    setThreadId(id)
    if (id) setDraft(null)
  }, [])

  const run = useCallback(
    async (action: (s: CommentStore) => Promise<unknown>) => {
      try {
        await action(store)
        await refresh()
        return null
      } catch (error) {
        await refresh()
        return error instanceof Error ? error.message : "The action did not work."
      }
    },
    [store, refresh],
  )

  // The element of each comment is looked up again when the list, the page or the content of the page changes.
  const placed = useMemo<Placed[]>(
    () => comments.map((record) => ({ record, found: findElement(record) })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [comments, version, routeKey],
  )

  const jumpTo = useCallback((record: CommentRecord, withThread = false) => {
    setPending(record.id)
    setPendingThread(withThread)
    const target = "#" + record.route
    if (findElement(record).status === "other-page" && window.location.hash !== target) window.location.hash = target
  }, [])

  // After a jump the page may still be loading. The element is looked up until it is there, for at most two seconds.
  useEffect(() => {
    if (!pending) return
    const record = comments.find((c) => c.id === pending)
    if (!record) return setPending(null)
    let tries = 0
    let opened = false
    const timer = window.setInterval(() => {
      const found = findElement(record)
      tries += 1
      // The element is in an information box that is closed. The box is opened once, and the lookup goes on.
      if (found.status === "closed" && !opened) {
        opened = true
        openOverlay(found.overlay)
        return
      }
      if ("element" in found) {
        found.element.scrollIntoView({ block: "center", behavior: "smooth" })
        setFlash(found.element)
        if (pendingThread) setThreadId(record.id)
        setPending(null)
      } else if (tries > 20) {
        // The element is not on the page. The list opens again, because only the list can show this comment.
        if (pendingThread) setPanel(true)
        setPending(null)
      }
    }, 100)
    return () => window.clearInterval(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending, comments, routeKey])

  useEffect(() => {
    if (!flash) return
    const timer = window.setTimeout(() => setFlash(null), 2000)
    return () => window.clearTimeout(timer)
  }, [flash])

  // A thread closes when its comment is gone, for example after a confirm.
  useEffect(() => {
    if (threadId && !comments.some((c) => c.id === threadId)) setThreadId(null)
  }, [comments, threadId])

  // A new page closes the open boxes. They belong to an element of the old page.
  useEffect(() => {
    setDraft(null)
    setThreadId(null)
  }, [routeKey])

  const value: Ui = { store, comments, placed, mode, setMode, panel, setPanel, threadId, openThread, draft, setDraft, jumpTo, flash, refresh, run }
  return <Context.Provider value={value}>{children}</Context.Provider>
}
