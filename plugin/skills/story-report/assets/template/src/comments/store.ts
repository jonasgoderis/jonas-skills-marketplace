import type { CommentRecord, NewComment } from "./types"

/*
 * The storage of the comments.
 *
 * `CommentStore` is the interface that the comment user interface works with.
 * It has one back end today: files in the project folder, reached through the development server.
 * A second back end can follow later, for example the data store of the hosting platform.
 * A new back end only has to offer the same functions.
 *
 * Do not import this file from the application directly.
 * Use `openCommentStore` in `./index.ts`. It keeps this code out of the build for the client.
 */
export interface CommentStore {
  /** The name of the back end, for example "files". */
  readonly backend: string
  /** All comments that the page may show: open, resolved and needs-input. Never the archive. */
  list(): Promise<CommentRecord[]>
  add(comment: NewComment): Promise<CommentRecord>
  /** Change the text of an open comment. Refused when Claude has claimed it. */
  edit(id: string, text: string): Promise<CommentRecord>
  /** Add a message. A reply on a "needs-input" comment sets it back to "open". */
  reply(id: string, text: string, author?: string): Promise<CommentRecord>
  /** The reviewer is not content with the fix. The comment goes back to "open". The text says what is still wrong. */
  reopen(id: string, text: string, author?: string): Promise<CommentRecord>
  /** The reviewer agrees with the fix. The comment moves to the archive and disappears from the page. */
  archive(id: string): Promise<void>
  /** Remove an open comment that was made by mistake. */
  remove(id: string): Promise<void>
  /** Set "resolved" with a note. Claude normally edits the file by hand, so this is mainly for tests. */
  resolve(id: string, note: string, files?: string[], by?: string): Promise<CommentRecord>
  /** Set "needs-input" with a question. Claude normally edits the file by hand, so this is mainly for tests. */
  needsInput(id: string, note: string, by?: string): Promise<CommentRecord>
  /**
   * Call `onChange` when a comment changed outside this page, for example when Claude edited a file.
   * The page then calls `list` again. The result is a function that stops the calls.
   */
  subscribe(onChange: () => void): () => void
}

/** The address of the plugin on the development server. Keep it equal to `BASE` in `vite-plugins/comments.ts`. */
const BASE = "/__comments"
/** The plugin refuses a request without this header. Another website cannot set it. */
const HEADERS = { "x-comments": "1" }

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  const response = await fetch(BASE + path, {
    method,
    headers: body === undefined ? HEADERS : { ...HEADERS, "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const data = (await response.json().catch(() => ({}))) as { error?: string }
  if (!response.ok) throw new Error(data.error ?? `The comment server answered ${response.status}.`)
  return data as T
}

type One = { comment: CommentRecord }

/** The back end that keeps one file per comment in the project folder. */
function fileStore(): CommentStore {
  const patch = (id: string, body: object) => call<One>("PATCH", `/${id}`, body).then((r) => r.comment)
  return {
    backend: "files",
    list: () => call<{ comments: CommentRecord[] }>("GET", "").then((r) => r.comments),
    add: (comment) => call<One>("POST", "", comment).then((r) => r.comment),
    edit: (id, text) => patch(id, { action: "edit", text }),
    reply: (id, text, author) => patch(id, { action: "reply", text, author }),
    reopen: (id, text, author) => patch(id, { action: "reopen", text, author }),
    archive: (id) => call<object>("PATCH", `/${id}`, { action: "confirm" }).then(() => undefined),
    remove: (id) => call<object>("DELETE", `/${id}`).then(() => undefined),
    resolve: (id, note, files, by) => patch(id, { action: "resolve", note, files, by }),
    needsInput: (id, note, by) => patch(id, { action: "needs-input", note, by }),
    subscribe(onChange) {
      // The server sends one message each time a comment file changes on disk.
      const events = new EventSource(BASE + "/events")
      events.addEventListener("changed", onChange)
      // A slow poll is the safety net, in case the event connection drops.
      const timer = window.setInterval(onChange, 30_000)
      return () => {
        events.close()
        window.clearInterval(timer)
      }
    },
  }
}

/**
 * Find out whether the file back end exists, and give the store when it does.
 * The back end exists only while the development server runs.
 */
export async function openFileStore(): Promise<CommentStore | null> {
  try {
    const health = await call<{ ok?: boolean }>("GET", "/health")
    return health.ok ? fileStore() : null
  } catch {
    return null
  }
}
