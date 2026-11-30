import type { ComponentType } from "react"

/*
 * Components of this project that the shared blocks cannot express, for example an interactive story map.
 * A section uses one with `{ block: "custom", component: "StoryMap", props: { ... } }`.
 *
 * Rules for a custom component:
 * - Build it from the shared blocks in `src/components/content/` where you can, so it keeps the look of the report.
 * - Keep its text in a data file next to it, not inside the markup.
 * - Mark its outer element with `markBlock(...)` from `src/comments/marks.tsx`, so it can get comments.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const custom: Record<string, ComponentType<any>> = {}
