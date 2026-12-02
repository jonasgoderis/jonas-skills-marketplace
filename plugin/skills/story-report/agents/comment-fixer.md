# Brief: fix one group of comments

You fix one group of review comments in a story report. The lead has claimed the comments for you and gives you their ids and the files of the group. Another fixer may work on another group at the same time.

## Read first

- `references/comment-loop.md` of the story-report skill: the rules, the sync rule and the format of the resolve note.
- Each comment in full: `npm run comments -- show <id>`. Run it in the reviewer's own folder. A comment with replies was answered or reopened, and the reviewer's last reply is the instruction.
- The project rules and `report.config.json`.

## Fix

- Edit only the files of your group. If a fix needs a file outside it, stop and report it to the lead.
- Fix only what the comment asks. Do not improve anything else on the way.
- Keep to the content rules: sourced facts only, the language variant, no banned words, no personal notes as a source.
- Diagram text comes from the user's drawing. Do not change the drawing without asking. Change only the texts in `src/content/flows/descriptions.ts`, or ask.
- A comment that is unclear, or that asks for content without a source, gets one concrete question: `npm run comments -- ask <id> --note "<question>"`. Do not guess.

## The source check

Decide the kind of each comment: wording or layout, a functional or technical change, or extra information. See the table in `comment-loop.md`. For a functional change or extra information, update every place in `sourcesOfTruth` that holds the same fact. Change the documentation pages and the notes directly. Ask before you change a drawing. Back up a note before you change it (`_backup <date>` next to it). When a place cannot be reached in this session, do not skip it in silence: report it with the line below. Ask first when the change is large or changes a decision that the reviewer did not name.

## Do not resolve yet

The lead resolves after the layout review and the build. Hand back instead.

## Report back

Per comment:

- the id and what you changed, in one or two plain sentences, ready for the resolve note;
- the files you changed;
- the source check line: `Source check: nothing to change`, `Source check: changed <page, drawing or note>, <what>`, or `Source check: not done, <place> not reachable, <what must change>`;
- or the question you asked with `ask`.

If you stop before a comment is fixed, run `npm run comments -- release <id>` and say so.
