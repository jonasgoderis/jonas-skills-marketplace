# Content blocks in a story report

The blocks themselves belong to the house style, which the story report shares with every smaller deliverable. Read `references/content-blocks.md` of the report-house-style skill (the folder `report-house-style/` next to this skill's folder) for the inline markup, the blocks, custom components and the layout rules. This file adds what only a story report has: chapter files, the two diagram blocks and the comment marks.

## A chapter file

The text of a chapter lives in `src/content/chapters/<chapter id>.ts` as data.

```ts
import type { ChapterText } from "../blocks"

export const challenge: ChapterText = {
  keyMessage: "An order takes three weeks, and two of them are waiting.",
  sections: {
    context: {
      status: "draft",
      blocks: [
        { block: "prose", items: ["First paragraph.", { heading: "A sub-heading" }, { list: ["One", "Two"] }] },
        { block: "quote", quote: "We wait more than we work.", role: "Planner, user interview" },
      ],
    },
  },
  pages: { "order-flow": { keyMessage: "…", sections: { what: { status: "draft", blocks: [] } } } },
}
```

Register a new chapter file in `src/content/chapters/index.ts`. The key of `sections` is the section id from `story.ts`. A section without an entry keeps its placeholder. Set `status` to `"draft"` while the text is unchecked, and to `"ready"` when the user agrees.

A link inside the report starts with `#/`, for example `[the decision](#/chapter/decision)`.

## The diagram blocks

The story report adds two blocks to the house style. Their types are in `src/content/extra-blocks.ts`, and `src/components/content/extra-blocks.tsx` draws them.

| Block | Use it for | Notes |
| --- | --- | --- |
| `diagram` | An interactive draw.io diagram. | `tab` is the name of the draw.io tab. See `diagrams.md`. |
| `sequence` | A Mermaid sequence diagram. | See `diagrams.md`. |

A new block that only a story report needs goes into these two files as well. A block that any deliverable can use goes into the base of the house style instead.

## Comment marks in a custom component

A custom component (`src/content/custom/`) needs the comment marks, so the reviewer can comment on it. Mark its outer element with `markBlock("<kind>")` from `src/comments/marks.tsx`. Mark an information box or a popover it opens with `markOverlay(key, scope.sectionId)`, and the element that opens it with `markOpens(key)`. Without these marks, the text inside cannot get comments.
