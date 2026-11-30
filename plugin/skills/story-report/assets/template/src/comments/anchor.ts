import { SNAPSHOT_MAX, type CommentAnchor, type NewComment } from "./types"

/*
 * Anchors: how a comment finds its element again.
 *
 * A comment record stores where its element is: the page, the section, the block, and the place inside the block.
 * It also stores the text of the element (the snapshot). The text finds the element when it moved.
 * This file reads the marks from `marks.tsx`. It uses the page in the browser only, not React.
 */

/** The part of a comment record that says where its element is. A `CommentRecord` and a `NewComment` both fit. */
export interface StoredTarget {
  chapterId?: string | null
  pageId?: string | null
  sectionId?: string | null
  anchor: CommentAnchor
  snapshot: string
}

/** One element that can get a comment. Its fields have the names of the comment record. */
export interface CommentTarget {
  element: HTMLElement
  /** The address after the "#", with the section when there is one, for example "/chapter/learned/pains". */
  route: string
  chapterId: string | null
  /** The page below a chapter, for example one flow. */
  pageId: string | null
  sectionId: string | null
  anchor: CommentAnchor
  /** The visible text of the element, at most 500 characters. */
  snapshot: string
  /** A short name for the user interface, for example "Paragraph", "Table cell" or "Section title". */
  label: string
}

export type FindResult =
  /** The element is at the same place with the same text. */
  | { status: "exact"; element: HTMLElement }
  /** The element has the same text but another place. `target` holds its new anchor. */
  | { status: "moved"; element: HTMLElement; target: CommentTarget }
  /** An element is at the same place, but its text changed. This is normal after a fix. */
  | { status: "changed"; element: HTMLElement }
  /** The comment belongs to another page of the report. `route` is the address after the "#". */
  | { status: "other-page"; route: string }
  /** The element is in an information box that is closed now. `overlay` is the key of the box. */
  | { status: "closed"; route: string; overlay: string }
  /** The element no longer exists on its page. */
  | { status: "not-found" }

/** The tags that are a target inside a block without a mark of their own. */
const INNER_TAGS = new Set(["P", "LI", "H3", "H4", "BLOCKQUOTE", "FIGCAPTION", "TR", "TD", "TH", "DT", "DD"])

const LABELS: Record<string, string> = {
  P: "Paragraph",
  LI: "List item",
  H3: "Heading",
  H4: "Heading",
  BLOCKQUOTE: "Quote text",
  FIGCAPTION: "Caption",
  TR: "Table row",
  TD: "Table cell",
  TH: "Table heading",
  DT: "Label",
  DD: "Value",
}

/** Names that hold only inside one kind of block. They match the table BLOCK_PATH_LABELS in `ui/names.ts`. */
const BLOCK_LABELS: Record<string, Record<string, string>> = {
  definitions: { DT: "Word", DD: "Definition" },
}

const cap = (text: string) => text.charAt(0).toUpperCase() + text.slice(1).replace(/-/g, " ")

/** The visible text of an element, without the parts that only the team sees. White space is made uniform. */
export function textOf(element: Element): string {
  const fixedText = element.getAttribute("data-comment-text")
  if (fixedText !== null) return fixedText.replace(/\s+/g, " ").trim()
  let source: Element = element
  if (element.querySelector("[data-comment-ignore]")) {
    source = element.cloneNode(true) as Element
    source.querySelectorAll("[data-comment-ignore]").forEach((part) => part.remove())
  }
  return (source.textContent ?? "").replace(/\s+/g, " ").trim()
}

/** The snapshot of an element: its visible text, cut to the longest length that a record stores. */
// The cut can end on a space. The plugin stores the snapshot without it, so the space is removed here too.
export const snapshotOf = (element: Element): string => textOf(element).slice(0, SNAPSHOT_MAX).trimEnd()

interface PageScope {
  page: string
  chapterId: string | null
  pageId: string | null
}

function scopeOfPage(page: Element): PageScope {
  return {
    page: page.getAttribute("data-comment-page") ?? "chapter",
    chapterId: page.getAttribute("data-comment-chapter"),
    pageId: page.getAttribute("data-comment-subpage"),
  }
}

/** The address of a place after the "#". It includes the section, so a link scrolls to it. */
export function routeOf(place: { chapterId?: string | null; pageId?: string | null; sectionId?: string | null }, page = "cover"): string {
  if (!place.chapterId) return page === "cover" ? "/" : `/${page}`
  const base = place.pageId ? `/chapter/${place.chapterId}/page/${place.pageId}` : `/chapter/${place.chapterId}`
  return place.sectionId ? `${base}/${place.sectionId}` : base
}

