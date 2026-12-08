# Plan: the report-house-style skill

Status: built on the branch `add-report-house-style`, 2026-12-07. Not released yet.

## Goal

Small deliverables should look and read like a story report. Examples are a one-pager, a memo or advice note, a status or meeting update, a comparison, and a small web app such as a report on client answers to a questionnaire. Today the story-report look exists only inside the story-report template, so it cannot be reused without copying it.

The new skill `report-house-style` owns the shared look and the shared writing rules. Story-report builds on it instead of keeping its own copy. As a result, every rule and every component exists in one place.

## Decisions taken by the user (2026-12-07, in the design conversation)

- The skill covers single pages (one-pager, memo, update, comparison) and small multi-view web apps.
- The format follows the size of the content. A small multi-view app is always a small Vite app.
- The new skill owns the house style.
- Story-report depends on the new skill. A dependency between two skills in the same plugin is accepted, because keeping things twice is worse.
- Three parts of the story-report method carry over: one key message with bold text for scanning, the language check script and the screenshot layout check. The in-page comment loop does not carry over.
- The output opens locally and meets the rules of the AE artifacts platform.
- The default brand is neutral. The AE values come from `ae-brand-guidelines:ae-brand-core` when that skill is installed and the deliverable is for AE.
- There is no import script for a specific data source. The Q&A report was only an example.
- The name is `report-house-style`.

## Proposed: one component set, two outputs

The blocks of story-report are React components styled with Tailwind (`src/components/content/`). A single page written as plain HTML would need the same styles written a second time in plain CSS. That is exactly the duplication the user wants to avoid.

So the proposal is that a single page is also built with Vite, and the build inlines everything into one HTML file (the `vite-plugin-singlefile` package). The reader still gets one self-contained file. The cost is an `npm install` for the author, which can be shared across deliverables in one folder.

The user agreed to this on 2026-12-07, in the design conversation.

## Layers

### report-house-style (the base layer)

| Part | Content | Comes from |
| --- | --- | --- |
| `assets/base/` | `theme.css` with all tokens and both fonts, the logo slot, the content blocks (`blocks.ts`, `components/content/`), the "On this page" list, the shadcn UI parts, `lib/utils.ts` and the bundled fallback fonts | moved from `story-report/assets/template/` |
| `assets/page/` | The frame of a single page: header with title, date and key message, the sections, a footer. Builds to one HTML file. | new |
| `assets/app/` | The frame of a small multi-view app: a cover with key figures and key messages, list views with filter and search, a detail view, hash routes. Ships as a zip with `index.html` at its root. | new, based on the story-report cover and router |
| `scripts/new-deliverable.mjs` | Copies the base plus `page` or `app` into a folder. | new, based on `new-report.mjs` |
| `scripts/check-language.mjs` | The language check. Story-specific checks run only when the project has a `story.ts`. | moved from story-report |
| `scripts/layout-shots.mjs` | The screenshot check. It reads the routes from the project instead of knowing the story structure. | moved from story-report |
| `references/branding.md` | The brand rules. | moved from story-report |
| `references/content-blocks.md` | The blocks and the inline markup. | moved from story-report |
| `references/writing.md` | Key message first, bold only for what a reader must see, connected prose, no references outside the deliverable. | collected from story-report `SKILL.md` and `sources.md` |
| `references/publishing.md` | Local use and the AE artifacts platform, with the hand-over to `create-ae-artifact`. | based on story-report `publishing.md` |

### story-report (on top)

Story-report keeps what only a story needs: the story model, chapters with a question, key message and bridge, the cover animation, the draw.io and Mermaid diagrams, the definitions page, the comment loop and the subagent briefs.

`new-report.mjs` first copies `report-house-style/assets/base/`, then lays the story-report template over it. It looks for the base at `${CLAUDE_PLUGIN_ROOT}/skills/report-house-style`, and next to its own skill folder when that variable is unset. When the base is missing, it stops and says that story-report needs report-house-style from the same plugin.

The story-report `SKILL.md` points to the house-style references for branding, blocks, language and layout instead of repeating them.

