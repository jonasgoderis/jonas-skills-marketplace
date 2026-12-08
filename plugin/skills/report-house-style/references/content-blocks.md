# Content blocks

The content of every deliverable in the house style is data, not markup. A section is a list of blocks. The renderer (`src/components/content/blocks.tsx`) turns each block into a shared component (`src/components/content/index.tsx`). The types are in `src/content/blocks.ts`, and that file is the reference for the exact fields.

Why data and not markup: every page gets the same look, and a layout fix in one shared block reaches every page. A writer or a reviewer edits text without touching layout code. It also makes the deliverables of one project consistent with each other, because a one-pager and a story report draw the same table with the same component.

## Where the blocks go

| Deliverable | File | Shape |
| --- | --- | --- |
| Single page | `src/content/page.ts` | `page.sections[].blocks` |
| Small app, sections view | `src/content/app.ts` | `view.sections[].blocks` |
| Small app, collection view | `src/content/app.ts` | `view.items[].blocks`, the detail of one item |
| Story report | `src/content/chapters/<chapter id>.ts` | see the story-report skill |

```ts
{
  id: "situation",
  title: "Where we stand",
  blocks: [
    { block: "prose", items: ["First paragraph.", { heading: "A sub-heading" }, { list: ["One", "Two"] }] },
    { block: "quote", quote: "We wait more than we work.", role: "Planner, user interview" },
  ],
  sources: ["Interview with the planner, 3 December 2026"],
}
```

The `sources` field is for the team. The page never shows it. Fill it anyway, because it is how the next person checks a fact.

## Inline markup in text

| Markup | Result | Use it for |
| --- | --- | --- |
| `**words**` | bold | A key message the reader must see when scanning. Never for decoration. |
| `[label](#/questions)` | a link | A link inside an app or a story report starts with `#/`. Inside a single page it is `#<section id>`. Any other link opens in a new tab. |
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
| `link-cards` | Cards that open another page or view. | For an overview with a card per view or sub-page. |
| `image` | A static picture. | In an app or a story report: put the file in `public/images/` and write `src: "images/<file>"`. In a single page: put the file in `src/assets/`, import it at the top of `page.ts` (`import chart from "../assets/chart.png"`) and write `src: chart`. Only an imported file ends up inside the single HTML file. |
| `placeholder` | A diagram or image that is not ready. | `text` is for every reader. `note` shows in the working view only. |
| `working-note` | Something the team must still complete. | It shows in the working view only. A page or an app has the working view in development only, so the built file never shows it. |
| `group` | A sub-heading with the blocks that belong to it. | It shows in "On this page". |
| `custom` | Code that the blocks cannot express. | See below. |

`figures`, `table` and `grouped-table` take `generated: true`. The page then labels the data as example data. Use it for every number you made up to show a format.

## Custom components

Some content needs code: a cost model with sliders, a timeline, a small chart. Put the component in `src/content/custom/`, register it in `src/content/custom/index.ts`, and use `{ block: "custom", component: "CostModel", props: { … } }`.

- Build it from the shared blocks where you can, so it keeps the house style. Use the theme tokens (`text-brand-strong`, `bg-card`, `border`) and never a colour value.
- Keep its text in a data file next to it, not inside the markup.
- In a story report, also add the comment marks. The story-report skill describes them.

## Adding a new kind of block

When the same custom component is needed in two projects, it is a block. There are two places for it:

- A block that any deliverable can use goes into the base of the house style: a type in `src/content/blocks.ts`, a shared component in `src/components/content/index.tsx`, and one case in the renderer `blocks.tsx`.
- A block that only one kind of deliverable needs, such as the diagrams of a story report, goes into the two extension files of that layer: `src/content/extra-blocks.ts` for the type and `src/components/content/extra-blocks.tsx` for the drawing. The base leaves both empty.

Tell the user in both cases, because the change belongs in the skill's template as well, not only in this project.

## Layout rules for the blocks

- A section stacks its blocks with the shared spacing of `Stack`. Do not add margins between blocks in a content file.
- Running text keeps a line length of about 75 characters (`max-w-[46rem]`). A block that needs more width (a diagram) uses `Wide`.
- A layout fix goes into the shared component, so every page gets it. A fix in one page only makes that page different.
