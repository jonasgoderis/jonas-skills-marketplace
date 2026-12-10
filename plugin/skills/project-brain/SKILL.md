---
name: project-brain
description: Set up and maintain a "project brain" — a folder of short, sourced notes next to a project's documents, with a document index, a decision log, open questions, a changelog, and a ledger of the copies made for other people. Use it to start or refresh a brain ("a new version of the RFP came in"), add a document, record a decision or a conflict, close a session, publish a note as a standalone copy ("publish to Confluence", "update the copies", "make sure the proposal has no internal references"), or bring changes back from the copies ("process the review comments", "comments came in on the Confluence page, the Word document or the web app", "apply the feedback everywhere", "is the deliverable still in line with the notes", "sync"). Reach for it whenever a folder's CLAUDE.md says "This folder is a project brain", or the folder holds 00_START_HERE.md, 00_DOCUMENT_INDEX.md or 00_PUBLISHED.md, even when the skill is not named. Not for handing a session over.
---

# Project brain

A project brain is a small folder of notes that sits next to a project's documents. The documents stay where they are. The brain holds short facts that point back to them, each with a source. Anyone who opens the brain — a person or an assistant — starts from the same context.

The brain works because of five habits. Every mode below exists to keep them true.

1. **Every source has a short ID, and every fact in the brain cites it.** Write `[IN-04 §1.7]`, not "the RFP says". A fact without a source does not go in. This holds for the brain's notes. A copy for a client is selective about citations (see step 6 of **publish**).
2. **A document index with file sizes.** A different size means a new version, so the index is how a refresh finds what changed.
3. **A decision is only a decision when a named person took it on a known date.** Anything else is "proposed" or "open".
4. **When two sources disagree, keep both and list the pair.** Never pick one silently. A working position is allowed, labelled as a proposal.
5. **Never delete content.** Move outdated content to a "Superseded" section with the date and the reason. The history of what was believed, and when, is part of the record.

## Files

```
<brain>/
  CLAUDE.md                "This folder is a project brain." + local rules
  00_START_HERE.md         what this is; status block; read order; map
  00_DOCUMENT_INDEX.md     one row per document: ID, path, what, size, read
  00_CHANGELOG.md          newest first; one entry per working session
  decisions.md             decided (who, when, source); proposed; Superseded
  open-questions.md        open questions; conflicts between sources
  00_PUBLISHED.md          ledger: which copy comes from which note (local only)
  00_VAULT_RULES.md        copy of assets/vault-rules.md, only in a brain inside an Obsidian vault
  notes/                   one subject per file, every fact cited
```

The templates are in `assets/templates/`. `references/folder-layout.md` explains what goes where. Copies of source documents may sit in the brain folder when that is practical. The index still lists each one once, with its own ID.

Before working in a brain, read its `CLAUDE.md` and `00_START_HERE.md`. The local `CLAUDE.md` wins where it differs from this skill: it may name other source folders, other ID groups or a stricter confidentiality rule.

### The user's own brain and a shared brain

A project can have two brains connected at once: the user's own brain, often a project folder in an Obsidian vault, and a brain shared with a team. The shared brain may use the same file names (`00_START_HERE.md`, `00_DOCUMENT_INDEX.md`), so the file names do not tell you whose brain it is. The project instructions do: they name the user's brain folder and call the other one shared. When they do not, ask.

Run this skill's modes only on the user's own brain. A shared brain has its own keeper and its own rules in its `CLAUDE.md`, and a refresh or a changelog entry written by this skill would change files the team relies on. So in a shared brain, read and cite, and write only where its `CLAUDE.md` allows a contributor to write. In the user's own notes, cite the shared brain with a prefix, for example `[TEAM:IN-04 §1.7]`, because both brains may have an `IN-04` and they are different documents. Link to the shared brain's facts instead of copying them, so there is one master.

Both brains are sources of context. When a question needs project context, look in the shared brain as well as in the user's own brain, starting from the start page and changelog that the shared brain's `CLAUDE.md` names. The flow back goes through the user. When a fact, decision or deliverable in the user's own brain matters for the team, propose to add it to the shared brain, in the place its `CLAUDE.md` allows. Write it there only after the user approves, because the team works from that context and the user answers for what they put in it.

### The vault rules

A session that sees only a project folder inside an Obsidian vault cannot read the vault's own rules at the vault root. So a brain inside a vault carries a copy, `00_VAULT_RULES.md`, made from `assets/vault-rules.md`. Read and follow it like the brain's `CLAUDE.md`. When it differs from `assets/vault-rules.md`, the skill has a newer version: replace the copy and mention it in the changelog. The copy is not the master, so do not edit it by hand.

