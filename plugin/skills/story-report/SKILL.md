---
name: story-report
description: Build and maintain a story-based report web application for a project — a think-phase report, a presales proposal, a discovery or architecture report — told as chapters with a client question, a key message and a bridge, plus interactive draw.io diagrams, Mermaid sequence diagrams, a definitions page and an in-page review comment loop, shipped as a static zip. Use it whenever the user wants to turn project findings into a client-facing report site or app, start a new report from the template, plan the chapters of such a report, write or rewrite a chapter, add a diagram or a definition to it, review its layout or its language, fix the review comments left in the page ("fix the open comments", "work through my comments"), or build it for publishing. Reach for it as soon as the working folder holds src/content/story.ts, even when the user never says "story report". Not for a slide deck, a Word document or a one-page static HTML file.
---

# Story report

This skill builds a report as a small web application. The report tells one story to a client in chapters. It is not a document with headings: every chapter answers a question of the client, gives one key message, and ends with a sentence that leads to the next chapter.

The skill has one workflow. It runs from the project rules, through the information architecture and the content, to a comment loop with the reviewer and a final language review. Each step below says which reference file to read. Read a reference when its step starts, not before.

The starter template is in `assets/template/`. The scripts in `scripts/` do the fixed work: `new-report.mjs` copies the template, `layout-shots.mjs` takes the layout screenshots, and `check-language.mjs` runs the mechanical part of the language review. The briefs for the subagents are in `agents/`.

The story report is built on the house style of the `report-house-style` skill, which ships in the same plugin. That skill owns the theme, the fonts, the shared content blocks, the writing rules and the two check scripts. Smaller deliverables of the same project (a one-pager, a status update, a small app) use the same house style, so they look like the report. `new-report.mjs` lays this skill's template over the house-style base, and the two scripts here forward to the house-style versions. When this file names a reference of the house style, find it in the folder `report-house-style/` next to this skill's folder.

## Where you are

Find out first which situation applies. The answer decides where you start.

- **No report yet.** Start at step 1.
- **A report exists** (the folder holds `src/content/story.ts`). Read the project rules (step 1), then go to the step the user asks for.
- **The user asks to fix comments.** Read the project rules (step 1), then go to step 6.

A report made before this skill existed may keep its text inside section components instead of `src/content/chapters/`. Work with the layout it has. Propose the move to block data once, and do it only when the user agrees.

## Step 1. Read the project rules and the sources

The skill holds no rules for any client. Each project brings its own. Read, in this order:

1. The project rules: a `CLAUDE.md` in the report folder and in the folders above it, and any project instructions the session has.
2. `report.config.json`, when it exists.
3. The sources that the project names. A documentation space, a notes vault and a folder of drawings are all optional. Work with what exists.

Then settle the project settings: the language variant, the banned words, the country conventions for examples, the audience, and the source of truth per artifact. Take each one from the project rules when they say it. Ask the user once for the rest, in one batch, with a proposed default for each. Write the answers to `report.config.json`.

Read `references/project-settings.md` for the fields, and `references/sources.md` for what counts as a source. One rule from `sources.md` holds everywhere, so it is repeated here: personal notes are never named as a source. Not on a page, not in a data file and not in a code comment. They may hold the truth, but the report must stand on sources the client can see.

## Step 2. Ask whether a real case exists

A real case is one real thing from the project, for example a real order, a real file or a real package. When it exists, it becomes the thread: every chapter says what happens to that case. This makes an abstract story concrete.

Ask the user whether such a case exists. Do not invent one. A made-up case would sound real and mislead the client.

- **Yes:** fill `report.thread` in `src/content/report.ts`, and give each chapter a `thread` line.
- **No:** leave `report.thread` out. The page then hides every thread box. The story holds together through the question, the key message and the bridge of each chapter.

The data model never requires the thread. Read `references/story-model.md` for the fields.

## Step 3. Set up the application

For a new report:

1. Run `node <skill>/scripts/new-report.mjs <folder>`. Then run `npm install`, and `npx playwright install chromium` once per computer.
2. Apply the brand. Read `references/branding.md` of the house style. In short: all colours and both fonts go into `src/styles/theme.css`, and the logo goes into `src/assets/brand/`. When the `ae-brand-guidelines:ae-brand-core` skill is installed and the report is an AE report, load that skill and take the values from it.
3. Fill `src/content/report.ts`: the client, the report kind, the title and the lead text of the cover.
4. Decide the cover animation with the user. The template has a generic scene. The scene can also be redrawn for the project. Read `references/cover-story.md`.

## Step 4. Information architecture first

Write the whole story into `src/content/story.ts` before any text: the parts, the chapters, the pages below a chapter, the sections, and the sources of every section. Every section gets a `kind`, a `status` of `"empty"` and a `purpose`. The page shows the purpose as a placeholder, so the user can walk through the empty report and judge the story.

Read `references/story-model.md` before you write it. Every choice that the report will make needs a reason somewhere in the structure. A decision chapter without the reasons is a list of claims.

The template ships one example chapter (`src/content/chapters/challenge.ts`) to show every common block. When the new story has no chapter with that id, delete the file and its line in `src/content/chapters/index.ts`. Otherwise the example text shows up as a fake draft.

Then start `npm run dev` and show the user the content map (`#/content-map`, with the working view on). **Wait until the user confirms the structure.** Content written on an unconfirmed structure is often thrown away.

## Who does the work

