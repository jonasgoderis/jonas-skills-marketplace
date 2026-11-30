import { anchorOf, currentPage, findElement, isOnCurrentPage, keyOf, listTargets, newCommentFrom, routeOf, snapshotOf, targetChain, textOf } from "./anchor"

/*
 * In development only: the anchor functions are reachable in the browser console as `window.__comments`.
 * The tests use this. The user interface of the comment mode imports the functions directly.
 */
declare global {
  interface Window {
    __comments?: Record<string, unknown>
  }
}

window.__comments = { ...window.__comments, anchorOf, targetChain, listTargets, findElement, keyOf, newCommentFrom, routeOf, currentPage, isOnCurrentPage, textOf, snapshotOf }