## Modes

Pick the mode from what the user asks. When it is unclear, ask in one line.

### init — start a brain

1. Ask for what you cannot see: the project name, where the brain folder goes, where the source documents are, and the ID groups. The brain folder is not always the working directory. A session often has two folders connected, such as an Obsidian vault folder and a plain folder with the documents, and the brain belongs in the vault. So when one of the folders holds `.obsidian/` or sits inside a folder that does, offer that folder as the default. For the ID groups, offer one group per source folder, two or three capital letters (`IN` for input from the client, `WD` for working documents, `EX` for examples). Also ask which other folders are connected: a work folder for generated files, and a brain shared with a team. The answer picks the project-instructions block in step 6.
2. Create the brain files from `assets/templates/` in the brain folder, including `CLAUDE.md`. Two templates are not brain files: `project-instructions.md` (step 6) and `source-folder-pointer.md` (step 7). Write nothing else into a source folder, because the user treats those as read-only. Fill in the placeholders. Leave no `<placeholder>` behind; write "unknown" where you do not know. When the brain folder is inside an Obsidian vault, also copy `assets/vault-rules.md` to `00_VAULT_RULES.md` in the brain folder (see **The vault rules**).
3. Build the first index: list the source folders with file sizes (`scripts/index-diff.sh` on an empty index prints every file as NEW with its size). Give each document the next free ID in its group. Mark every row "not read".
4. Ask which documents to read first, or read the main ones if the user said so. Use **add source** for each.
5. Write the first changelog entry ("brain created") and the first status block.
6. Print the project-instructions block from `assets/templates/project-instructions.md`, filled in, so the user can paste it into a Claude project or a Cowork project. Pick the two-brain version when a shared brain is connected, and the one-brain version otherwise. Print only that one block, so the user can copy it as it is. Say that without it a cloud session may not find the brain, because it does not always load `CLAUDE.md` by itself.
7. When the source documents sit in a folder outside the brain folder, offer a pointer file there. Claude Code only loads the `CLAUDE.md` of the folder a session starts in and of the folders above it. So a session started in the source folder does not see the brain, and this skill does not fire. Ask before you write, because the source folder is read-only by default. Fill in `assets/templates/source-folder-pointer.md` with the absolute path of the brain folder. A written path works better than an `@` import of the brain's `CLAUDE.md`, because the imported text says "this folder" and would seem to mean the source folder. If the source folder already has a `CLAUDE.md`, add the lines to it instead of replacing it. If the source folder is shared, for example synced to a client SharePoint or kept in a git repo, say that the pointer shows the user's local folder layout to everyone who opens it.

### add source — read a document into the brain

1. If the document has no row, add one: next free ID in its group, path, one line on what it is, size in bytes, "not read".
2. Read it. Write each fact that matters into the note for its subject, with the citation: `[ID §section]`, `[ID p. 12]`, `[ID sheet Milestones]`.
3. A decision goes into `decisions.md` only with who and when. A claim that contradicts another source goes into `open-questions.md` as a pair (see `references/conflicts-and-decisions.md`).
4. If the document replaces an earlier version, keep the old row, add "replaced by <new ID>" to its description, and move facts that no longer hold to "Superseded" in their notes.
5. Set the row to "yes" (or "in part") and today's date.

### refresh — bring the brain in line with the folder

1. Run the script. It compares the folder with the index and only reports; it changes nothing.

   ```bash
   bash scripts/index-diff.sh 00_DOCUMENT_INDEX.md                   # sources inside the brain
   bash scripts/index-diff.sh --base .. 00_DOCUMENT_INDEX.md Input   # sources next to the brain
   ```

   Run it from the brain folder. `scripts/` is relative to this skill's directory. The output lists NEW, CHANGED, MISSING and UNCHANGED files and the highest ID per group.
2. For each NEW file: **add source**.
3. For each CHANGED file: read it again, update its size and date, update the notes it affects, and move what it no longer says to "Superseded".
4. For each MISSING file: do not remove the row. Add "missing since <date>" to its description and mention it in the changelog. A person decides whether it was moved, renamed or withdrawn.
5. If the user named other inputs (a chat, meeting notes), read those too. Keep facts, decisions and questions. Leave out small talk and remarks about people.
6. If `00_PUBLISHED.md` exists, run the sync check (see **Checking the copies**). If it shows edited copies or open comments, offer **reconcile**.
7. If `00_VAULT_RULES.md` exists, compare it with `assets/vault-rules.md` (`cmp -s`). When they differ, replace the copy (see **The vault rules**).
8. Write one changelog entry and update the status block if a deadline, the scope or an answer changed (see `references/changelog-and-status.md`). List every copy that is not "in line", and every copy with open comments, under "Needs a person".