/** The page that is open now: its chapter and the page below the chapter. Null when no commentable page is open. */
export function currentPage(root: ParentNode = document): { chapterId: string | null; pageId: string | null } | null {
  const page = root.querySelector<HTMLElement>("[data-comment-page]")
  if (!page) return null
  const scope = scopeOfPage(page)
  return { chapterId: scope.chapterId, pageId: scope.pageId }
}

/** True when a stored comment belongs to the page that is open now. */
export function isOnCurrentPage(stored: StoredTarget, root: ParentNode = document): boolean {
  const page = currentPage(root)
  return page !== null && (stored.chapterId ?? null) === page.chapterId && (stored.pageId ?? null) === page.pageId
}

/** The elements inside `scope` that match, without those that belong to a block nested deeper than `owner`. */
function within(scope: Element, selector: string, owner: Element | null): HTMLElement[] {
  return Array.from(scope.querySelectorAll<HTMLElement>(selector)).filter((el) => ownerBlock(el) === owner)
}

/** The information box around an element, or null. The box lies outside the page in the document. */
const overlayOf = (element: Element): HTMLElement | null => element.closest<HTMLElement>("[data-comment-overlay]")

/** The open information box with this key, or null when it is closed. */
export function overlayByKey(key: string, root: ParentNode = document): HTMLElement | null {
  return root.querySelector<HTMLElement>(`[data-comment-overlay="${CSS.escape(key)}"]:not([data-state="closed"])`)
}

/** The page of an element. An element in an information box belongs to the page that is open behind the box. */
function pageOf(element: Element): Element | null {
  return element.closest("[data-comment-page]") ?? (overlayOf(element) ? document.querySelector("[data-comment-page]") : null)
}

/**
 * Open the information box with this key: click the element that opens it.
 * The click passes the comment mode, which otherwise stops every click in the report.
 * Returns false when no element on the page opens this box.
 */
export const programmaticClick = { active: false }
export function openOverlay(key: string): boolean {
  const openers = Array.from(document.querySelectorAll<HTMLElement>(`[data-comment-opens="${CSS.escape(key)}"]`))
  // A table and its phone version both have an opener. Only the visible one works.
  const opener = openers.find((el) => el.getClientRects().length > 0) ?? openers[0]
  if (!opener) return false
  opener.scrollIntoView({ block: "center" })
  programmaticClick.active = true
  try {
    opener.click()
  } finally {
    programmaticClick.active = false
  }
  return true
}

/** The nearest block around an element. A block is not its own owner. */
function ownerBlock(element: Element): Element | null {
  return element.parentElement?.closest("[data-comment-block]") ?? null
}

/** The key of a block: its kind and its position among the blocks of that kind in its section (or page). */
function blockKey(block: Element): string {
  const kind = block.getAttribute("data-comment-block")!
  // An information box is found by its own key, so it needs no position.
  if (block.hasAttribute("data-comment-overlay")) return kind
  const scope = block.closest("[data-comment-section]") ?? block.closest("[data-comment-page]") ?? document.body
  const same = Array.from(scope.querySelectorAll(`[data-comment-block="${kind}"]`))
  return `${kind}-${same.indexOf(block) + 1}`
}

function blockByKey(scope: Element, key: string): HTMLElement | null {
  const cut = key.lastIndexOf("-")
  const kind = key.slice(0, cut)
  const index = Number(key.slice(cut + 1)) - 1
  return scope.querySelectorAll<HTMLElement>(`[data-comment-block="${kind}"]`)[index] ?? null
}

/** The place of an element inside its block. A table row is "tr-<row>" and a cell is "tr-<row>/td-<cell>". Every other element is "<kind>-<position>". */
function pathOf(element: HTMLElement, block: Element): string {
  const item = element.getAttribute("data-comment-item")
  if (item) return `item:${item}-${within(block, `[data-comment-item="${item}"]`, block).indexOf(element) + 1}`
  const tag = element.tagName
  if (tag === "TD" || tag === "TH") {
    const row = element.parentElement as HTMLElement
    const rows = within(block, "tr", block)
    const cells = Array.from(row.children)
    return `tr-${rows.indexOf(row) + 1}/${tag.toLowerCase()}-${cells.indexOf(element) + 1}`
  }
  return `${tag.toLowerCase()}-${within(block, tag.toLowerCase(), block).indexOf(element) + 1}`
}

