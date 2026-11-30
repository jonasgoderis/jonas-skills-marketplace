import type { GlossaryGroup, GlossaryTerm } from "./glossary-types"
// The list of terms. To add or change a term, edit `glossary-terms.ts`.
import { glossaryTerms } from "./glossary-terms"
import { report } from "./report"

/*
 * The definitions of the report (the glossary).
 *
 * The terms themselves live in one data file. This file only holds the helpers:
 * the sorted list, the groups, the lookup by id, and the matcher that finds terms in a text.
 */

export type { GlossaryGroup, GlossaryTerm }

const byName = (a: GlossaryTerm, b: GlossaryTerm) => a.term.localeCompare(b.term, "en", { sensitivity: "base" })

/** All terms in alphabetical order. */
export const terms: GlossaryTerm[] = [...glossaryTerms].sort(byName)

/** The groups of the definitions page, in the order in which they are shown. */
export const groups: { id: GlossaryGroup; title: string; intro: string }[] = [
  { id: "business", title: report.businessWordsTitle, intro: "The words of the client's work and processes." },
  { id: "technical", title: "Technical words", intro: "The words of software, infrastructure and AI." },
]

export const termsOfGroup = (group: GlossaryGroup): GlossaryTerm[] => terms.filter((term) => term.group === group)

const index = new Map(glossaryTerms.map((term) => [term.id, term]))
export const termById = (id: string): GlossaryTerm | undefined => index.get(id)

/** One place in a text where a term stands. `end` is the position after the last character. */
export interface TermMatch {
  start: number
  end: number
  termId: string
  /** True when the text explains the term right after it, in brackets. Such a place needs no definition box. */
  explained: boolean
}

/*
 * Phrases that look like a term but mean something else. A phrase from this list is never marked.
 * Example: with a term "flow", the verb in "data flows to the store" is not that term.
 * Another example: a product name that starts with a term, such as "Container Apps" when "container" is a term.
 * Add a phrase here when a term is marked in a place where its definition does not fit.
 */
const NOT_A_TERM: string[] = [
  "data flows",
  "data flow",
  "flows through",
  "flows to",
  "flows from",
  "flows into",
  "work flows",
  "queue up",
]

/** A short form in capitals, such as API or RAG. It must match with the same capitals, so "rag" in a sentence is not a term. */
const isShortCapitals = (form: string) => /^[A-Z0-9&-]{2,6}$/.test(form)

interface Form {
  text: string
  /** The term of this form. It is null for a phrase from the list NOT_A_TERM. */
  termId: string | null
  exactCase: boolean
}

// Every way a term can be written: its name and its other forms. The longest forms come first, so "Firm offer" wins over "offer".
// A phrase from NOT_A_TERM is a form without a term. It takes its place in the text, so no shorter form can match inside it.
const forms: Form[] = [
  ...glossaryTerms.flatMap((term) =>
    [term.term, ...(term.also ?? [])].map((text): Form => ({ text: text.trim(), termId: term.id, exactCase: isShortCapitals(text.trim()) })),
  ),
  ...NOT_A_TERM.map((text): Form => ({ text, termId: null, exactCase: false })),
]
  .filter((form) => form.text.length > 0)
  .sort((a, b) => b.text.length - a.text.length)

const formByLower = new Map<string, Form[]>()
for (const form of forms) {
  const key = form.text.toLowerCase()
  formByLower.set(key, [...(formByLower.get(key) ?? []), form])
}

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+")

// One pattern for all forms. A match must be a whole word: no letter or digit may stand right before or after it.
const pattern = forms.length > 0 ? new RegExp(`(?<![\\p{L}\\p{N}])(?:${forms.map((f) => escape(f.text)).join("|")})(?![\\p{L}\\p{N}])`, "giu") : null

const cache = new Map<string, TermMatch[]>()

/** The terms that stand in a text, from left to right. Matches do not overlap. */
export function findTerms(text: string): TermMatch[] {
  if (!pattern) return []
  const known = cache.get(text)
  if (known) return known
  const matches: TermMatch[] = []
  pattern.lastIndex = 0
  for (let found = pattern.exec(text); found; found = pattern.exec(text)) {
    const written = found[0]
    const candidates = formByLower.get(written.replace(/\s+/g, " ").toLowerCase()) ?? []
    // A short form in capitals counts only when the text has the same capitals.
    const form = candidates.find((c) => !c.exactCase || c.text === written)
    if (form?.termId) matches.push({ start: found.index, end: found.index + written.length, termId: form.termId, explained: false })
  }
  // A term with an explanation in brackets right after it is "explained", for example "an API (application programming interface)".
  // It is not explained when the brackets only hold another name of the same term, for example "the LLM gateway (LiteLLM)".
  for (const match of matches) {
    const brackets = /^\s*\(([^)]*)\)/.exec(text.slice(match.end))
    if (!brackets) continue
    const insideStart = match.end + brackets[0].indexOf("(")
    const insideEnd = match.end + brackets[0].length
    const sameTermInside = matches.some((other) => other !== match && other.termId === match.termId && other.start > insideStart && other.end < insideEnd)
    // An abbreviation with its long form in brackets is explained, for example "API (application programming interface)".
    const isAbbreviation = isShortCapitals(text.slice(match.start, match.end))
    const onlyAName = sameTermInside && !isAbbreviation && brackets[1].trim().split(/\s+/).length <= 3
    if (!onlyAName) match.explained = true
  }
  cache.set(text, matches)
  return matches
}
