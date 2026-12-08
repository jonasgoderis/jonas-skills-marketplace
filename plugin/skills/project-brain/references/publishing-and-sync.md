# Publishing and keeping copies in line

The same content often lives in more than one place. A note starts in the brain. It then goes to a Confluence page, and later into a deliverable such as a Word document or an HTML report. When one place changes, the others fall behind. And a change can start anywhere: a reviewer comments in Word, a colleague edits the Confluence page, a client leaves a comment in a web app.

Silent sync in both directions is not the goal. A tool that overwrites other people's edits loses work. This is the same situation as two sources that disagree: a person decides. So the brain **finds and reports every difference and every change request**, and a person decides what happens next.

## Four rules

1. **One master, recorded only in the local ledger.** By default the master is the note in the brain. `00_PUBLISHED.md` records which copies come from it. Nothing else does.
2. **Copies stand on their own.** A copy is written for its reader. It holds nothing the reader cannot open: no link or path into the brain or the vault, no brain file name, no internal citation, no working markers. The publish mode renders the copy, and `standalone-check.sh` checks it before it leaves.
3. **A change can start anywhere.** It is combined in the master, then sent to every copy. A comment, a tracked change or a direct edit in a copy is a change request. The reconcile mode collects them, the user decides, the master changes, and every copy is republished, including the one the change came from.
4. **Every publish and every reconcile is recorded.** The ledger keeps, per copy, the master's fingerprint and the copy's version at the last publish, and a log line per reconcile.

## Rendering a copy

| In the master | In the copy |
|---|---|
| `[[Scope notes]]` | "the scope", as plain words, or the content itself |
| `![[diagram.png]]` | the image itself, or nothing |
| `notes/scope.md`, `/Users/...`, `~/...`, `00_START_HERE.md` | nothing |
| `[IN-04 §1.7]`, a team copy, the reader has the RFP | "RFP, section 1.7" |
| `[IN-04 §1.7]`, a client copy | nothing; state what we do. A document that sets a commitment keeps its name and version, not the section |
| `[WD-02]`, an internal working document | nothing; keep the fact only if it stands without it |
| `proposed`, `open`, `C3`, "Superseded" | nothing; a proposal to the reader reads "we propose" |

The names for readers come from the "Sources for readers" table in the brain's `CLAUDE.md`. The table also says whether the reader has each source. When an ID is not in the table, ask.

## Fingerprints and versions

- A **fingerprint** is a SHA-256 hash: a code computed from the file's content. Any change to the file gives a different code. `sync-check.sh --record` prints it in the ledger's form, `sha256:<hex>`. The ledger may keep a shortened form of 12 or more characters.
- For a **file** copy, the copy version is the copy's own fingerprint.
- For a **Confluence** copy, the copy version is the page's version number. Confluence raises it on every edit of the page body. Read it through the Atlassian connector.

## Four states

| Master changed? | Copy changed? | State | What to do |
|---|---|---|---|
| no | no | in line | nothing, unless the copy has comments |
| yes | no | copy is stale | publish again |
| no | yes | copy was edited | reconcile: bring the edit into the master, then publish to every copy |
| yes | yes | both changed | reconcile; where the two changes contradict, add the pair to `open-questions.md` |

Two more states can appear:

- **missing**: the master or the copy is not where the ledger says. Do not remove the row. Ask a person whether it was moved, renamed or deleted.
- **diverged**: a copy that was handed over or edited on purpose and has become its own master. The row names an owner. The check skips it.

## Where change requests come from

| Copy | What to read | How |
|---|---|---|
| Word | review comments; tracked changes | `word/comments.xml`; `w:ins` and `w:del` in `word/document.xml` (`unzip -p`) |
| Confluence | page version; inline and footer comments | the Atlassian connector |
| Web app with a comment loop | its comment file or export | the place named in the brain's `CLAUDE.md`, or the app's own skill |
| Any file | a direct edit | `sync-check.sh` says "copy was edited"; compare with a rendered master |

`sync-check.sh` prints, under each row, where that copy's comments are. For Word it counts the comments and tracked changes, so open review comments show up in every refresh and every close session.

Comments live in other people's tools. Never resolve, delete or answer one without asking.

## Generated deliverables

A deliverable built from notes by a tool or a skill is rebuilt, not edited. A change means: change the note, rebuild, update the ledger row. Comments left in such a deliverable are change requests like any other: reconcile them into the note, then rebuild.

## Limits

- The checks find differences and comments. They do not merge them. Merging is work for a person, helped by Claude.
- Only copies in the ledger are checked. A copy made outside the publish mode is unknown until someone adds its row.
- Confluence comments and versions are read through the connector, not by the script.
- `standalone-check.sh` finds known patterns. It cannot know every internal name. Add the project's own names to a patterns file, and still read the copy once yourself.
- Publishing to Confluence sends content out of the machine. Check it for client material and personal data before every publish.
