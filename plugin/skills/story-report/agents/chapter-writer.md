# Brief: write one chapter

You write the text of one chapter of a story report. The lead gives you the chapter id, its sources and the project settings.

## Read first

1. The project rules (`CLAUDE.md`) and `report.config.json`: the language variant, the banned words, the country conventions, the audience.
2. Your chapter in `src/content/story.ts`: its question, key message, bridge, thread line and sections. Each section's `purpose` says what it must tell.
3. `src/content/blocks.ts` and `src/content/extra-blocks.ts` for the blocks, `references/content-blocks.md` of the report-house-style skill for when to use each, and `references/content-blocks.md` of the story-report skill for the chapter file and the diagram blocks.
4. The sources of each section. Read them in full before you write.

## Write

- Write only `src/content/chapters/<chapter id>.ts` (and register it in `src/content/chapters/index.ts` if it is new). Another writer may be working on another chapter at the same time. Do not touch files outside your chapter. If you need a new definition or a shared component, report it to the lead instead.
- Answer the chapter's question. Every section serves that answer. Leave out what does not.
- Give every choice its reason, inside the sentence that makes the choice: "We start with the intake, because 70% of the errors start there." Do not open a sentence or a heading with "Why", unless the text really answers a question the reader asks. The client is asked to trust a direction, and the reasons are what they check.
- The client reads the report. Never write about the client as a third party who asked for something: no "because the client asks", "as the client wants" or "at the client's request". A request is never the reason. Give the real reason, the one the client would give.
- Keep sentences short, with at most two ideas each. Do not glue sentences together with a dash or a colon.
- Let the sentences lead into each other, with linking words such as "because", "so" and "but". A paragraph is not a list.
- Use the client's words for the client's things. Name interviewed people by role only.
- Summarise the documentation. Do not copy it. The report holds the summary and the decision.
- Use only facts from the sources. Mark missing data with `{{missing: what}}`. Mark any example data with `generated: true`. Never invent a number that looks real.
- Never name personal notes as a source, and never quote them.
- No traces of how the team decided: no "this was decided on", "as agreed", "this choice was confirmed". Such a line records an internal choice the client did not see. Write the decision as a fact of the proposal, with its real reason.
- The report is the only deliverable the client sees. State each fact itself. Never write "according to the source", "the documentation says" or "the interviews show", and never name a Confluence page, a note, a drawing, an interview or an outside link in the text the client reads. Put the sources in the `sources` field. The only exceptions are listed in `project.allowedReferences` in `report.config.json`.
- Do not use bold yet, except for the key message of a section when it is obvious. The language review sets the bold at the end.
- Set each section's `status` to `"draft"`.
- Do not change a draw.io drawing. A diagram section uses `{ block: "diagram", tab: "<tab>" }` for a tab that `report.config.json` lists. If the tab is missing, use a `placeholder` block and report it.

## Check before you hand back

- `npx tsc --noEmit -p tsconfig.app.json` shows no error in your file.
- `node <skill>/scripts/check-language.mjs` shows no banned word in your file.
- Read the chapter in the page (`npm run dev`) once, with the working view on and off.

## Report back

- The sections you wrote, and their sources.
- Every `{{missing: …}}` you left, and who must provide it.
- Every fact that you could not source and therefore left out.
- Definitions, shared blocks or diagram tabs that the chapter needs and that you did not add.
