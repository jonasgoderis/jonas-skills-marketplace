import type { Block, Figure, Text } from "./blocks"

/*
 * The whole page as data: the header, the key message, the key figures and the sections.
 * The page frame (src/App.tsx) draws it. Every section is a list of blocks, the same blocks as in a story report
 * (see src/content/blocks.ts). Text fields take the inline markup **bold**, [label](href) and {{missing: what}}.
 *
 * Replace every value in [brackets]. Delete the example sections you do not need.
 */

export interface PageSection {
  /** A short id for the address, for example "options". Lowercase letters, digits and hyphens. */
  id: string
  title: string
  blocks: Block[]
  /**
   * Where the content of this section comes from, for the team. It is never shown on the page:
   * the page is the only thing the reader gets, so it does not point to notes, interviews or other documents.
   */
  sources?: string[]
}

export interface PageInfo {
  /** The name of the client or the audience, for example "Acme Industries". Leave it empty for an internal page. */
  client: string
  /** What kind of deliverable this is, for example "Advice note", "Status update" or "Comparison". */
  kind: string
  title: string
  /** One or two sentences under the title: the question this page answers. */
  lead: Text
  /** The date the page is about or was written, as the reader should read it, for example "7 December 2026". */
  date: string
  /** The one sentence the reader must remember. It stands before any detail. */
  keyMessage: Text
  /** At most four large numbers under the key message. Leave the list empty when no number carries the message. */
  figures: Figure[]
  sections: PageSection[]
}

export const page: PageInfo = {
  client: "[Client]",
  kind: "[Advice note]",
  title: "[The title: what this page is about]",
  lead: "[The question this page answers, in one sentence.]",
  date: "[7 December 2026]",
  keyMessage: "[The one sentence the reader must remember.]",
  figures: [],
  sections: [
    {
      id: "situation",
      title: "[Where we stand]",
      blocks: [{ block: "prose", items: ["[Two or three connected sentences on the situation. Put **the point the reader must see** in bold.]"] }],
    },
    {
      id: "advice",
      title: "[What we advise]",
      blocks: [{ block: "callout", tone: "accent", title: "[The advice in one line]", body: ["[The reason, in one or two sentences.]"] }],
    },
    {
      id: "next-steps",
      title: "[Next steps]",
      blocks: [{ block: "table", columns: ["Step", "Who", "When"], rows: [["[Step]", "[Role]", "[Date]"]] }],
    },
  ],
}
