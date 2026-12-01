import { createContext, useContext, type ReactNode } from "react"

/*
 * The marks that make an element of the report commentable.
 *
 * A mark is a data attribute on an element. It adds nothing that the reader can see.
 * The code in `anchor.ts` reads the marks to give every element a stable identity.
 * The marks exist only when comments are enabled, so the build for the client has none.
 */

/** Comments exist in development only. A later step may also enable them on a published build (see the story-report skill, "published comments"). */
export const COMMENTS_ENABLED: boolean = import.meta.env.DEV

type Attrs = Record<string, string>
const NONE: Attrs = {}

/** Where an element is in the report. */
export interface CommentScope {
  chapterId?: string
  /** The page below a chapter, for example one flow. */
  pageId?: string
  sectionId?: string
}

const ScopeContext = createContext<CommentScope>({})

/** The scope of the component that calls it: the chapter, the page below it, and the section. */
export const useCommentScope = () => useContext(ScopeContext)

/** It gives the scope to everything inside it. `SectionBlock` and the pages use it. */
export function CommentScopeProvider({ scope, children }: { scope: CommentScope; children: ReactNode }) {
  const outer = useContext(ScopeContext)
  return <ScopeContext.Provider value={{ ...outer, ...scope }}>{children}</ScopeContext.Provider>
}

/** The mark of a page root. `page` is "cover" or "content-map" for a page that is not a chapter. */
export function markPage(scope: { chapterId?: string; pageId?: string; page?: string }): Attrs {
  if (!COMMENTS_ENABLED) return NONE
  const attrs: Attrs = { "data-comment-page": scope.page ?? "chapter" }
  if (scope.chapterId) attrs["data-comment-chapter"] = scope.chapterId
  if (scope.pageId) attrs["data-comment-subpage"] = scope.pageId
  return attrs
}

/** The mark of a section. The whole section is also a target. */
export function markSection(sectionId: string): Attrs {
  return COMMENTS_ENABLED ? { "data-comment-section": sectionId } : NONE
}

/**
 * The mark of a shared block, for example "table" or "quote".
 * The key of a block is its kind plus its position among the blocks of that kind in the section, for example "table-2".
 * `text` replaces the visible text in the snapshot. Use it for a block whose text changes while the reader uses it, such as a diagram.
 */
export function markBlock(kind: string, text?: string): Attrs {
  if (!COMMENTS_ENABLED) return NONE
  return text === undefined ? { "data-comment-block": kind } : { "data-comment-block": kind, "data-comment-text": text }
}

/** The mark of one item inside a block, for example one key figure. Paragraphs, list items, headings and table cells need no mark. */
export function markItem(kind: string): Attrs {
  return COMMENTS_ENABLED ? { "data-comment-item": kind } : NONE
}

/**
 * The mark of an element that exists once per page or once per section, for example "chapter-title" or "section-title".
 * `text` replaces the visible text in the snapshot, as for `markBlock`.
 */
export function markFixed(name: string, text?: string): Attrs {
  if (!COMMENTS_ENABLED) return NONE
  return text === undefined ? { "data-comment-fixed": name } : { "data-comment-fixed": name, "data-comment-text": text }
}

/** The mark of a diagram. `tab` is the id of the diagram in `flows.json`. Nodes and lines inside it get `markNode` and `markEdge`. */
export function markDiagram(tab: string, title: string): Attrs {
  return COMMENTS_ENABLED ? { "data-comment-block": "diagram", "data-comment-diagram": tab, "data-comment-text": title } : NONE
}

/** The mark of a node inside a diagram. `text` is the name of the node. */
export function markNode(nodeId: string, text: string): Attrs {
  return COMMENTS_ENABLED ? { "data-comment-node": nodeId, "data-comment-text": text } : NONE
}

/** The mark of a line inside a diagram. `text` is the label of the line. */
export function markEdge(edgeId: string, text: string): Attrs {
  return COMMENTS_ENABLED ? { "data-comment-edge": edgeId, "data-comment-text": text } : NONE
}

/**
 * The key of an information box (a sheet that slides in over the page): its title in small letters, with dashes.
 * A comment in the box stores this key. The element that opens the box gets the same key with `markOpens`.
 */
export const overlayKey = (title: string): string =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80)

/**
 * The mark of an information box. The box lies outside the page in the document, so it carries its own place:
 * its key and the section that opened it. The whole box is a target, and the text elements inside it too.
 */
export function markOverlay(key: string, sectionId?: string): Attrs {
  if (!COMMENTS_ENABLED) return NONE
  const attrs: Attrs = { "data-comment-block": "info-box", "data-comment-overlay": key }
  if (sectionId) attrs["data-comment-overlay-section"] = sectionId
  return attrs
}

/** The mark of an element that opens an information box. "Show in the report" clicks it to open the box of a comment. */
export function markOpens(key: string): Attrs {
  return COMMENTS_ENABLED ? { "data-comment-opens": key } : NONE
}

/** The mark of an element that only the team sees, such as a status badge. Its text is left out of every snapshot. */
export const IGNORE: Attrs = COMMENTS_ENABLED ? { "data-comment-ignore": "" } : NONE
