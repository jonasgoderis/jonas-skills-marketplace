# Folder layout

A personal project brain has six files and one folder, plus `00_PUBLISHED.md` once a note is published. Keep it that small. A brain that needs a map of its own has grown too big.

| File | What goes in it | When it changes |
|---|---|---|
| `CLAUDE.md` | The line "This folder is a project brain.", where the sources are, the ID groups, confidentiality, language | At init; when a source folder or a rule changes |
| `00_START_HERE.md` | One paragraph on what the project is; the status block; the read order; a map of the folder | Every session that changes the status |
| `00_DOCUMENT_INDEX.md` | One row per document | Every new or changed document |
| `00_CHANGELOG.md` | One entry per working session, newest first | Every session that changed something |
| `decisions.md` | Decisions with who and when; proposals; Superseded | When someone decides or proposes something |
| `open-questions.md` | Questions waiting for an answer; conflicts between sources | When a question is asked, answered, or two sources disagree |
| `00_PUBLISHED.md` | The ledger: one row per copy of a note on Confluence or in a deliverable | When a note is published, and at every sync check |
| `00_VAULT_RULES.md` | A copy of the skill's `assets/vault-rules.md`, only when the brain is a folder in an Obsidian vault | At init; at a refresh when the skill has a newer version |
| `notes/` | One file per subject: scope, people and roles, architecture, plan, risks | When a source adds or changes a fact |

The brain folder is often not the folder that holds the documents. A common setup is a project folder in an Obsidian vault for the brain, and a plain folder for the source documents. Everything in the table above goes in the brain folder. The source folder gets at most one file: a short `CLAUDE.md` that points to the brain (init, step 7), so a session started there finds it.

## Where a new thing goes

| You have | Put it in |
|---|---|
| A fact from a document | the note for its subject in `notes/`, with `[ID §place]` |
| A new document | a row in `00_DOCUMENT_INDEX.md`, then its facts in `notes/` |
| A decision someone took | `decisions.md`, with who, when and the source |
| A proposal or a working assumption | `decisions.md` under "Proposed" |
| A question to someone | `open-questions.md` under "Open questions" |
| Two sources that disagree | `open-questions.md` under "Conflicts", as a pair |
| Meeting or call notes | a note `notes/YYYY-MM-DD-<meeting>.md`: who was there, facts, decisions, actions, who took the notes |
| A note that goes to Confluence or into a deliverable | publish it with the `publish` mode; the copy gets a row in `00_PUBLISHED.md` |
| Something that is no longer true | its note's "Superseded" section, with the date and the reason |

## Notes

- Name notes after their subject: `notes/scope.md`, `notes/people.md`. Follow the naming style of the folder around the brain if it has one.
- Start a new note when a subject has more than about a screen of facts, or when two subjects keep getting mixed.
- Every note ends with a `## Superseded` section, even if it is empty. That makes the rule visible.

## What a personal brain leaves out

A brain shared by a team often adds a folder per contributor, an inbox for proposals, and a rule against copies of documents. A personal brain does not need them. If the brain later becomes shared, add them then, and say so in the changelog.

A project can connect a personal brain and a team brain at the same time. This skill maintains only the personal brain. The team brain follows its own `CLAUDE.md` (see "The user's own brain and a shared brain" in `SKILL.md`).
