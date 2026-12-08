---
name: report-house-style
description: Build small deliverables in the same house style as a story report — a one-pager, a memo or advice note, a status or meeting update, a comparison of options, or a small web app with an overview of key figures and key messages plus a few views, such as a filterable list of questions and answers, risks or requirements. Every deliverable opens with a key message, uses the shared theme, fonts and content blocks, passes a language check and a screenshot layout check, and builds to one self-contained HTML file or a static zip for local use or the AE artifacts platform. Use it whenever the user wants a short deliverable that looks consistent with their other reports, asks to "make a one-pager", "write this up as a page", "put the answers in a small site", "a summary page for the client", "same look as the report", or wants an existing page restyled in the house style, even when the skill is never named. Reach for it as soon as the working folder holds src/content/page.ts or src/content/app.ts. Also use it to change the house style itself — the theme, the blocks or the checks that story-report builds on. Not for a report told in chapters (story-report), an ADR (short-adr), a slide deck, or a Word document.
---

# Report house style

This skill makes small deliverables that look and read like a story report. A story report is a large piece of work, told in chapters. Most deliverables are smaller: a one-page advice note, a status update, a comparison, or a small site that lists the answers to a questionnaire. They should still look like they come from the same team, so they share one house style.

The house style has three parts:

- **One look.** All colours and both fonts live in `src/styles/theme.css`, and the content is drawn by shared blocks: prose, key figures, quotes, callouts, tables, cards. The same table looks the same in a one-pager and in a story report.
- **One way of writing.** Every page opens with one key message. Bold marks only what the reader must see. The text is connected prose in plain sentences, and it never points to sources the reader cannot open.
- **The same checks.** A language script and a screenshot script run before anything is handed over.

The house style lives in `assets/base/`. The story-report skill builds on the same base, so a change here reaches new story reports too. The two templates of this skill lay a frame over the base: `assets/page/` for a single page and `assets/app/` for a small app. The scripts in `scripts/` do the fixed work.

## Step 1. Read the project rules

Read the `CLAUDE.md` in the working folder and the folders above it, and any project instructions the session has. Then look for an earlier deliverable of the same project, such as a story report (`src/content/story.ts`) or another page (`src/content/page.ts` or `app.ts`).

When an earlier deliverable exists, reuse its `report.config.json`, its `src/styles/theme.css` and its `src/assets/brand/`. This is the whole point of the skill: the new deliverable then speaks the same language and wears the same brand as the last one. Otherwise settle the settings as `references/writing.md` describes, and ask once for what the rules do not say.

## Step 2. Choose the form

The size and the shape of the content decide the form.

| The content | Form | Why |
| --- | --- | --- |
| One message with a few sections that a reader reads top to bottom: an advice note, a memo, a status or meeting update, a comparison | **page** | One file, read in a few minutes. It goes by mail, on a file share or on the platform, and it prints well. |
| An overview plus several parts the reader moves between, or a list that the reader searches and filters: questions and answers, risks, requirements, findings per topic | **app** | Navigation and filters keep a long list usable. One page would become a wall of text. |
| A story told in chapters, with a client question, a key message and a bridge per chapter, diagrams and a review loop | **story report** | Use the story-report skill. |
| Slides, a Word document, an ADR | another skill | A deck, a `.docx` or `short-adr`. |

When the choice is not obvious, propose one with its reason and let the user decide. The difference matters later, because a page builds to one file and an app to a zip.

## Step 3. Start the deliverable

```
node <skill>/scripts/new-deliverable.mjs page <folder>
node <skill>/scripts/new-deliverable.mjs app <folder>
```

Then run `npm install` in the folder, and `npx playwright install chromium` once per computer.

Apply the brand next. Read `references/branding.md`. When the `ae-brand-guidelines:ae-brand-core` skill is installed and the deliverable is for AE, load that skill and take the values from it. When an earlier deliverable of the project exists, copy its theme instead (step 1).

## Step 4. Agree on the structure first

Before any text, propose the structure in a few lines and wait for the user's agreement. Rewriting a finished page because a section was in the wrong place costs more than a short check.

- **Page:** the title, the lead question, a draft of the key message, and the section titles, each with one line on what it tells.
- **App:** the overview (the key figures and three to five key messages), and each view with its kind. For a collection view, also the item name and the facets the reader filters on. For example, a questionnaire report could have the facets "Asked by" and "Topic".

## Step 5. Write the content

The content goes in one data file: `src/content/page.ts` or `src/content/app.ts`. The comments at the top of each file describe the fields. Read `references/content-blocks.md` for the blocks, and `references/writing.md` for how to write.

- Replace every `[bracket]` placeholder of the template, and delete the example sections and views you do not need.
- Give every section and every item its `sources`. The reader never sees them, but the team checks claims there.
- Mark data that is still missing with `{{missing: what}}`, and data you made up as an example with `generated: true`.
- Write the key message last, when the content is in place.
- A number on the overview of an app can come from the data, for example the number of items in a collection. Then it stays right when an item is added.

When a layout need comes up that the blocks cannot express, use a `custom` block for this project. When the same need will come back in other projects, propose a new block in the base of the house style instead (`references/content-blocks.md`, "Adding a new kind of block").

## Step 6. Check the language and the layout

Run both checks before you hand the deliverable over, also after a small change. A small change in a table often breaks the layout at a width you did not look at.

```
node <skill>/scripts/check-language.mjs <folder>
```

It reports banned words, sources that look like personal notes, missing data, choppy paragraphs, decorative bold, and references to anything outside the deliverable. Fix every banned word and every personal-notes source. Treat the rest as pointers: read each place and decide.

```
npm run build
node <skill>/scripts/layout-shots.mjs --url "file://<folder>/dist/index.html"     # a page
npm run preview   # in a second shell, then:
node <skill>/scripts/layout-shots.mjs --url http://localhost:4173/                 # an app
```

The script takes full-page screenshots at four widths, from a wide desktop to a phone, and lists likely problems in `_layout-shots/report.json`. Open every screenshot, not only the list. Most visual problems are invisible to the script's checks, and a problem at one width is usually invisible at the others.

Fix a layout problem in the shared component, not in the content file, so every deliverable gets the fix. When the fix belongs in the house style itself, say so: the same fix should go into `assets/base/` of this skill.

## Step 7. Build and publish

Read `references/publishing.md`. In short: a page builds to `dist/index.html`, one file that opens anywhere. An app builds to `dist/`, which you zip with `index.html` at the root of the zip. For the AE artifacts platform, hand over to the `create-ae-artifact` skill when it is installed.

## Changing the house style

The base in `assets/base/` is shared with the story-report skill. A change there reaches every new page, app and story report. Existing projects keep their own copy, so they do not change.

- Keep the token names in `theme.css` and the block types in `blocks.ts` stable. Story reports and pages depend on them.
- A block that only one kind of deliverable needs does not go into the base. It goes into that layer's `extra-blocks.ts` and `extra-blocks.tsx` (the story report adds its diagrams this way).
- After a change, start a page, an app and a story report from the templates, build all three, and run the layout check on each.

## Rules that hold in every step

- **The deliverable is the only thing the reader gets.** Its text never refers to sources, notes, drawings, interviews or outside links. The sources stay in the `sources` fields. `references/writing.md` has the detail and the exceptions.
- **The key message comes first**, before any detail, on every page and every view.
- **Colours live in one theme file.** A component or a custom block uses theme tokens, never a colour value.
- **Team notes never reach the reader.** A page and an app show `working-note` blocks in development only.
- **Never present generated data as real.**
