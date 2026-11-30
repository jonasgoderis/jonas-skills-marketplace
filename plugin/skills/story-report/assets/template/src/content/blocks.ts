import type { SectionStatus } from "./types"

/*
 * The content of a section, as data.
 *
 * A section is a list of blocks. Each block becomes one shared component (see `src/components/content/`).
 * So every chapter looks the same, and a layout fix in a shared component reaches every chapter.
 *
 * Text fields take a small inline markup:
 *   **words**          bold. Use it only for a key message the reader must see. Never for decoration.
 *   [label](href)      a link. A link inside the report starts with "#/", for example "#/chapter/decision".
 *   {{missing: what}}  data that is still missing, for example a figure the client must send. The page shows a visible placeholder.
 */

/** A text with the inline markup above. */
export type Text = string

/** One item of running text: a paragraph, a sub-heading, or a list. */
export type ProseItem = Text | { heading: string; listTitle?: string } | { list: Text[]; ordered?: boolean }

export interface Figure {
  /** The number, written as it should be read, for example "5,000" or "2 weeks". */
  value: string
  /** What the number means. Plain text: no inline markup. */
  label: string
  /** Where the number comes from, for example "Interview, sales manager". */
  source?: string
}

export interface CardData {
  title: string
  eyebrow?: string
  /** The text of the card, as paragraphs or list items. */
  body: ProseItem[]
}

export type Block =
  /** Running text. A `heading` item is a sub-heading; it is listed under its section in "On this page". */
  | { block: "prose"; items: ProseItem[] }
  /** A row of a few large numbers. Use at most four. `generated` labels the numbers as example data. */
  | { block: "figures"; figures: Figure[]; generated?: boolean }
  /** A quote from an interview or a meeting. `role` names the role of the speaker, never the person. */
  | { block: "quote"; quote: string; role: string }
  /** Two or three quotes next to each other. */
  | { block: "quotes"; quotes: { quote: string; role: string }[] }
  /** A block that stands out. "accent" is for the main point, "neutral" for extra information. */
  | { block: "callout"; title?: string; body: ProseItem[]; tone?: "neutral" | "accent" }
  /** A table. Every row has one cell per column. The first cell is the title of the row. */
  | {
      block: "table"
      columns: string[]
      rows: Text[][]
      caption?: string
      /** A fixed width per column, for example ["11rem", "", "32%"]. An empty text takes the rest. */
      widths?: string[]
      /** The columns with side information, for example a source. They get smaller grey text. */
      mutedColumns?: number[]
      /** The smallest width before the table scrolls sideways, for example "58rem". */
      minWidth?: string
      generated?: boolean
    }
  /** A table whose rows belong to groups. On a phone it becomes a list per group. */
  | { block: "grouped-table"; groupColumn: string; columns: string[]; groups: { label: string; rows: Text[][] }[]; widths?: string[]; caption?: string; generated?: boolean }
  /** Cards next to each other, for example one per role. */
  | { block: "cards"; cards: CardData[]; columns?: 2 | 3 }
  /** Cards that link to other pages of the report. */
  | { block: "link-cards"; cards: (CardData & { href: string })[]; columns?: 2 | 3 }
  /** An image. Put the file in `public/images/` and write `src` as "images/<file name>", without a leading slash. */
  | { block: "image"; src: string; alt: string; caption?: string }
  /** A reserved place for a diagram or image that is not ready. `text` is for every reader; `note` shows in the working view only. */
  | { block: "placeholder"; title: string; text: string; note?: string }
  /** A note for the team about content that is still open. It shows in the working view only. */
  | { block: "working-note"; title: string; body: ProseItem[] }
  /** A sub-heading with the blocks that belong to it. It is listed under its section in "On this page". */
  | { block: "group"; title: string; listTitle?: string; blocks: Block[] }
  /** An interactive diagram from draw.io, by the name of its tab. Run "npm run sync:flows" first. */
  | { block: "diagram"; tab: string; options?: Record<string, unknown> }
  /** A Mermaid sequence diagram. Keep the lines short and break them with <br/>. */
  | { block: "sequence"; title: string; intro?: string; text: string }
  /** A component of this project in `src/content/custom/`, for code that the shared blocks cannot express. */
  | { block: "custom"; component: string; props?: Record<string, unknown> }

/** The content of one section. */
export interface SectionText {
  status: Exclude<SectionStatus, "empty">
  blocks: Block[]
}

/** The text of one chapter. A section that is not listed keeps its placeholder. */
export interface ChapterText {
  /** The one sentence the reader must remember from this chapter. */
  keyMessage?: string
  /** The key is the id of the section in `story.ts`. */
  sections: Record<string, SectionText>
  /** The text of the pages below this chapter. The key is the id of the page. */
  pages?: Record<string, { keyMessage?: string; sections: Record<string, SectionText> }>
}
