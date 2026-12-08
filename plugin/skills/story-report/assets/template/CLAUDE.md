# Report: rules for Claude

A web application that tells the story of [project] to [client]. See `README.md`.
It was made with the `story-report` skill. Load that skill for any work on the story, the content, the layout or the comments.

## Project settings

The settings live in `report.config.json`: the language variant, the banned words, the country conventions of the examples,
the audience, and the source of truth per artifact. Read that file before writing or changing any text.

## Content rules

- The story is defined in `src/content/story.ts`: parts, chapters, pages below a chapter, sections and sources.
  Change the structure there, not in the pages.
- The text of a chapter is in `src/content/chapters/<chapter id>.ts`, as blocks. Text never goes inside a component.
- The facts about the report as a whole (client, title, the real case) are in `src/content/report.ts`.
- Write short, plain sentences, with at most two ideas each, in the language variant of the project.
  Do not glue sentences together with a dash or a colon. Connect them with linking words such as "because", "so" and "but".
- Never use a banned word from `report.config.json` in the report.
- Every choice in the report has a clear reason, inside the sentence that makes the choice. Do not open sentences or headings with "Why", unless the text answers a real question of the reader.
- The client reads the report. Never write "because the client asks" or "as the client wants": a request is not a reason. Give the real reason.
- Data that is still missing gets a visible placeholder: `{{missing: what}}`. Generated data is labelled as generated (`generated: true`).
- A source is a documentation page, an interview (named by role, never by person), a draw.io file or another project file.
  Personal notes are never named as a source: not on a page, not in a data file and not in a code comment.
- The documentation holds the detail. The report holds the summary and the decision. The documentation never links to the report.
- The report is the only deliverable the client sees. The text the client reads never refers to anything outside the report:
  no "according to the source", no Confluence or wiki pages, no notes, no drawings, no interviews, no outside links.
  The sources belong in the `sources` field and in `working-note` blocks, which only the working view shows.
  The only exceptions are listed in `project.allowedReferences` in `report.config.json`, and only the user adds to that list.
- No traces of how the team decided: no "this was decided on", "as agreed", "this choice was confirmed". Such a line records an internal choice the client did not see. Write the decision as a fact of the proposal, with its real reason.
- External apps, such as a clickable prototype, are linked, not embedded, once the user allows the reference.

## Technique

- React, Vite, Tailwind 4 and shadcn/ui. Add a component with `npx shadcn@latest add <name>`.
- After a `shadcn add`, remove any `:root` or `.dark` colour block from `src/index.css`. All colours and fonts belong in `src/styles/theme.css`.
- The heading font is for h1, h2 and display text only (the key message, quotes, key figures, the bridge, the chapter cards). The body font is for everything else. The accent colour is an accent, not a background.
- Section content uses the shared blocks (`src/components/content/`). A layout fix goes into the shared block, so every chapter gets it.
- The build is a static zip of `dist/`: hash routing, relative paths, no CDN, no cookies, no service worker,
  and browser storage only inside try/catch with a fallback.
- `npm run build` also runs `scripts/check-dist.mjs`. It fails when comment code or comment data reaches `dist/`.

## Way of working

- One subagent writes one chapter.
- After every content change, a separate subagent reviews the layout with real screenshots. This step is never skipped.
- Never change a draw.io drawing of the user without asking. Change only the texts in `src/content/flows/descriptions.ts`, or ask.

## Comment loop

The reviewer leaves comments in the page (`npm run dev`, then the key `C`). Each comment is one JSON file in `comments/open/`.
When the reviewer asks to fix the comments, follow the comment loop of the `story-report` skill (`references/comment-loop.md`).
The rules that always hold:

- Run every `npm run comments` command in the reviewer's own folder. The development server there writes the comment files.
- A comment with replies was answered or reopened. The last reply of the reviewer is the instruction.
- Fix only what the comment asks. Ask with `npm run comments -- ask <id> --note "..."` when a comment is unclear or asks for content without a source.
- Two subagents never edit the same file.
- Only the reviewer confirms a comment. Never create or delete a comment. Never write to `comments/archive/`.
- If you stop before a fix is done, run `npm run comments -- release <id>`.
- A comment that changes a fact or a choice of the product, or that adds information such as a reason or a caveat, is synced to every
  source of truth in `report.config.json` that holds the same fact. Change the documentation pages and the notes directly.
  Ask before you change a drawing. A wording or layout comment changes only the report.
- Every resolve note ends with a line "Source check: nothing to change", "Source check: changed <page, drawing or note>, <what>",
  or "Source check: not done, <place> not reachable, <what must change>".
