import type { Block, Figure, Text } from "./blocks"

/*
 * The whole app as data: the overview and the views. The frame (src/App.tsx and src/views/) draws it.
 * Text fields take the inline markup **bold**, [label](href) and {{missing: what}}. A link to a view is "#/<view id>",
 * and a link to one item of a collection is "#/<view id>/<item id>".
 *
 * Two kinds of view exist:
 * - "sections": numbered sections of blocks, like a page. For findings, an analysis, a conclusion.
 * - "collection": a list of items with search and filters. For questions and answers, risks, requirements, decisions.
 *   Each item has facets (the values the reader filters on) and blocks that open when the reader clicks the item.
 *
 * Replace every value in [brackets]. The example views show both kinds. Delete what you do not need.
 */

export interface Section {
  id: string
  title: string
  blocks: Block[]
  /** Where the content comes from, for the team. Never shown: the app is the only thing the reader gets. */
  sources?: string[]
}

export interface Item {
  /** A short id for the address. Lowercase letters, digits and hyphens. */
  id: string
  title: Text
  /** One line under the title in the list, for example the short answer. */
  summary?: Text
  /** The value of each facet, by facet id. An item without a value for a facet is shown under "Not set". */
  facets: Record<string, string>
  /** The detail that opens when the reader clicks the item. */
  blocks: Block[]
  sources?: string[]
}

interface ViewBase {
  /** A short id for the address, for example "questions". Never "overview". */
  id: string
  /** The title of the view. */
  title: string
  /** A short title for the navigation, when the title is long. */
  navTitle?: string
  /** One or two sentences under the title: what the reader finds here. */
  lead: Text
  /** The one sentence the reader must remember from this view. */
  keyMessage?: Text
}

export type SectionsView = ViewBase & { kind: "sections"; sections: Section[] }

export type CollectionView = ViewBase & {
  kind: "collection"
  /** What one item is called, in singular and plural, for example ["question", "questions"]. */
  itemName: [string, string]
  /** The values the reader can filter on, for example who asked the question. The order of `values` is the order in the filter. */
  facets: { id: string; label: string; values: string[] }[]
  items: Item[]
}

export type View = SectionsView | CollectionView

export interface AppInfo {
  /** The name of the client or the audience. Leave it empty for an internal app. */
  client: string
  /** What kind of deliverable this is, for example "Questionnaire report" or "Risk register". */
  kind: string
  title: string
  lead: Text
  /** The date the app is about, as the reader should read it, for example "7 December 2026". */
  date: string
  /** The one sentence the reader must remember from the whole app. */
  keyMessage: Text
  /** At most four large numbers on the overview. */
  figures: Figure[]
  /** Three to five short key messages on the overview. Each one may link to the view that holds the detail. */
  keyPoints: Text[]
  views: View[]
}

/* ---------- Example content ---------- */

const questions: CollectionView = {
  kind: "collection",
  id: "questions",
  title: "[Questions and answers]",
  navTitle: "[Questions]",
  lead: "[Every question that was asked, with the answer we received.]",
  itemName: ["question", "questions"],
  facets: [
    { id: "asked-by", label: "Asked by", values: ["[Us]", "[Another party]"] },
    { id: "topic", label: "Topic", values: ["[Topic A]", "[Topic B]"] },
  ],
  items: [
    {
      id: "q1",
      title: "[The question as it was asked]",
      summary: "[The answer in one line]",
      facets: { "asked-by": "[Us]", topic: "[Topic A]" },
      blocks: [{ block: "prose", items: ["[The full answer. Put **what changes for the reader** in bold.]"] }],
    },
    {
      id: "q2",
      title: "[A second question]",
      summary: "[The answer in one line]",
      facets: { "asked-by": "[Another party]", topic: "[Topic B]" },
      blocks: [{ block: "prose", items: ["[The full answer.]"] }],
    },
  ],
}

const findings: SectionsView = {
  kind: "sections",
  id: "findings",
  title: "[What we learned]",
  navTitle: "[Findings]",
  lead: "[What the answers and the new documents tell us.]",
  keyMessage: "[The one sentence the reader must remember from this view.]",
  sections: [
    { id: "new-information", title: "[New information]", blocks: [{ block: "prose", items: ["[What is new, and why it matters.]"] }] },
    { id: "impact", title: "[Impact]", blocks: [{ block: "callout", tone: "accent", title: "[The impact in one line]", body: ["[The reason.]"] }] },
  ],
}

export const app: AppInfo = {
  client: "[Client]",
  kind: "[Questionnaire report]",
  title: "[The title of the app]",
  lead: "[One or two sentences: what this app shows and for whom.]",
  date: "[7 December 2026]",
  keyMessage: "[The one sentence the reader must remember.]",
  // A number can come from the data, so it stays right when an item is added.
  figures: [
    { value: String(questions.items.length), label: "[questions asked]" },
    { value: "[n]", label: "[a second number]" },
  ],
  keyPoints: ["[A short key message.] [See the answers](#/questions)", "[A second key message.]", "[A third key message.]"],
  views: [findings, questions],
}
