# The story model

The structure of the report lives in `src/content/story.ts`. The types are in `src/content/types.ts`. The facts about the report as a whole are in `src/content/report.ts`. The text of each chapter is in `src/content/chapters/<chapter id>.ts`, and `content-blocks.md` describes it.

## Parts

A part groups chapters into one movement of the story. A common set is Why, What, How and Next. Each part has a `summary`: one line that says what this part of the story does. The cover shows the parts with their chapters.

Choose the parts from the story, not from a template. A presales report may need Why, What, Proof and Offer. Keep the number small. Four is usual, and more than five makes the cover crowded.

## Chapters

| Field | What it holds |
| --- | --- |
| `id` | Lower case with hyphens. It is used in the address (`#/chapter/<id>`) and as the name of the text file. |
| `number` | The position in the story, from 1. |
| `navTitle`, `title` | A short title for the navigation, and the title of the page. |
| `question` | The question of the client that this chapter answers, in the client's words. |
| `keyMessage` | The one sentence the reader must remember. The chapter text file may set it too, and then that one wins. |
| `thread` | Optional. What happens to the real case in this chapter. See "The thread". |
| `bridge` | The sentence that leads to the next chapter. The last chapter has an empty bridge. |
| `audience` | Who needs this chapter most, by role. It shows in the working view. |
| `sections` | The sections, in reading order. |
| `pages`, `pagesLabel` | Optional pages below the chapter, and what one of them is called ("Flow", "Option", …). |

Write the questions first. If you cannot write a question that the client would really ask, the chapter has no reason to exist.

The bridges make the chapters one story. Read the bridges in a row: they should tell the story on their own.

## Sections

| Field | What it holds |
| --- | --- |
| `id`, `title` | The id is unique inside its chapter or page. Never use the id `page`: the address reserves it. |
| `kind` | `narrative`, `figures`, `diagram`, `sequence`, `interactive`, `table`, `decision` or `link`. It names the main form of the section. The working view and the content map show it. |
| `purpose` | What this section must tell the reader. The page shows it while the section has no text. |
| `status` | `empty`, `draft` or `ready`. The text file overrides it with its own status, so `story.ts` usually keeps `empty`. |
| `sources` | Where the material comes from. See `sources.md`. An empty list shows a red "No source yet" line in the working view. |

A `decision` section holds the options, the recommendation and the reasons. Every choice in the report has a clear reason. The reader of a think-phase or presales report is asked to trust a direction. The reasons are what they check.

Put the reason inside the sentence that makes the choice: "We start with the intake, because 70% of the errors start there." A sentence or heading that opens with "Why" reads like a form to fill in. Use it only when the text really answers a question the reader asks.

The client reads the report. So never name the client as the reason for a choice ("because the client asks", "as the client wants"). A request is not a reason. Give the reason the client would give.

## Pages below a chapter

A chapter can have pages below it, for example one page per flow under "How it works". Such a page is a deep dive next to the main story. The main story must still read well without it.

A page has an `id`, a `navTitle`, a `title`, a `question`, an optional `thread`, the names of its diagrams, and its own sections. The helper `diagramPage()` in `story.ts` makes a page with three standard sections: what the flow does, its architecture and its sequence.

The address of a page is `#/chapter/<chapter>/page/<page>`. The side panel lists the pages under their chapter. On a page, the arrow keys move between the pages of the chapter. Before the first page comes the chapter itself, and after the last page comes the next chapter.

## The thread

The thread is a real case that runs through every chapter: one real order, one real file, one real package. It is optional.

- When it exists, `report.thread` names it and gives the box on the cover. Each chapter's `thread` says in one or two sentences what happens to the case there. A page below a chapter gets a `thread` only when there is something concrete to say.
- When it does not exist, leave `report.thread` out. Then no thread box shows anywhere, even when a chapter still has a `thread` line.
- Never invent a case. Ask the user (step 2 of the workflow).

## The working view

The switch "Working view" in the side panel is for the team. With it on, each section shows its status and its sources, the content map is available, the team notes of the diagrams show, and `working-note` blocks show. With it off, the reader sees the client view. Review both views. Anything the client must not see belongs in the working view only.
