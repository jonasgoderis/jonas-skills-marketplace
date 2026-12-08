# Writing in the house style

These rules hold for every deliverable in the house style: a single page, a small app and a story report. A reader who knows one of them should feel at home in the next. `scripts/check-language.mjs` checks the mechanical part of these rules. The rest needs a careful read.

## The key message comes first

Every page and every view opens with one sentence the reader must remember: the key message. It stands right under the title, before any detail, because many readers stop after it. Write it last, when the content is in place, but put it first.

A good key message is a claim with its consequence, not a topic. "The intake takes three weeks, and two of them are waiting" is a key message. "About the intake" is a heading.

The rest of the page supports that sentence. When a section does not support it, it belongs in another deliverable or nowhere.

## Connected prose, short sentences

Write short, plain sentences with at most two ideas each, in the language variant of the project. Do not glue sentences together with a dash or a colon. But a paragraph of many short sentences reads like a bullet list, so connect the sentences. Each one leads into the next with the logic between them: "so", "because", "then", "that is why".

Before: "The team reads every order. This takes three weeks. Errors are found late. The price is then already set."

After: "The team reads every order by hand, and this takes three weeks. So errors are often found only after the price is set."

When the content really is a set of separate facts, use a list instead of a paragraph.

## Bold is for scanning

Put the key points in bold, so the eye finds them when it scans the page. Bold is never decoration. Use at most one or two bold parts in a paragraph, and never bold most of a sentence. If everything is bold, nothing is.

## Give the real reason

The reason for a choice belongs in the sentence that makes the choice. A heading or a sentence that opens with "Why" reads like a form.

The client reads the deliverable, so it never names the client as the reason: no "because the client asks" or "at the client's request". Give the real reason. When the sources give none, ask the user instead of inventing one.

## The deliverable is the only thing the reader gets

The text the reader sees never refers to anything outside the deliverable:

- No phrases about sources, such as "according to the source", "the documentation says" or "the interviews show". State the fact itself.
- No names of the places where the material lives: no Confluence or wiki pages, no notes, no drawings, no interview transcripts, no folders, no tickets.
- No links to anything outside the deliverable.

The sources belong in the `sources` field of a section or an item, which the reader never sees. The only exceptions are the entries of `project.allowedReferences` in `report.config.json`, for example a clickable prototype. Add an entry only when the user names it.

## No traces of how the team decided

Give each decision and its reason, never how or when the team came to it. Write no "this was decided on 12 March", "as agreed in the workshop" or "this choice was confirmed". The reader was not there, so such a line confuses them, and it is no reason. Write the decision as a fact, with its real reason: "The platform runs on Azure, where the other systems already run."

## Sources

Every section and every item lists where its content comes from, in its `sources` field. The team uses it to check a claim before the reader sees it.

- **Personal notes are never a source.** That covers a notes vault, a journal and a scratch file of a team member. A reader must be able to check every source, and notes are not shared. When a fact exists only in notes, ask the user where it is documented, or mark it as missing.
- **Name people by role, never by name.** "Planner" is a source. A name is personal data the reader does not need.

## Missing and generated data

- Data that is still missing gets a visible placeholder in the text: `{{missing: monthly volume, the client sends it}}`. The reader sees that something will come, and nobody mistakes a gap for a fact.
- Data that you made up to show a format gets `generated: true` on its block. The page then labels it as example data. Never present generated numbers as real.

## Project settings

The language variant, the banned words and the allowed references live in `report.config.json`:

```json
{
  "project": {
    "language": "British English",
    "bannedWords": ["MVP"],
    "countryConventions": "Belgium: dates as 7 December 2026, euro amounts as €1,200",
    "audience": ["Business sponsor"],
    "allowedReferences": []
  }
}
```

Take each setting from the project rules (a `CLAUDE.md` or the project instructions) when they state it. Ask the user once for the rest, in one batch, with a proposed default for each. When the project already has a story report or another deliverable, copy its settings, so the deliverables speak the same language.