function byPath(block: Element, path: string): HTMLElement | null {
  if (path.startsWith("item:")) {
    const rest = path.slice(5)
    const cut = rest.lastIndexOf("-")
    return within(block, `[data-comment-item="${rest.slice(0, cut)}"]`, block)[Number(rest.slice(cut + 1)) - 1] ?? null
  }
  if (path.startsWith("tr-")) {
    const [rowPart, cellPart] = path.split("/")
    const row = within(block, "tr", block)[Number(rowPart.slice(3)) - 1]
    if (!row) return null
    // A path without a cell part names the whole row.
    if (!cellPart) return row
    return (row.children[Number(cellPart.split("-")[1]) - 1] as HTMLElement | undefined) ?? null
  }
  const cut = path.lastIndexOf("-")
  return within(block, path.slice(0, cut), block)[Number(path.slice(cut + 1)) - 1] ?? null
}

/** True when an element is a target of its own: a marked element, or a text element inside a block. */
function isTarget(element: Element): boolean {
  if (
    element.hasAttribute("data-comment-page") ||
    element.hasAttribute("data-comment-block") ||
    element.hasAttribute("data-comment-item") ||
    element.hasAttribute("data-comment-fixed") ||
    element.hasAttribute("data-comment-section") ||
    element.hasAttribute("data-comment-node") ||
    element.hasAttribute("data-comment-edge")
  )
    return true
  if (!INNER_TAGS.has(element.tagName)) return false
  const block = ownerBlock(element)
  // The inside of a diagram has its own targets (shapes and lines), so its text elements are not targets.
  return block !== null && !block.hasAttribute("data-comment-diagram")
}

/** The fixed names that are a kind of their own in `types.ts`. Every other fixed name gets the kind "element". */
const FIXED_KINDS: Record<string, CommentAnchor["kind"]> = {
  "page-title": "chapter-title",
  "key-message": "key-message",
  thread: "thread",
  "section-title": "section-title",
}

/** The target that an element itself is, or null when it is not a target. */
function describe(element: HTMLElement): CommentTarget | null {
  const page = pageOf(element)
  if (!page || !isTarget(element)) return null
  const scope = scopeOfPage(page)
  const section = element.closest("[data-comment-section]")
  const overlay = overlayOf(element)
  // An information box knows the section that opened it.
  const sectionId = overlay ? overlay.getAttribute("data-comment-overlay-section") || null : (section?.getAttribute("data-comment-section") ?? null)
  let anchor: CommentAnchor
  let label: string
  let snapshot = snapshotOf(element)

  const node = element.getAttribute("data-comment-node")
  const edge = element.getAttribute("data-comment-edge")
  const fixed = element.getAttribute("data-comment-fixed")
  if (node !== null || edge !== null) {
    const diagram = element.closest("[data-comment-diagram]")
    if (!diagram) return null
    const tab = diagram.getAttribute("data-comment-diagram")!
    anchor = node !== null ? { kind: "diagram-node", block: blockKey(diagram), tab, nodeId: node } : { kind: "diagram-edge", block: blockKey(diagram), tab, edgeId: edge! }
    label = node !== null ? "Diagram block" : "Diagram line"
  } else if (element === page) {
    anchor = { kind: "page" }
    label = "Whole page"
    // The text of a whole page is too long and changes with every fix. The title of the page stands for it.
    const title = page.querySelector<HTMLElement>('[data-comment-fixed="page-title"], [data-comment-fixed="cover-title"]')
    snapshot = title ? snapshotOf(title) : ""
  } else if (element === section) {
    anchor = { kind: "section" }
    label = "Whole section"
    const title = section.querySelector<HTMLElement>('[data-comment-fixed="section-title"]')
    snapshot = title ? snapshotOf(title) : snapshot
  } else if (fixed !== null) {
    anchor = FIXED_KINDS[fixed] ? { kind: FIXED_KINDS[fixed] } : { kind: "element", fixed }
    label = cap(fixed)
  } else if (element.hasAttribute("data-comment-block")) {
    const tab = element.getAttribute("data-comment-diagram")
    anchor = tab !== null ? { kind: "diagram", block: blockKey(element), tab } : { kind: "block", block: blockKey(element) }
    label = cap(element.getAttribute("data-comment-block")!)
  } else {
    const block = ownerBlock(element)
    if (!block) return null
    anchor = { kind: "element", block: blockKey(block), path: pathOf(element, block) }
    const blockKind = block.getAttribute("data-comment-block") ?? ""
    label = element.getAttribute("data-comment-item")
      ? cap(element.getAttribute("data-comment-item")!)
      : (BLOCK_LABELS[blockKind]?.[element.tagName] ?? LABELS[element.tagName] ?? "Text")
  }
  if (overlay) {
    anchor = { ...anchor, overlay: overlay.getAttribute("data-comment-overlay")! }
    if (element === overlay) label = "Information box"
  }
  const place = { chapterId: scope.chapterId, pageId: scope.pageId, sectionId }
  return { element, route: routeOf(place, scope.page), ...place, anchor, snapshot, label }
}