### close session — end a working session

1. If `00_PUBLISHED.md` exists, run the sync check (see **Checking the copies**). Do not process comments here; list them, and offer **reconcile**.
2. Write one entry at the top of `00_CHANGELOG.md`: date and time, what changed in the folder, which notes you updated, and what needs a person. List every copy that is not "in line", and every copy with open comments, under "Needs a person", with its state.
3. Update the status block in `00_START_HERE.md` if anything in it is no longer true. Keep the old line under "Superseded" if it mattered.
4. Keep the entry short. The changelog records what changed in the knowledge. It is not a session summary.

**Overlap with handoff skills.** `session-handoff` and `context-handover` record how to continue a conversation. The brain's changelog records what changed in the project's knowledge. When the user asks for a handoff in a brain folder, let the handoff skill do the handoff, and still write the short changelog entry here. Link the handoff file from the entry instead of repeating it.

### publish — make a standalone copy for other people

A note in the brain is the master. A Confluence page or a file for other people (Word, HTML, PDF) is a copy. **A copy stands on its own.** It contains nothing its reader cannot open: no link to the brain, no file name of the brain, no local path, no internal citation. The ledger `00_PUBLISHED.md` is the only place that records which copy comes from which note. It stays local. `references/publishing-and-sync.md` explains the rules and the states.

**Before writing a copy:**

1. If `00_PUBLISHED.md` does not exist, create it from `assets/templates/00_PUBLISHED.md`.
2. If the copy already has a row, run the check first (see **Checking the copies**). If its state is "copy was edited" or "both changed", or it has open comments, run **reconcile** first. Never overwrite a change someone made in a copy.
3. Ask who the copy is for, unless the ledger row already says it. The audience decides what the reader can open.

**Render the copy.** Turn the master into text for that audience:

4. Remove `[[wikilinks]]` (keep the visible words) and `![[embeds]]` (put in the content itself, or drop it).
5. Remove local and vault paths, links to `.md` files, and the brain's file names (`00_*.md`, `CLAUDE.md`, `notes/...`).
6. Rewrite citations. Look up each ID in the "Sources for readers" table in the brain's `CLAUDE.md`. If the reader does not have the source, or the ID is not in the table, drop the citation and keep the fact only if it still stands without it. If the reader has the source, the audience decides:
   - A copy for the team (an internal page, a shared note) keeps the citation in a form the reader can follow: `[IN-04 §1.7]` becomes "RFP, section 1.7".
   - A copy for a client (a proposal, a report) does not cite the client's own documents back to them. Drop the citation and state what we do. Keep a client document only when it sets a commitment, such as the basis for acceptance, and then give its name and version, not the section. Use at most one pointer to another section per paragraph, at the end of the paragraph.
   When unsure, ask.
7. Leave out "Superseded" sections, "proposed" and "open" working markers, conflict numbers, and notes meant only for the author. A proposal that goes to the reader is written as what it is: "we propose".

**Check before it leaves:**

8. Write the rendered copy to a file and run the standalone check on it. For Confluence, save the page text to a file in the scratchpad and check that.

   ```bash
   bash scripts/standalone-check.sh "deliverables/proposal.docx"
   bash scripts/standalone-check.sh --patterns patterns.txt page.md   # plus the project's own patterns
   ```

   The script exits 1 when it finds a hit and prints each one with its place. A useful patterns file holds the brain's ID group prefixes, for example `\[IN-` and `\[WD-`, and internal names. For a client copy, also add a line such as `section [0-9]`. It finds section references to the client's own documents that step 6 should have dropped. A hit can be a commitment document that rightly keeps its name, so check each one. Fix every hit and run it again. Do not publish while it fails, unless the user accepts each remaining hit by name.
9. For Confluence, the publish sends content out of the machine. Also check the content for client material, personal data and credentials. If you find any, stop, say what and where, and propose a redacted version. Ask before the first publish of each page.

**Write and record:**

