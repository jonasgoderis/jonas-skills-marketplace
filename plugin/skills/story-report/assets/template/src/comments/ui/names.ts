import { chapters } from "@/content/story"
import type { CommentAnchor, CommentRecord, VisibleCommentStatus } from "../types"

/*
 * The words and colours that the comment user interface uses for a comment:
 * the name of its target, the name of its place in the report, and the look of its status.
 */

const PATH_LABELS: Record<string, string> = {
  p: "Paragraph",
  li: "List item",
  h3: "Heading",
  h4: "Heading",
  blockquote: "Quote text",
  figcaption: "Caption",
  tr: "Table row",
  td: "Table cell",
  th: "Table heading",
  dt: "Label",
  dd: "Value",
}

/** Names that hold only inside one kind of block. In the list of definitions, a "dt" is the word and a "dd" is its definition. */
const BLOCK_PATH_LABELS: Record<string, Record<string, string>> = {
  definitions: { dt: "Word", dd: "Definition" },
}

const cap = (text: string) => text.charAt(0).toUpperCase() + text.slice(1).replace(/-/g, " ")

/** A short name for the target of a stored comment, for example "Paragraph" or "Table cell". */
export function targetLabel(anchor: CommentAnchor): string {
  if (!anchor.overlay) return baseLabel(anchor)
  return anchor.kind === "block" ? "Information box" : `${baseLabel(anchor)} in an information box`
}

function baseLabel(anchor: CommentAnchor): string {
  switch (anchor.kind) {
    case "page":
      return "Whole page"
    case "section":
      return "Whole section"
    case "chapter-title":
      return "Page title"
    case "key-message":
      return "Key message"
    case "thread":
      return "Thread box"
    case "section-title":
      return "Section title"
    case "diagram":
      return "Diagram"
    case "diagram-node":
      return "Diagram block"
    case "diagram-edge":
      return "Diagram line"
  }
  if (anchor.fixed) return cap(anchor.fixed)
  if (anchor.path) {
    if (anchor.path.startsWith("item:")) return cap(anchor.path.slice(5).replace(/-\d+$/, ""))
    const last = anchor.path.split("/").pop()!.replace(/-\d+$/, "")
    const blockKind = anchor.block?.replace(/-\d+$/, "") ?? ""
    return BLOCK_PATH_LABELS[blockKind]?.[last] ?? PATH_LABELS[last] ?? "Text"
  }
  return anchor.block ? cap(anchor.block.replace(/-\d+$/, "")) : "Element"
}

/** The names of the place of a comment: the page and, when there is one, the section. */
export function placeOf(record: Pick<CommentRecord, "chapterId" | "pageId" | "sectionId" | "route">): { page: string; section: string | null } {
  const chapter = chapters.find((c) => c.id === record.chapterId)
  if (!chapter) return { page: record.route === "/" ? "The story at a glance" : record.route, section: null }
  const subPage = record.pageId ? chapter.pages?.find((p) => p.id === record.pageId) : undefined
  const sections = subPage ? subPage.sections : chapter.sections
  const section = sections.find((s) => s.id === record.sectionId)
  return { page: subPage ? `${chapter.number}. ${chapter.navTitle} › ${subPage.navTitle}` : `${chapter.number}. ${chapter.navTitle}`, section: section?.title ?? null }
}

/** The number in the id of a comment: "c-0042" gives "42". */
export const shortId = (id: string) => String(Number(id.replace(/\D/g, "")) || id)

export const STATUS_LABEL: Record<VisibleCommentStatus, string> = {
  open: "Open",
  "needs-input": "Needs your answer",
  resolved: "Resolved, to check",
}

/** The colour of a status. The values are the status colours of the theme, so only one of them is close to orange. */
export const STATUS_COLOR: Record<VisibleCommentStatus, string> = {
  open: "var(--color-brand-strong)",
  "needs-input": "var(--status-waiting)",
  resolved: "var(--status-done)",
}

/** A time as "19 Nov, 09:12". */
export function when(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ""
  return date.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })
}
