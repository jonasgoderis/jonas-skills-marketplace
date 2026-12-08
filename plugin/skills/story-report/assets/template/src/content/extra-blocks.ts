/*
 * The blocks that the story report adds to the house style: the interactive draw.io diagram and the Mermaid sequence diagram.
 * `src/components/content/extra-blocks.tsx` draws them. The other blocks are in `blocks.ts`, which comes from the report-house-style skill.
 */
export type ExtraBlock =
  /** An interactive diagram from draw.io, by the name of its tab. Run "npm run sync:flows" first. */
  | { block: "diagram"; tab: string; options?: Record<string, unknown> }
  /** A Mermaid sequence diagram. Keep the lines short and break them with <br/>. */
  | { block: "sequence"; title: string; intro?: string; text: string }
