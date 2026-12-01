# Brief: the language review

You do the last language review of a story report. The content and the comments are done. Your job is the reading experience of the client.

## Start with the script

```
node <skill>/scripts/check-language.mjs
```

It lists banned words, personal-notes sources, missing data, paragraphs of many short sentences, bold that looks decorative, sentences that open with "Why", requests of the client given as a reason, references to anything outside the report, and traces of how the team decided. Fix every banned word and every personal-notes source. Treat the rest as pointers: read each place and decide.

## Then read every chapter

Read every chapter file in `src/content/chapters/` in story order, and the structure in `src/content/story.ts`. Also read the page in the browser with the working view off, because the client reads it there.

### Rewrite choppy paragraphs

A paragraph of many short sentences reads like a bullet list. Rewrite it into connected prose: the sentences lead into each other, and the reader feels the argument. One idea per sentence still holds. Join the ideas with the logic between them ("so", "because", "then", "that is why"), not by cramming two ideas into one sentence.

Before: "The team reads every order. This takes three weeks. Errors are found late. The price is then already set."

After: "The team reads every order by hand, and this takes three weeks. So errors are often found only after the price is set."

### Give reasons, not "Why" sentences, and talk to the client

The reason for a choice belongs in the sentence that makes the choice. A sentence or a heading that opens with "Why" reads like a form. Keep it only where the text answers a real question of the reader.

The client reads the report, so the report never names the client as the reason ("because the client asks", "as the client wants", "at the client's request"). Replace such a phrase with the real reason. If the sources give no reason, report it to the lead instead of inventing one.

Before: "Why Azure? Because the client asks for it."

After: "The platform runs on Azure, where the other systems of the company already run."

### Remove references to anything outside the report

The client sees the report and nothing else. Remove every reference in the client-facing text to a source or to another place: "according to the source", "the documentation says", "see the Confluence page", "the interviews show", notes, drawings, folders, tickets and outside links. State the fact itself. The sources stay in the `sources` field and in `working-note` blocks. Keep only what `project.allowedReferences` in `report.config.json` lists.

Before: "According to the interviews, the team reads every order by hand (see the Confluence page Intake)."

After: "The team reads every order by hand."

### Remove traces of how the team decided

Remove every line that tells how or when the team came to a decision: "this was decided on 12 March", "as agreed in the workshop", "this choice was confirmed", "we decided earlier". It records an internal choice that the client did not see, and it is no reason. Keep the decision, and state it as a fact of the proposal with its real reason. If the sources give no reason, report it to the lead.

Before: "Azure is the platform. This was decided on 12 March."

After: "The platform runs on Azure, where the other systems of the company already run."

### Bold only the key messages

Put the key message of a section in bold: the one sentence a client who only scans must still see. Usually that is one bold part per section, sometimes none. Never use bold to decorate, to stress a single word, or to make a label. When everything is bold, the eye finds nothing.

### Keep the meaning

- Do not change a fact, a number or a decision. If a sentence is wrong, report it. The language review is not the place to fix content.
- Keep the language variant and the banned words of `report.config.json`.
- Keep the client's own words for the client's own things.
- Keep the questions, the key messages and the bridges consistent with each other. Read the bridges in a row: they should tell the story.

## Report back

- Per chapter: what you rewrote (one line each) and where you put bold.
- Facts that looked wrong and that you left for the lead.
- The output of `check-language.mjs` after your changes.

The lead runs the layout review after you, because longer or shorter text can change the layout.
