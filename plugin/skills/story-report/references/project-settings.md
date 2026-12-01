# Project settings

Every project has its own settings. The skill never assumes them. Take each setting from the project rules when they state it (a `CLAUDE.md`, project instructions, a team convention). Ask the user once for the rest, in one batch, each with a proposed default. Then write them into `report.config.json`, so the next session and the scripts find them.

## `report.config.json`

```json
{
  "project": {
    "language": "British English",
    "bannedWords": ["MVP", "version one"],
    "countryConventions": "Belgium and the Netherlands: dates as 30 November 2026, euro amounts as €1,200",
    "audience": ["Business sponsor", "IT architect"],
    "allowedReferences": ["the clickable prototype"],
    "sourcesOfTruth": {
      "documentation": "Confluence space PRJ",
      "diagrams": "the folder Architecture/",
      "notes": "the team vault, never named as a source"
    }
  },
  "comments": { "reviewer": "Reviewer" },
  "diagrams": { "folder": "diagrams", "sources": [] }
}
```

| Setting | What it decides | Why it matters |
| --- | --- | --- |
| `language` | The spelling and the word choice, for example British or American English. | A client notices a mix of spellings at once. |
| `bannedWords` | Words that never appear in the report. `check-language.mjs` fails on them. | Some words carry a meaning the client should not hear, for example "MVP" suggests a lesser product. |
| `countryConventions` | Dates, money, units and names in examples. | An example with the wrong currency or date format looks careless. |
| `audience` | Who reads the report. The chapters name their own audience as well. | It decides how much technical detail a chapter can carry. |
| `allowedReferences` | The things outside the report that the client-facing text may name or link to, for example a clickable prototype. Empty by default. Add an entry only when the user names it. | The report is the only deliverable the client sees. Any other reference is left out, unless the user allows it. `check-language.mjs` skips the words and addresses listed here. |
| `sourcesOfTruth` | Per artifact, the place that holds the truth. | The comment loop syncs a changed fact to these places. A project may keep its decision log in notes and its architecture in drawings. |
| `comments.reviewer` | The author name of a comment written in the page. | Keep a role or a first name. It is stored in every comment file. |
| `diagrams` | The draw.io files and tabs that `npm run sync:flows` reads. See `diagrams.md`. | |

## Questions to ask, when the rules do not answer them

Ask them together, with a default:

1. Which language variant? Default: the variant of the existing project documents.
2. Which words must never appear? Default: none, until the user names some.
3. Which countries do the examples follow? Default: the country of the client.
4. Who reads the report? Default: the roles named in the project rules.
5. Where does the truth live for the documentation, the drawings and the notes? Default: what the session can see. For example, a connected Confluence space, a folder of `.drawio` files, or a connected vault.
6. Does a real case exist for the thread? (Step 2 of the workflow.)

## Optional connections

Every source is optional:

- When a notes vault is connected, working notes go there.
- When Confluence (or another documentation tool) is connected, the detail goes there too.
- When neither exists, work with the files and the facts the user gives.

Say which of these the session has, so the user knows where the source check of the comment loop will look.
