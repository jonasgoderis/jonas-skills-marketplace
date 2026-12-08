import type { SectionStatus } from "./blocks"

/*
 * The shape of the story: parts, chapters, pages below a chapter, and sections.
 * The story itself is in `story.ts`. The text of each chapter is in `chapters/<chapter id>.ts`.
 */

/** The form a section takes on the page. The working view and the content map show it. */
export type SectionKind =
  | "narrative" // text with a few key points
  | "figures" // a small number of large numbers
  | "diagram" // an architecture or process diagram
  | "sequence" // a Mermaid sequence diagram
  | "interactive" // an interactive part, for example a diagram the reader can play
  | "table" // a comparison or a list with columns
  | "decision" // a decision with options, the recommendation and its why
  | "link" // a link to something outside the report, for example a clickable prototype

/** How far the content of a section is. It is defined with the block data of the house style, in `blocks.ts`. */
export type { SectionStatus }

/**
 * Where the material for a section lives.
 * confluence = a documentation page (Confluence or the wiki the project uses).
 * interview = a processed interview. The name is the role of the person, never the person.
 * drawio = a draw.io file of the project.
 * file = another file or folder of the project.
 * Personal notes of a team member are never a source.
 */
export interface Source {
  where: "confluence" | "interview" | "drawio" | "file"
  /** The page title, the role of the interviewed person, or the path of the file. */
  name: string
}

export interface Section {
  id: string
  title: string
  kind: SectionKind
  /** What this section must tell the reader. The page shows it until the section has content. */
  purpose: string
  status: SectionStatus
  sources: Source[]
}

export interface Chapter {
  id: string
  number: number
  /** Short title for the navigation. */
  navTitle: string
  title: string
  /** The question of the client that this chapter answers. */
  question: string
  /** The one sentence the reader must remember. The text file of the chapter may set it too. */
  keyMessage: string
  /**
   * What happens to the real case in this chapter (see `report.thread`).
   * Optional: a report without a real case leaves it out, and the page shows no thread box.
   */
  thread?: string
  /** The sentence that leads to the next chapter. It makes the chapters one story. */
  bridge: string
  /** Who needs this chapter most. */
  audience: string[]
  sections: Section[]
  /** Pages below this chapter, for example one page per flow. They are a deep dive next to the main story. */
  pages?: SubPage[]
  /** What one of these pages is called, for example "Flow". It is shown above the title of the page. */
  pagesLabel?: string
}

/** A page below a chapter. It has its own question and its own sections. */
export interface SubPage {
  id: string
  /** Short title for the navigation. */
  navTitle: string
  title: string
  /** The question that this page answers. */
  question: string
  /** What happens to the real case on this page. Leave it out when there is nothing concrete to say. */
  thread?: string
  /** The names of the diagrams that this page holds. */
  diagrams?: string[]
  sections: Section[]
}

/** A part of the story, for example Why, What, How or Next. */
export interface Part {
  id: string
  title: string
  /** One line that says what this part of the story does. */
  summary: string
  chapterIds: string[]
}
