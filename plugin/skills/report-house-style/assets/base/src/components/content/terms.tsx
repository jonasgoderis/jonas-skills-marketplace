import type { ReactNode } from "react"

/*
 * Marked terms with a definition box. The base has no definitions, so both helpers leave the text as it is.
 *
 * The shared blocks call `withTerms` on their text, and a section stands inside a `TermScope`.
 * A layer with a definitions page (the story report) replaces this file with one that marks the terms of its glossary.
 */

export function TermScope({ children }: { children: ReactNode }) {
  return <>{children}</>
}

export function withTerms(node: ReactNode): ReactNode {
  return node
}
