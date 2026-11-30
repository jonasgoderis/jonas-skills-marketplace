/*
 * The facts about the report as a whole: who it is for, its title, and the real case that runs through it.
 * The cover, the side panel, the page title and the definitions page read this file.
 */

export interface ReportInfo {
  /** The name of the client, for example "Acme Industries". */
  client: string
  /** What kind of report this is, for example "Think phase report" or "Presales proposal". */
  kind: string
  /** The title on the cover, usually the name of the product or the project. */
  title: string
  /** Two or three plain sentences under the title: the problem, and what the product does about it. */
  lead: string
  /** The line above the parts on the cover. It says how the story is built and what it ends with. */
  storyIntro: string
  /** The title of the business group on the definitions page, for example "Words of Acme's business". */
  businessWordsTitle: string
  /**
   * The real case that runs through every chapter, for example one real order or one real file.
   * Leave it out when the project has no real case. Then no thread box shows anywhere,
   * and the story holds together through the question, the key message and the bridge of each chapter.
   */
  thread?: {
    /** The name of the case, for example "Order 4711". */
    name: string
    /** The heading of the box on the cover, for example "One order from start to end". */
    heading: string
    /** Two or three sentences on the cover about the case and why it was chosen. */
    summary: string
  }
}

export const report: ReportInfo = {
  client: "[Client name]",
  kind: "[Report kind, for example Think phase report]",
  title: "[Product or project name]",
  lead: "[Two or three sentences: the problem of the client, and what the product does about it.]",
  storyIntro: "The report tells this story in four parts. Each part starts where the previous part ends, and the last part asks for a decision.",
  businessWordsTitle: "Business words",
  // thread: { name: "[Name of the real case]", heading: "One case from start to end", summary: "[Why this case]" },
}
