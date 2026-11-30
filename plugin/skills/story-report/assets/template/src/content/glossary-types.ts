import type { Source } from "./types"

/** The two groups of the definitions page. */
export type GlossaryGroup = "business" | "technical"

/** One term with its definition. */
export interface GlossaryTerm {
  /** A stable id in lower case with hyphens, for example "firm-offer". It is used in links. */
  id: string
  /** The term as it is shown, for example "Firm offer". */
  term: string
  /** Other forms of the same term that appear in the text, for example the plural or the short form. */
  also?: string[]
  /** "business" is a word of the client's business. "technical" is a word of software, infrastructure or AI. */
  group: GlossaryGroup
  /** The definition in one or two plain sentences. */
  definition: string
  /** Where the definition comes from. It is shown in the working view only. */
  source?: Source
}