/**
 * The targets around an element, from the smallest to the largest.
 * For a word in a table cell this is: the cell, the row, the table, the whole section, the whole page.
 * The first entry is the default target of a click. The user interface may offer the others as "comment on a larger part".
 */
export function targetChain(element: Element | null): CommentTarget[] {
  const chain: CommentTarget[] = []
  for (let el = element instanceof HTMLElement ? element : (element?.parentElement ?? null); el; el = el.parentElement) {
    if (el.hasAttribute("data-comment-ignore")) return []
    const target = describe(el)
    if (target) chain.push(target)
    if (el.hasAttribute("data-comment-page")) break
  }
  return chain
}

/** The smallest target at or around an element, or null when the element is not inside a commentable part. */
export function anchorOf(element: Element | null): CommentTarget | null {
  return targetChain(element)[0] ?? null
}

/** Every target on the page that is open now, in the order of the page. The user interface and the tests use it. */
export function listTargets(root: ParentNode = document): CommentTarget[] {
  const page = root.querySelector<HTMLElement>("[data-comment-page]")
  if (!page) return []
  const targets: CommentTarget[] = []
  for (const el of [page, ...Array.from(page.querySelectorAll<HTMLElement>("*"))]) {
    if (el.closest("[data-comment-ignore]")) continue
    const target = describe(el)
    if (target) targets.push(target)
  }
  return targets
}

/** The fields of a new comment for a target. The user interface passes the result to the store. */
export function newCommentFrom(target: CommentTarget, text: string): NewComment {
  const { route, chapterId, pageId, sectionId, anchor, snapshot } = target
  return { route, chapterId, pageId, sectionId, anchor, snapshot, text }
}

/** One text that identifies the place of a target in the report. Two different elements never have the same key. */
export function keyOf(stored: StoredTarget): string {
  const a = stored.anchor
  return [stored.chapterId ?? "", stored.pageId ?? "", stored.sectionId ?? "", a.overlay ?? "", a.kind, a.fixed ?? "", a.block ?? "", a.path ?? "", a.tab ?? "", a.nodeId ?? "", a.edgeId ?? ""].join("|")
}

const FIXED_NAMES: Partial<Record<CommentAnchor["kind"], string>> = {
  "chapter-title": "page-title",
  "key-message": "key-message",
  thread: "thread",
  "section-title": "section-title",
}

/** The element at the exact place that the anchor names, whatever its text is now. */
function atPlace(page: HTMLElement, stored: StoredTarget): HTMLElement | null {
  const anchor = stored.anchor
  if (anchor.kind === "page") return page
  const section = stored.sectionId ? page.querySelector<HTMLElement>(`[data-comment-section="${CSS.escape(stored.sectionId)}"]`) : null
  if (stored.sectionId && !section) return null
  const scope: Element = section ?? page
  if (anchor.kind === "section") return section
  const fixed = FIXED_NAMES[anchor.kind] ?? anchor.fixed
  if (fixed) {
    // A fixed element of the page itself must not be one that sits inside a section.
    const found = Array.from(scope.querySelectorAll<HTMLElement>(`[data-comment-fixed="${CSS.escape(fixed)}"]`))
    return found.find((el) => (section ? true : !el.closest("[data-comment-section]"))) ?? null
  }
  if (!anchor.block) return null
  // A diagram is found by its tab first, so it survives a new position in the section.
  let block = anchor.tab ? scope.querySelector<HTMLElement>(`[data-comment-diagram="${CSS.escape(anchor.tab)}"]`) : null
  if (!block) block = blockByKey(scope, anchor.block)
  if (!block) return null
  if (anchor.kind === "diagram-node") return anchor.nodeId ? block.querySelector<HTMLElement>(`[data-comment-node="${CSS.escape(anchor.nodeId)}"]`) : null
  if (anchor.kind === "diagram-edge") {
    if (!anchor.edgeId) return null
    // A line has two marked parts: its label and the line itself. The label is the better place for a marker, so it comes first.
    const parts = Array.from(block.querySelectorAll<HTMLElement>(`[data-comment-edge="${CSS.escape(anchor.edgeId)}"]`))
    return parts.find((part) => part instanceof HTMLElement) ?? parts[0] ?? null
  }
  return anchor.path ? byPath(block, anchor.path) : block
}

