import type { CommentStore } from "./store"

export type { CommentStore } from "./store"
export type * from "./types"

/*
 * The one way into the comment feature.
 *
 * In the build for the client, `import.meta.env.DEV` is false.
 * The bundler then removes the import below, so no comment code reaches the client and no request is made.
 * In development the store is loaded only when its back end answers.
 */
let opened: Promise<CommentStore | null> | undefined

/** The comment store, or null when comments are not available. The answer is found once and then kept. */
export function openCommentStore(): Promise<CommentStore | null> {
  if (!import.meta.env.DEV) return Promise.resolve(null)
  opened ??= import("./store").then((store) => store.openFileStore())
  return opened
}
