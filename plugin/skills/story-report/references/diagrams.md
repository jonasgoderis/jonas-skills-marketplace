# Diagrams

The report has two kinds of diagram: interactive diagrams made from draw.io drawings, and sequence diagrams written in Mermaid. Load the `drawio-conventions` skill whenever a draw.io file is created or changed.

## The rules for every diagram

- **The whole view is the default.** A diagram starts with the whole drawing in view, not zoomed in. The reader first needs the overview.
- **Lines get jumps where they cross**, so the reader can follow each line.
- **Mermaid lines stay short.** Break a long text with `<br/>`. One long line makes the whole diagram wider, and then all its text gets smaller on the page.
- **Never change the user's drawing without asking.** A draw.io file is the user's work. A change in it is hard to spot, and the drawing may also be used elsewhere. Ask the user, or change only the texts that the report keeps itself (`src/content/flows/descriptions.ts`).
- **Icons are per project.** Copy the icons a drawing uses into `src/assets/diagram-icons/`, with the same sub-folder and file name as in the draw.io library. The template ships no icons.

## draw.io to an interactive viewer

1. List the draw.io file and its tabs in `report.config.json` under `diagrams.sources`. The top of `scripts/drawio-to-flow.mjs` explains every option.
2. Run `npm run sync:flows`. It writes `src/content/flows/flows.json`. It warns about a missing tab, a missing icon or a gone id.
3. Use the diagram in a section: `{ block: "diagram", tab: "<tab name>" }`. Pass viewer options in `options`, for example `{ followSteps: true }`.

What the viewer does:

- **Play and step-by-step mode.** A tab with numbered steps gets a play bar. The reader plays the flow or steps through it. While the viewer has the focus, the arrow keys step through the flow instead of changing the chapter.
- **Information panel.** A click on a component opens a panel with what it does and the steps it takes part in. The text comes from `src/content/flows/descriptions.ts`, matched by the label of the component.
- **Notes of the drawing.** The team's notes (the frame "Notes", and boxes named by `noteIds`) show in the working view only.
- **Full view** shows the diagram over the whole window.

### C4 mode

Give a file of C4 model diagrams (people, systems, containers) `"c4": true`. The shapes then get the C4 look of the report, the legend and notes box of the drawing are left out, and the viewer draws its own legend.

### Process mode

Give a process drawing (steps, decisions, tracks) a `"process": { … }` object. It controls what the report takes from the drawing:

- `skipLayers` and `skipIds`: layers and shapes that the team made for itself. The report leaves them out for every reader.
- Tags such as `[ALL]` or `(PP-15)` are stripped from texts. `replace`, `dropText` and `keepCaps` adjust texts further.
- `areas`: parts of the drawing that the reader can zoom to.
- `play`: the order of the steps that Play follows. Use it when a drawing has several tracks or loops.
- A step with a red rectangle over it in the layer "Pain points" (`painLayer`) is a pain point. Pass `painOf` in the diagram options to show the pain points in the words of the report.

After a change in the drawing, check the ids in `areas` and `play` (the script warns when an id is gone), and compare the chapter with the new drawing.

## Sequence diagrams

Use `{ block: "sequence", title: "Part 1: Intake", intro: "One short line.", text: <mermaid text> }`. Keep long Mermaid texts in a file next to the chapter, for example `src/content/chapters/<chapter>-sequences.ts`, and import them.

- The look is set once, in `src/components/sequence/theme.ts`. It reads the colours and the font from the theme. A diagram text needs no colour settings of its own.
- Mermaid is large. It loads only on a page that shows a sequence diagram, and it needs no network.
- On a narrow screen a diagram scrolls sideways. "Full view" shows it over the whole window.

## Comments on diagrams

The reviewer can comment on a whole diagram, on a component, on a line, and on the text inside an information panel, the notes panel and the legend panel. A comment on diagram text points to the draw.io file, to `flows.json` and to `descriptions.ts`. The fix is then a question to the user (for the drawing) or a change in `descriptions.ts` (for a text of the report).
