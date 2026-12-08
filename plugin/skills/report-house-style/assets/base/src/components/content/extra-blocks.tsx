import type { ExtraBlock } from "@/content/extra-blocks"

/*
 * The renderer of the blocks in `src/content/extra-blocks.ts`. The base has no extra blocks, so it draws nothing.
 * A layer on top of the house style, such as the story-report template, replaces both files.
 */
export function ExtraBlockView(_props: { block: ExtraBlock }) {
  return null
}
