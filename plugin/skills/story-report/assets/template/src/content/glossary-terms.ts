import type { GlossaryTerm } from "./glossary-types"

/*
 * The terms of the definitions page.
 *
 * How to add a term:
 * 1. Copy one entry in the right group below ("business" or "technical").
 * 2. Give it a new `id`. Use lower case and hyphens, for example "site-visit". Every id is used once.
 * 3. Write the `term` as the reader should see it.
 * 4. Write the `definition` in one or two plain sentences. Start with what the thing is.
 * 5. List in `also` the other forms that appear in the text, for example the plural or the short form.
 *    The report uses these forms to find the term in a paragraph.
 * 6. Add a `source` when the definition comes from the client or from a project page. A general technical term needs no source.
 *
 * How to change a term: change the `definition` here. The definitions page and the texts follow.
 *
 * Rules:
 * - A word of the client's business gets the meaning that the client gives it. Take it from an interview or from a project page.
 * - A source is a documentation page, an interview (named by role), a draw.io file or another project file.
 * - No names of people.
 * - A phrase that looks like a term but is not one goes in NOT_A_TERM in `glossary.ts`.
 */
export const glossaryTerms: GlossaryTerm[] = [
  // ---------------------------------------------------------------------------------------------
  // Business: words of the client's business. Replace this example.
  // ---------------------------------------------------------------------------------------------
  {
    id: "example-business-term",
    term: "[Business term]",
    also: ["[plural or short form]"],
    group: "business",
    definition: "[What the thing is, in one plain sentence. Then what it means for this project.]",
    source: { where: "interview", name: "[Role of the interviewed person]" },
  },

  // ---------------------------------------------------------------------------------------------
  // Technical: words of software, infrastructure and AI.
  // ---------------------------------------------------------------------------------------------
  {
    id: "api",
    term: "API",
    also: ["APIs", "application programming interface"],
    group: "technical",
    definition: "A fixed way for one program to ask another program for data or for an action. The two programs agree on the questions and the answers.",
  },
]
