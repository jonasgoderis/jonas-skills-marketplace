# [Product name] – [Report kind]

A web application that tells one story to [client], chapter by chapter.

## How to run it

```
npm install
npm run dev          # the page with live reload, and the comment mode
npm run build        # the static build in dist/, checked for comment code
npm run sync:flows   # read the draw.io files and write src/content/flows/flows.json
npm run comments     # the open review comments (for Claude)
```

## The story

The story has parts, for example Why, What, How and Next. Each part has chapters. Every chapter has the same build-up:

1. The question of the client.
2. The key message: the one sentence to remember.
3. The thread: what happens to the real case in this chapter. Only when the report has a real case.
4. The sections.
5. The bridge: the sentence that leads to the next chapter.

A chapter can have pages below it, for example one page per flow. Such a page is a deep dive next to the main story.

## Where things are

| Path | What it is |
| --- | --- |
| `report.config.json` | The project settings: language, banned words, conventions, audience, sources of truth, reviewer name, draw.io files. |
| `src/content/report.ts` | The client, the title, the lead text of the cover, and the real case (optional). |
| `src/content/story.ts` | The information architecture: parts, chapters, pages, sections and sources. |
| `src/content/chapters/` | The text of each chapter, as blocks. One file per chapter. |
| `src/content/blocks.ts` | The kinds of block and their fields. |
| `src/content/custom/` | Components of this project that the shared blocks cannot express. |
| `src/content/cover-steps.ts` | The steps of the animated story on the cover. |
| `src/content/glossary-terms.ts` | The terms of the definitions page. |
| `src/content/flows/` | The diagrams from draw.io (`flows.json`) and the texts of their information panels. |
| `src/styles/theme.css` | Every colour and both fonts. |
| `src/assets/brand/` | The logo. |
| `src/assets/diagram-icons/` | The icons of the diagrams of this project. |
| `public/llms.txt` | A description of the report for AI agents. |

## Working view

The switch "Working view" at the bottom of the side panel is for the team.
When it is on, every section shows its status and its sources, the content map is available, and the notes of the diagrams show.
Turn it off to see the page as the client sees it.

## Navigation

- The side panel lists the parts, the chapters and the pages below them.
- The bar at the top shows all chapters as one line.
- The left and right arrow keys go to the previous and the next chapter.
- The address of a page is a hash (`#/chapter/<id>`), so the build works as static files.

## Definitions

The page "Definitions" lists the terms in two groups: business words and technical words.
In the text, the first place of a term on a page gets a dotted underline. A hover or a click shows the definition.
A phrase that looks like a term but means something else goes in `NOT_A_TERM` in `src/content/glossary.ts`.

## Diagrams

- **draw.io.** List each draw.io file and its tabs in `report.config.json` under `diagrams.sources`, then run `npm run sync:flows`.
  The options for C4 drawings and process drawings are explained at the top of `scripts/drawio-to-flow.mjs`.
  Copy the icons that the script names as missing into `src/assets/diagram-icons/`.
- **Sequence diagrams** are Mermaid text. The look is set once, in `src/components/sequence/theme.ts`. Keep the lines short.

## Comment mode

The comment mode exists only with `npm run dev`. The published report does not contain it.

- **Turn it on** with the button "Comment mode" in the side panel, or the key `C`. `C` or `Esc` leaves the mode.
- **Give a comment.** Click an element, write the comment, and save with the button or with Ctrl or Cmd + Enter.
  You can comment on text, titles, table cells, cards, figures, diagrams and their parts, information boxes,
  diagram panels and definition boxes.
- **See the comments.** A marker shows next to every commented element while the working view is on.
- **Start a fix round.** Say to Claude: "fix the open comments".
- **Check the fixes.** "Confirm" archives a fixed comment. "Reopen" sends it back with one line that says what is still wrong.

The files are in `comments/`: `open/` for comments that need work or a check, `archive/` for confirmed comments.