/** The targets that have one fixed place. Only their text can change, so they are never searched for elsewhere. */
const FIXED_PLACE = new Set<CommentAnchor["kind"]>(["page", "section", "chapter-title", "key-message", "thread", "section-title", "diagram", "diagram-node", "diagram-edge"])

/**
 * Find the element of a stored comment on the page that is open now.
 * The order is: the exact place with the same text, the same text elsewhere in the block, the same text elsewhere in the section,
 * and then the exact place with a changed text. If none exists, the result is "not-found".
 * A "changed" result can also mean that the element was removed and another one took its place. The snapshot in the record shows the old text.
 */
export function findElement(stored: StoredTarget, root: ParentNode = document): FindResult {
  const page = root.querySelector<HTMLElement>("[data-comment-page]")
  if (!page || !isOnCurrentPage(stored, root)) return { status: "other-page", route: routeOf(stored) }

  const sameText = (el: Element) => snapshotOf(el) === stored.snapshot
  if (stored.anchor.overlay) return findInOverlay(stored, sameText, root)

  const place = atPlace(page, stored)
  // A whole page or section is matched by its place only: its snapshot is its title.
  if (place && (stored.anchor.kind === "page" || stored.anchor.kind === "section" || sameText(place))) return { status: "exact", element: place }
  if (FIXED_PLACE.has(stored.anchor.kind) || stored.anchor.fixed) return place ? { status: "changed", element: place } : { status: "not-found" }

  // Look for the same text: first in the same block, then in the whole section (or the page for an element outside a section).
  const section = stored.sectionId ? page.querySelector<HTMLElement>(`[data-comment-section="${CSS.escape(stored.sectionId)}"]`) : null
  const scopes: Element[] = []
  if (stored.anchor.block && stored.anchor.path) {
    const block = blockByKey(section ?? page, stored.anchor.block)
    if (block) scopes.push(block)
  }
  if (section ?? !stored.sectionId) scopes.push(section ?? page)
  if (stored.snapshot !== "") {
    for (const scope of scopes) {
      for (const el of Array.from(scope.querySelectorAll<HTMLElement>("*"))) {
        if (el === place || el.closest("[data-comment-ignore]") || !sameText(el)) continue
        const target = describe(el)
        if (target && sameSort(target.anchor, stored.anchor)) return { status: "moved", element: el, target }
      }
    }
  }
  return place ? { status: "changed", element: place } : { status: "not-found" }
}

/** Find the element of a comment in an information box. The box must be open; otherwise the result is "closed". */
function findInOverlay(stored: StoredTarget, sameText: (el: Element) => boolean, root: ParentNode): FindResult {
  const key = stored.anchor.overlay!
  const box = overlayByKey(key, root)
  if (!box) return { status: "closed", route: routeOf(stored), overlay: key }
  const place = stored.anchor.path ? byPath(box, stored.anchor.path) : stored.anchor.kind === "block" ? box : null
  if (place && (place === box || sameText(place))) return { status: "exact", element: place }
  if (stored.snapshot !== "" && stored.anchor.kind === "element") {
    for (const el of Array.from(box.querySelectorAll<HTMLElement>("*"))) {
      if (el === place || el.closest("[data-comment-ignore]") || !sameText(el)) continue
      const target = describe(el)
      if (target && sameSort(target.anchor, stored.anchor)) return { status: "moved", element: el, target }
    }
  }
  return place ? { status: "changed", element: place } : { status: "not-found" }
}

/** A moved element must be the same sort of thing: a paragraph stays a paragraph and a table stays a table. */
function sameSort(a: CommentAnchor, b: CommentAnchor): boolean {
  const sort = (anchor: CommentAnchor) => [anchor.kind, anchor.block?.replace(/-\d+$/, "") ?? "", anchor.path?.replace(/\d+/g, "") ?? ""].join("|")
  return sort(a) === sort(b)
}