The steps below hand work to subagents. The reason is separation, not speed: a writer does not see the layout it breaks, and a reviewer that wrote the text reads what it meant, not what it wrote. So two hand-offs always stay separate, also for a one-line change: the layout review (step 6) and the language review (step 8). A small fix in the comment loop (one line, one file) may stay with you. Say so in the report to the user.

When the session cannot start subagents, do the step yourself, follow the same brief, and tell the user which separation was lost.

## Step 5. Content, one chapter at a time

One subagent writes one chapter. Give it `agents/chapter-writer.md` as its brief, the chapter id, the sources of the chapter, and the project settings. Read `references/content-blocks.md` of the house style and `references/content-blocks.md` of this skill yourself, so you can check the result.

- Run chapters in parallel where they do not depend on each other. Two subagents never edit the same file. A chapter's text is in its own file, so this holds by itself, unless two chapters share a custom component or a definition.
- Pick the model per chapter. A narrative or decision chapter needs the strongest model, because it carries the argument. A chapter that turns a source table into a block table needs less.
- Tell the user as soon as a part of the story is done, so the user can start reviewing it while the next part is written.
- Data that is still missing gets a visible placeholder (`{{missing: what}}`). Data that you generated as an example gets `generated: true`. Never present generated data as real.
- Diagrams: read `references/diagrams.md`. Definitions: read `references/definitions.md`.

## Step 6. Layout review after every content change

After every content change, a separate subagent reviews the layout. This step is never skipped, also not for a one-line fix. A small change in a table or a card often breaks a layout at another viewport. The writer does not see that, because it looks at the text.

Give the reviewer `agents/layout-reviewer.md` as its brief. It runs `scripts/layout-shots.mjs`. The script takes real screenshots at 1440x900, 1920x1080, 1280x800 and 390x800, with the working view on and off. It also lists likely problems. The reviewer opens every screenshot of the changed pages, not only the list and not a sample. A problem at one viewport is usually invisible at the others, and the script's checks miss most visual problems. A fix goes into the shared block, so every chapter gets it.

The list "On this page" stands at the right of a chapter page, a sub-page and the definitions page. The list shows the section numbers and marks the current entry with the accent line (the AE orange in the AE brand), a light tint of the accent colour and bold text. The section of a marked sub-part is marked too, without the tint. The component is `src/components/content/page-list.tsx`.

## Step 7. The comment loop

The reviewer leaves comments in the running page. Each comment is a JSON file in `comments/open/`. Read `references/comment-loop.md` and follow it. It covers reading, planning, claiming, fixing, the source check, resolving and reporting. Run as many rounds as the user wants.

The rules that matter most:

- Run the `npm run comments` commands in the reviewer's own folder, through the shell on the reviewer's computer. The development server there writes the comment files. A copy elsewhere is old at once.
- Fix only what the comment asks. Ask when a comment is unclear or asks for content without a source. Do not guess.
- Only the reviewer confirms a comment. Never create or delete a comment. Never write to `comments/archive/`.
- A change to a fact or a choice of the product is synced to every place where the project keeps it. The documentation and the notes are changed directly, and a drawing only after asking. A change of wording is not synced. A place that cannot be reached is named in the resolve note, never skipped in silence. `comment-loop.md` has the rule and the format of the resolve note.

## Step 8. Language review, last

The language review runs after the content and the comments are done. A language review before that is undone by the next fix. Give a subagent `agents/language-reviewer.md` as its brief. It runs `scripts/check-language.mjs` first, then reads every chapter.

It does two things that the writers do not do well on their own:

- It rewrites paragraphs made of many short sentences that read like a bullet list into connected prose. Short sentences with at most two ideas each still hold, but the sentences must lead into each other.
- It puts the key messages for the client in bold, so the eye finds them when it scans. Bold is never decoration. If everything is bold, nothing is.

After the language review, run the layout review once more.

## Build and publish

Run `npm run build`. It fails when comment code or comment data reaches `dist/`. Then zip `dist/`. Read `references/publishing.md` for the hosting rules and for `public/llms.txt`.

Comments on the published report are an optional later phase. They need a data store and two builds. Read `references/published-comments.md` only when the user asks for it.

## Rules that hold in every step

- **The documentation holds the detail. The report holds the summary and the decision.** The documentation never links to the report, because the report is a snapshot and the documentation lives on.
- **Write short, plain sentences, with at most two ideas each**, in the language variant of the project. Do not glue sentences together with a dash or a colon, and connect them with linking words such as "because", "so" and "but". Avoid the banned words of the project. `references/writing.md` of the house style holds the writing rules that every deliverable shares.
- **Never change a drawing of the user without asking.** A draw.io file is the user's work, and a change in it is hard to spot. Ask, or change only the texts the report keeps itself.
- **The report is the only deliverable the client sees.** The client-facing text never refers to anything outside the report: no "according to the source", no Confluence or wiki pages, no notes, no drawings, no interviews, no outside links. The sources belong in the working view. The user names any exception, and it goes into `project.allowedReferences`. See `references/sources.md`.
- **No traces of how the team decided.** Write no "this was decided on", "as agreed", "this choice was confirmed". Such a line records an internal choice the client did not see. Write the decision as a fact of the proposal, with its real reason. See `references/sources.md`.
- **External apps are linked, not embedded**, once the user allows the reference. A clickable prototype, for example, gets a link block.
- **A layout fix goes into the shared block**, not into one chapter. When the shared block comes from the house style, the fix belongs in `report-house-style/assets/base/` as well. Tell the user.
- **Diagram icons are per project.** They go into `src/assets/diagram-icons/`. The template ships none.
