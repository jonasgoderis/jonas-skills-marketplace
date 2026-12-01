# Content blocks

The text of a chapter lives in `src/content/chapters/<chapter id>.ts` as data. Each section is a list of blocks. The renderer (`src/components/content/blocks.tsx`) turns each block into a shared component (`src/components/content/index.tsx`). The types are in `src/content/blocks.ts`. That file is the reference for the exact fields.

Why data and not markup: every chapter gets the same look, a layout fix in one shared block reaches every chapter, and a writer or a reviewer edits text without touching layout code. The comment tools also find the text of a comment in one predictable file.

## A chapter file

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

## Inline markup in text

| Markup | Result | Use it for |
| --- | --- | --- |
| `**words**` | bold | A key message the reader must see when scanning. Never for decoration. |
| `[label](#/chapter/decision)` | a link | A link inside the report starts with `#/`. Any other link opens in a new tab. |
| `{{missing: what}}` | a dashed "To be confirmed: what" | Data that still has to come, for example a figure the client sends. |

## The blocks

| Block | Use it for | Notes |
| --- | --- | --- |
| `prose` | Running text. | Items are paragraphs, `{ heading }` sub-headings, or `{ list, ordered? }`. A sub-heading shows in "On this page". |
| `figures` | Two to four large numbers. | Each has `value`, `label`, an optional `source`. More than four becomes rows of three. |
| `quote`, `quotes` | The voice of the client. | `role`, never a name. `quotes` puts two or three side by side. |
| `callout` | The main point (`tone: "accent"`) or extra information (`"neutral"`). | One accent callout per section at most. |
| `table` | A comparison or a list with columns. | The first cell of a row is its title. Give `minWidth` to a table with four or more text columns, so it scrolls on a phone instead of squeezing. `widths` aligns tables that stand below each other. |
| `grouped-table` | Rows that belong to groups. | It becomes a list per group on a phone. |
| `cards` | One card per role, option or pain. | Two or three columns. |
| `link-cards` | Cards that open another page of the report. | For an overview with a card per sub-page. |
| `image` | A static picture. | Put the file in `public/images/` and write `src: "images/<file>"`. |
| `placeholder` | A diagram or image that is not ready. | `text` is for every reader. `note` shows in the working view only. |
| `working-note` | Something the team must still complete. | It shows in the working view only. The reviewer can comment on it, like on any other block. |
| `group` | A sub-heading with the blocks that belong to it. | It shows in "On this page". |
| `diagram` | An interactive draw.io diagram. | `tab` is the name of the draw.io tab. See `diagrams.md`. |
| `sequence` | A Mermaid sequence diagram. | See `diagrams.md`. |
| `custom` | Code that the blocks cannot express. | See below. |

`figures`, `table` and `grouped-table` take `generated: true`. The page then labels the data as example data. Use it for every number you made up to show a format.

## Custom components

Some content needs code: an interactive story map, a cost model with sliders, a data model diagram. Put the component in `src/content/custom/`, register it in `src/content/custom/index.ts`, and use `{ block: "custom", component: "StoryMap", props: { … } }`.

- Build it from the shared blocks where you can, so it keeps the look of the report.
- Keep its text in a data file next to it, not inside the markup.
- Mark its outer element with `markBlock("<kind>")` from `src/comments/marks.tsx`, so the reviewer can comment on it. Mark an information box or a popover it opens with `markOverlay(key, scope.sectionId)`, and the element that opens it with `markOpens(key)`. Without these marks, the text inside cannot get comments.

## Adding a new kind of block

When the same custom component is needed in two projects, it is a block. Add a type in `blocks.ts`, a shared component in `index.tsx` with `markBlock`, and one case in the renderer. Then tell the user, because the change belongs in the template of the skill as well.

## Layout rules for the blocks

- A section stacks its blocks with the shared spacing of `Stack`. Do not add margins between blocks in a chapter file.
- Running text keeps a line length of about 75 characters (`max-w-[46rem]`). A block that needs more width (a diagram) uses `Wide`.
- A layout fix goes into the shared component, so every chapter gets it. A fix in one chapter only makes that chapter different.