10. Write the copy where the user says, or where the brain's `CLAUDE.md` says deliverables go. A Confluence page goes through the Atlassian connector: create it, or update the page named in the ledger row.
11. Get the fingerprints from the script instead of computing them yourself:

    ```bash
    bash scripts/sync-check.sh --record "notes/scope.md" "deliverables/proposal.docx"   # file copy
    bash scripts/sync-check.sh --record "notes/scope.md"                                # Confluence copy
    ```

    For a Confluence copy, the copy version is the page version number that the connector returns after the update.
12. Write or update the row: master, copy (a path in backticks, or `Confluence page <id> (<title>)`), kind (`file` or `confluence`), audience, master fingerprint, copy version, date, who published, state `in line`.

A deliverable that someone edits by hand on purpose and that should no longer follow the note (for example a Word file the client now owns) gets state `diverged (owner: <name>)`. It is then its own master and is not checked any more. Ask who the owner is; do not guess.

### reconcile — bring changes from the copies back, then send them everywhere

A change can start in any copy: a review comment in Word, a tracked change, an inline or footer comment on Confluence, a comment in a web app's review loop, or a colleague's direct edit. Each one is a change request. It is combined in the master and then sent to every copy, including the one it came from.

1. **Collect.** For each row in `00_PUBLISHED.md` (skip `diverged` rows):
   - **file copy:** run the check. For "copy was edited" or "both changed", render the master as in **publish** and compare its text with the copy's text. Each difference is a change request.
   - **Word copy:** read the comments from `word/comments.xml` and the tracked changes (`w:ins`, `w:del`) from `word/document.xml`, for example with `unzip -p copy.docx word/comments.xml`. Note who wrote each one and where.
   - **Confluence copy:** read the page version and the inline and footer comments through the Atlassian connector. A higher version than the ledger means a direct edit: compare the page text with a rendered master.
   - **web app with a comment loop:** read its comment file or export, at the place the brain's `CLAUDE.md` names. If another skill owns that app (such as a report skill with its own comment loop), use that skill's way of reading the comments.
2. **Show.** List every change request with its source (copy, author, place) and what it asks. Group requests that ask the same thing.
3. **Find conflicts.** When two requests contradict each other, or a request contradicts the master or a source, add the pair to `open-questions.md` as a conflict. Do not pick one.
4. **Ask.** Apply nothing before the user's OK. The user may accept, change or reject each request.
5. **Apply** each accepted request to the master, with its source and date where the brain needs it ("changed after review comment by Ana Ruiz, 3 Dec"). A request that changes a fact still needs a source; a reviewer's opinion is a proposal, not a source.
6. **Send to every copy.** Re-render and run **publish** for every copy of the changed master, including the copy the change came from. All copies are then in line again.
7. **Close the loop.** Never resolve, delete or reply to a comment in someone else's tool without asking. Offer to mark the handled comments resolved and do it only after a yes. For a Word copy, the new version replaces the file only when the user agrees; otherwise write it next to it.
8. **Record.** Update the ledger rows and write a changelog entry: which requests came in, from where, which were applied, which went to `open-questions.md`, which copies were republished.

### Checking the copies

```bash
bash scripts/sync-check.sh 00_PUBLISHED.md                 # paths relative to the brain
bash scripts/sync-check.sh --base .. 00_PUBLISHED.md       # paths relative to the parent folder
```

The script prints one state per row, where that copy's comments are, and the counts. For a Word copy it counts the comments and tracked changes. It only reads. For `confluence` rows it reports only whether the master changed. Read each page's version and comments through the connector: a higher version means the page was edited. Name the state with the table in `references/publishing-and-sync.md`. Report every row that is not "in line", and every copy with comments, with what to do.

## Writing rules for brain notes

- Facts only, each with a citation. "If you cannot name the source, do not write it."
- Do not paste documents into the brain. Summarise the fact and cite the ID.
- Short dated bullets. Newest first in logs. One subject per file.
- Prices, rates and estimates stay in their own document. The brain points to it.
- Personal data: names and roles of the people involved only. No private remarks about people, no personal recordings.
- Edit in place. Add to the end of a log rather than rewriting it.

## References

- `references/folder-layout.md` — what goes in which file, and when to start a new note.
- `references/index-format.md` — ID groups, the index columns, how sizes detect versions.
- `references/changelog-and-status.md` — the changelog entry and the status block.
- `references/conflicts-and-decisions.md` — decided vs proposed, conflict pairs, Superseded.
- `references/publishing-and-sync.md` — masters and standalone copies, the ledger, the states, change requests, the limits.
