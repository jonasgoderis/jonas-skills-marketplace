# The comment loop

The reviewer reads the report in the running page (`npm run dev`), turns on the comment mode (key `C`) and clicks any element to comment on it. Each comment is one JSON file in `comments/open/`. The fields are described in `src/comments/types.ts`. Claude fixes the comments and writes a note on each one. The reviewer sees the note in the page within a second, then confirms or reopens.

## Where to run the commands

Run every `npm run comments` command **in the reviewer's own folder, through the shell on the reviewer's computer**. The development server there writes the comment files. A copy of the folder elsewhere (a cloud session, a clone) is old at once, and its changes never reach the page. The script needs only Node.

## The commands

| Command | What it does |
| --- | --- |
| `npm run comments` | Lists the comments that need work, grouped by source file. `--all` shows every status. `--json` gives JSON. |
| `npm run comments -- show <id>` | Shows one comment in full, with its replies. |
| `npm run comments -- plan` | Proposes work groups. No two groups share a source file. |
| `npm run comments -- claim <ids> --by "<name>"` | Marks comments as in work. All or none. The reviewer cannot edit a claimed comment. |
| `npm run comments -- resolve <id> --note "…" --files a,b` | Sets "resolved" with a note, and removes the claim. |
| `npm run comments -- ask <id> --note "…"` | Sets "needs input" with one question, and removes the claim. |
| `npm run comments -- release <ids>` | Removes a claim without a change of status. |

The script never creates, confirms, archives or deletes a comment. Those actions belong to the reviewer.

## The round, step by step

1. **Read.** Run `npm run comments`. A comment with replies was answered or reopened. Read it with `show`. **The reviewer's last reply is the instruction.**
2. **Plan.** Run `npm run comments -- plan`. It groups comments by source file. Comments on diagram text form their own group, because that text comes from a drawing. Comments without a source file form the group "to locate": find the element by its route and its text, then check that its file is not in another group.
3. **Claim.** Run `claim` for every group you start. The page then shows that the comment is in work.
4. **Fix.** One subagent takes one group, with `agents/comment-fixer.md` as its brief. **Two subagents never edit the same file.**
5. **Review the layout.** A separate subagent reviews the changed pages (`agents/layout-reviewer.md`), as after every content change.
6. **Build.** Run `npm run build`. It also checks that no comment code or data reaches `dist/`.
7. **Resolve.** Run `resolve` for every fixed comment, with a note and the changed files.
8. **Report** to the user (see the end of this file).

Where text lives, so the fixer finds it fast:

- A title, a question, a thread line or a bridge: `src/content/story.ts`.
- A key message and the text of a section: `src/content/chapters/<chapter>.ts`.
- A comment with `anchor.overlay` is about an information box, a diagram panel or a definition box. A key `diagram-<id>-…` is diagram text. A key `term-<id>` is `src/content/glossary-terms.ts`.
- The cover: `src/content/report.ts` and `src/content/cover-steps.ts`.

## Rules for every comment

- **Fix only what the comment asks.** Do not improve other things on the way. The reviewer checks each fix against the comment. An extra change is unchecked, and it hides in the diff.
- **Ask, do not guess.** A comment that is unclear, or that asks for content without a source, gets `ask` with one concrete question.
- **Only the reviewer confirms.** Never set "confirmed". Never write to `comments/archive/`. Never create or delete a comment.
- **Release what you do not finish.** If you stop before a fix is done, run `release`. A claim that stays blocks the reviewer.
- If the element is gone, or the request no longer applies, resolve with a note that says so.
- If the reviewer's answer means that nothing has to change, resolve with "Nothing changed" and one sentence on why.
- Comments added during a round are not claimed. Leave them for the next round.
- **Working-view parts get comments too.** A comment on a working note points to the chapter file that holds the note. A comment on the source line of a section points to `src/content/story.ts`, where the sources live. Such a comment is for the team, so it never adds text that the client sees, unless it asks for that.

## The source check (sync rule)

A comment can show a fault that also exists in the sources of the report. For every comment, decide which kind it is:

| Kind | Examples | What to do |
| --- | --- | --- |
| **Wording or layout** | Rewording, a clearer explanation of the same thing, a reorder, a renamed title, a colour, a layout change. | Change only the report. No sync. |
| **A functional or technical change** | A choice or a fact that changes the product: where a step happens, which component does something, a decision. | Sync it to every place where the project keeps it. Change the documentation pages and the notes directly. Do not only report them. Ask before you change a drawing (see below). |
| **Extra information** | The "why" of a choice, a caveat, a definition, a figure. | Not functional, but important. Add it to the same places. |

The places come from `sourcesOfTruth` in `report.config.json` and from the sources of the section. Some projects name a different source of truth per artifact, for example a decision log kept in notes. Follow the project rules.

- **Ask before you change a drawing.** A draw.io file is the user's work, and a change in it is hard to spot. Name the file, the tab and the change in an `ask`, and resolve the rest of the comment. The documentation pages and the notes are changed directly.
- **Say when a place cannot be reached.** When a source of truth cannot be read or written in this session, for example because the Confluence connector is not connected or the vault folder is not mounted, do not skip it in silence. End the resolve note with `Source check: not done, <place> not reachable, <what must change>`, so the user can make the change or connect the place.
- **Back up a drawing or a note before you change it.** Copy it to a folder `_backup <date>` next to it. A drawing has no undo history once it is saved by a script.
- **Ask first** when a source change is large or unclear: when it changes a decision that the reviewer did not name.
- The source check does not change the source rule. The report still never names personal notes as a source.

## The resolve note

The note says what changed, in one or two plain sentences. Its last line is the source check, always in one of these two forms:

```
Source check: nothing to change
Source check: changed <page, drawing or note>, <what>
Source check: not done, <place> not reachable, <what must change>
```

Example: `Moved the approval step before the upload in the flow text. Source check: changed Confluence "Order flow", step 3 now names the approval first; changed Architecture/flows.drawio, tab "Order", label of step 3.`

## The report to the user

After each round, tell the user:

- how many comments are resolved,
- which comments wait for an answer, with the question,
- every source change, per comment: which page, drawing or note, and what changed.