## Existing reports

A report made before this change keeps its own copy of the theme and the blocks, so nothing breaks. An update script that pulls a newer base into an existing report is an open point, not part of the first version.

## Tests

- `scripts/test.sh` must pass, including the frontmatter check of the new skill.
- Trigger cases in `plugin/evals/` with near-misses in both directions. For example, "start a think-phase report for this client" goes to story-report. "Make a one-pager of these interview answers" and "build a small site that lists the client's answers" go to report-house-style. "Write an ADR" goes to short-adr.
- Build one example of each output (page and app), and one new story report, to show that the shared base works for both.
- Run the layout screenshots on all three.

## Release

A minor version through `/release-version`, because story-report changes how it builds a new report.

## Open points

1. Decide later whether existing reports get an update script.
2. A single page is about 720 KB, because every subset of both fonts is inlined. Loading only the Latin subsets would make it smaller. Not done, because it would break text in other scripts.
3. No behavioural eval case exists yet for report-house-style.

## Result

What was built differs from the layer table above in a few places. Each change kept something from existing twice.

### Seams between the base and a layer

The story-report blocks imported the glossary, the diagrams and the comment code. So the base could not simply take them over. Four small seams fix that. In each one the base ships an empty version and story-report replaces the file:

| Seam | Base | Story report |
| --- | --- | --- |
| `src/content/extra-blocks.ts` and `src/components/content/extra-blocks.tsx` | no extra blocks | the `diagram` and `sequence` blocks |
| `src/components/content/terms.tsx` | leaves the text as it is | marks glossary terms with a definition box |
| `src/styles/extra.css` | empty | the diagram viewer, the side panel and the cover animation |
| `src/main.tsx` | loads `src/comments/dev.ts` only when that file exists | ships that file |

`src/comments/marks.tsx` moved to the base unchanged. It adds nothing outside development, so a page or an app can carry it.

### Shared frame components

The eyebrow line, the title, the lead, the key message box and the numbered section heading are now components in `src/components/frame.tsx`. The story chapter page, the single page and the app all use them. `src/components/sections-page.tsx` holds the article with numbered sections and the list "On this page", shared by the page and the sections view of the app.

### Layers and package.json

`report-house-style/scripts/lib/layers.mjs` copies the layers. It merges the `scripts`, `dependencies` and `devDependencies` of each layer's `package.json`, so story-report's template lists only what it adds. `new-report.mjs` of story-report imports it. The two check scripts moved to report-house-style, and story-report keeps two small scripts that forward to them, so the existing briefs keep working.

### A fault found on the way

The working view defaulted to "on" when no provider stood around the page. A page or an app without a switch would have shown `working-note` blocks to the client. `WorkingViewProvider` now takes `enabled`, and the page and the app pass `enabled={import.meta.env.DEV}`. The built file never shows team notes. Story reports keep their switch.

### Checks

- A story report built from the new template, compared with one built from the old template before the change: the same files plus the seam files, and a passing build with `check-dist`. The compiled CSS has five extra utility rules (from the shared sections page that Tailwind also scans) and no changed or missing rule. A screenshot of the example chapter shows the same page.
- A page and an app built from their templates. Both pass the type check and the build. The page is one 721 KB HTML file that works from `file://`.
- Layout screenshots at 1440x900 and 390x800 of the page, the overview, the sections view and the collection view. The script found one problem (12 px between the key message cards), which was fixed.
- A Playwright test of the collection view: a link to one item opens it, the search and a filter narrow the list, and a link to a section scrolls to it.
- `scripts/test.sh` passes.

### The trigger of story-report

Story-report's description used to trigger on `src/content/story.ts` or `report.config.json`. The house-style base also ships a `report.config.json`, so a folder with a page or an app matched the story-report trigger too. The description now names `story.ts` only, because only a story report has that file. The trigger case `edit-existing-page` asks for a change in a folder with `page.ts` and `report.config.json`, and checks that only report-house-style fires. On 2026-12-08 all four house-style cases and all eight story-report cases passed in three runs each.

