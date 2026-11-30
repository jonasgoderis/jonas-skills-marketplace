# story-report skill: design

## Summary

- `story-report` is a skill that builds a story-based report application for a project: a think phase, a presales or similar.
- The skill has one workflow. It starts with the project rules and the information architecture. Then it writes the content chapter by chapter, runs a layout review and a comment loop, and ends with a language review.
- The skill ships a starter template. The template was made from an existing think-phase report, with all client content removed.
- The marketplace is public. So the template holds no AE logo, no AE image and no platform-internal details. The brand is applied per project through the `ae-brand-core` skill, when that skill is installed.

## Decisions (30 November 2026)

| Question | Decision | Why |
| --- | --- | --- |
| Where does the skill ship? | In this public marketplace. The brand comes from `ae-brand-core` at build time. | A public repo must not carry the AE logo, AE imagery or details of an internal platform. |
| How is the text split from the components? | Typed block data: one `.ts` file per chapter in `src/content/chapters/`. A renderer maps each block to a shared component. A `custom` block points to code in `src/content/custom/`. | TypeScript checks the data. The comment tools find the text in one predictable file. Agents that write or review text never touch layout code. |
| How does the cover animation become reusable? | An animation engine plus a scene. The steps live in `src/content/cover-steps.ts`. Each step names the part that acts. The template ships a generic scene. The skill redraws the scene per project when the user asks. | The engine handles any number of steps. Orange follows the acting part without CSS per step. |
| What is the skill called? | `story-report` | Short, and it names what the skill builds. |
| Are popovers commentable? | Yes. Every information box, diagram panel and definition box is a comment target. | Before this change, a click in a diagram panel passed through, because the comment picker let every `<aside>` element through. |

## What the source repo contains

- **Stack.** React 19, Vite 7, Tailwind 4, shadcn/ui, `@xyflow/react` for the draw.io viewer, `mermaid` for sequence diagrams.
- **Story model.** `src/content/types.ts` has the types `Act`, `Chapter`, `SubPage`, `Section` and `Source`. `src/content/chapters.ts` holds the information architecture.
- **The thread was required.** `Chapter.thread` was a required string, the thread name was a constant, and the cover always showed the thread box.
- **Text lived in about 100 section `.tsx` files.** They used the shared blocks in `src/components/content/index.tsx`.
- **The cover animation was fixed at five steps.** The CSS addressed each step by its index.
- **The draw.io sync script mixed client settings with generic logic.** The `SOURCES` list lived inside the script.
- **The Flow Explorer shares parts.** `ae-theme.css` and `usePlayer.ts` are identical. `nodes.tsx`, `WaypointEdge.tsx` and `drawio-to-flow.mjs` have diverged. The report has the newer version, so the template takes the report's versions.

## Skill structure

```
plugin/skills/story-report/
├── SKILL.md                    the workflow; says when to read each reference
├── agents/                     briefs for the subagents
│   ├── chapter-writer.md
│   ├── layout-reviewer.md
│   ├── comment-fixer.md
│   └── language-reviewer.md
├── references/
│   ├── story-model.md
│   ├── project-settings.md
│   ├── sources.md
│   ├── branding.md             added during the build: theme tokens and brand rules
│   ├── content-blocks.md
│   ├── diagrams.md
│   ├── cover-story.md
│   ├── definitions.md
│   ├── comment-loop.md
│   ├── publishing.md
│   └── published-comments.md   the optional later phase
├── scripts/
│   ├── new-report.mjs          copies the template into a project folder
│   ├── layout-shots.mjs        screenshots at four viewports, working view on and off, plus mechanical checks
│   └── check-language.mjs      banned words, personal-notes sources, placeholders, choppy paragraphs, decorative bold
└── assets/template/            the starter app
```

Trigger tests: eight cases in `plugin/evals/`, with the fixtures `report-project.sh` and `snippets/existing-report.sh`. Four cases must fire the skill. Four are near-misses that must not: a slide deck, a Word document, a draw.io edit and a one-page HTML file.

## Changes to the template, compared with the source repo

- `src/content/chapters.ts` became `src/content/story.ts`. The type `Act` became `Part`.
- Section text moved from `.tsx` files to block data in `src/content/chapters/<id>.ts`. `src/components/content/blocks.tsx` renders it.
- `src/content/report.ts` holds the client, the title, the cover texts and the optional thread.
- `report.config.json` holds the project settings, the reviewer name and the draw.io sources.
- All colours and fonts are in `src/styles/theme.css`, with generic token names (`brand-strong` and similar). The sequence diagram theme reads them at render time.
- The cover animation is split into an engine (`src/components/hero/HeroStory.tsx`), a scene (`Scene.tsx`) and step data (`src/content/cover-steps.ts`).
- Diagram panels and definition boxes are comment targets. The picker no longer lets every `<aside>` through. A comment on a diagram panel points to the drawing and the diagram files.
- The storage keys no longer name the client project.

## Verified

- `npm run build` passes, and `check-dist` finds no comment code in `dist/`.
- `layout-shots.mjs` took 56 screenshots of the template with 0 findings, after removing false alarms.
- In a real browser: a comment on the text of a diagram panel and on a definition box saves with the right anchor and the right source file. A diagram panel reopens by a click on its node.
- `new-report.mjs` and `check-language.mjs` work on a fresh copy.
- `scripts/test.sh` and `quick_validate.py` pass.

## Left out of the template

- The `_backup` folders and the `_layout-review-src*.tar.gz` files.
- The content of `comments/`.
- `flows.json`, the client's diagram icons, `node_modules` and `dist`.
- Every client name, client fact and person name. This includes the name of the report's author.

## Test loop, iteration 1 (30 November 2026)

Three cases, each with and without the skill. Pass rate: 95% with the skill, 75% without.

| Case | With the skill | Without the skill |
| --- | --- | --- |
| New report from the findings | 6 of 7 | 3 of 7 |
| Comment round | 7 of 7 | 7 of 7 |
| Language review | 6 of 6 | 5 of 6 |

- The comment round does not separate the two, because the baseline project came from the template, whose `CLAUDE.md` holds the comment rules.
- Without the skill, the new-report run invented an example order and wrote no key messages or bridges.

Fixes made after the round:

- `SKILL.md` step 4 says to remove the template's example chapter when the chapter ids differ.
- A new section "Who does the work" in `SKILL.md`: the layout review and the language review always stay separate. A one-line comment fix may stay with the lead.
- The layout reviewer opens every screenshot of the changed pages, and reports how many it opened.

The eight trigger cases passed in one run each ($1.67).
