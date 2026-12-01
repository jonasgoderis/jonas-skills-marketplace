/*
 * The comment record. One comment is one JSON file in `comments/open/`.
 * The development server plugin (`vite-plugins/comments.ts`) writes these files.
 * Claude reads and edits the same files by hand in a fixing session.
 * The plan is in `docs/Comment mode - plan.md`.
 */

/**
 * The status of a comment.
 * - open: waiting for a fix.
 * - resolved: Claude fixed it and wrote a note. The reviewer must confirm or reopen.
 * - needs-input: Claude cannot fix it without an answer. The note holds the question.
 * - confirmed: the reviewer agreed. The file is in `comments/archive/` and the page never loads it.
 */
export type CommentStatus = "open" | "resolved" | "needs-input" | "confirmed"

/** The statuses that the page can show. A confirmed comment is never listed. */
export type VisibleCommentStatus = Exclude<CommentStatus, "confirmed">

/**
 * How to find the commented element again inside its page or section.
 * The page, the chapter and the section are fields of the record itself, not of the anchor.
 *
 * kind says what the target is:
 * - "page": the page as a whole.
 * - "chapter-title", "key-message", "thread": the fixed parts at the top of a page.
 * - "section": a whole section. "section-title": its title.
 * - "block": one shared block of a section, for example the second table.
 * - "element": one element inside a block, for example a paragraph or a table cell.
 * - "diagram": a whole diagram. "diagram-node" and "diagram-edge": one shape or one line in it.
 * An element in an information box has the kind "block" (the whole box) or "element", and the field `overlay`.
 */
export interface CommentAnchor {
  kind:
    | "page"
    | "chapter-title"
    | "key-message"
    | "thread"
    | "section"
    | "section-title"
    | "block"
    | "element"
    | "diagram"
    | "diagram-node"
    | "diagram-edge"
  /** The key of the block: its type plus its position in the section, for example "table-2". */
  block?: string
  /** The path of the element inside the block, for example "row 3, cell 2". */
  path?: string
  /** For a diagram: the name of the draw.io tab. */
  tab?: string
  /** For a diagram node: its id in the diagram data. */
  nodeId?: string
  /** For a diagram line: its id in the diagram data. */
  edgeId?: string
  /**
   * The name of an element that exists once per page or section and has no kind of its own:
   * "page-question", "bridge", "section-placeholder", "section-sources", "cover-title" and "cover-lead". Its kind is then "element".
   */
  fixed?: string
  /**
   * The key of the information box (a sheet over the page) that holds the element, for example "data-residency".
   * Only set for an element in such a box. "block" is then "info-box", and "path" is the place inside the box.
   */
  overlay?: string
}

/** A source file that most likely holds the commented element. The plugin fills this in. */
export interface CommentSourceFile {
  /** The path from the project folder, for example "src/content/chapters/challenge.ts". */
  file: string
  /** The line where the text of the element was found, when it was found. */
  line?: number
  /** Why this file is listed, for example "text match" or "section folder". */
  note?: string
}

/** A later message on a comment. */
export interface CommentReply {
  author: string
  /** The time, as an ISO 8601 text. */
  at: string
  text: string
}

/** The note of Claude on a comment. For "resolved" it says what changed. For "needs-input" it holds the question. */
export interface CommentResolution {
  note: string
  /** The files that were changed, as paths from the project folder. */
  files: string[]
  /** The time, as an ISO 8601 text. */
  at: string
  by: string
}

export interface CommentRecord {
  /** A short readable code, for example "c-0042". */
  id: string
  createdAt: string
  updatedAt: string
  author: string
  status: CommentStatus

  /** The address of the page after the "#", for example "/chapter/learned/pains". */
  route: string
  chapterId: string | null
  /** The sub-page of the chapter, for example a flow page. */
  pageId: string | null
  sectionId: string | null

  anchor: CommentAnchor
  /** The visible text of the element when the comment was written, at most 500 characters. */
  snapshot: string
  sourceFiles: CommentSourceFile[]

  /** The comment itself. */
  text: string
  replies: CommentReply[]

  /** Set by Claude when it starts on the comment. The page then blocks edits to this comment. */
  claimedBy: string | null
  claimedAt: string | null

  resolution: CommentResolution | null
}

/** What the page sends to make a new comment. The plugin adds the rest. */
export interface NewComment {
  route: string
  chapterId?: string | null
  pageId?: string | null
  sectionId?: string | null
  anchor: CommentAnchor
  snapshot: string
  text: string
  /** Defaults to the reviewer name in report.config.json. */
  author?: string
}

/** The longest snapshot that is stored. */
export const SNAPSHOT_MAX = 500
