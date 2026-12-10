<!--
The block below goes into the instructions of a Claude project or a Cowork
project. `init` fills in the placeholders and prints it for the user to paste.
A cloud session does not always load CLAUDE.md by itself, so this block tells
it which files to read first.

There are two versions. Print the one that matches the setup:
- One brain: the user's own brain, usually a project folder in an Obsidian
  vault, plus a work folder for generated files.
- Two brains: the same, plus a brain shared with a team. The shared brain is
  not the user's. Its own CLAUDE.md sets its rules, and this skill does not
  maintain it.

Without a vault, drop the mention of 00_VAULT_RULES.md. When there is no
separate work folder, drop that line from "Connected folders".
-->

## One brain

```text
This project works on <project name>.
Connected folders:
- <brain folder name>: my project brain, a folder in my Obsidian vault.
- <work folder name>: files that Obsidian does not show well, such as images,
  draw.io diagrams, HTML, PDFs and spreadsheets.

Before any work in a new conversation:
1. Read <brain folder>/CLAUDE.md and <brain folder>/00_VAULT_RULES.md, and follow them.
2. Read <brain folder>/00_START_HERE.md and <brain folder>/00_CHANGELOG.md.
3. Find documents through <brain folder>/00_DOCUMENT_INDEX.md. In notes and shared project files, cite the ID and the place for every fact. Text for the client cites selectively.
4. Never delete, move or rename anything in a connected folder unless I ask.
```

## Two brains: my own and a shared brain

```text
This project works on <project name>.
<Confidentiality, for example: Everything in this project is confidential under the client NDA.>
Never send a message or notify anyone about this project unless I ask.

Connected folders:
- <brain folder name>: my project brain, a folder in my Obsidian vault.
- <work folder name>: files that Obsidian does not show well, such as images,
  draw.io diagrams, HTML, PDFs and spreadsheets.
- <shared folder name>: the brain shared with the team, in <shared brain folder>.
  It is not my brain.

Before any work in a new conversation:
1. Read <brain folder>/CLAUDE.md and <brain folder>/00_VAULT_RULES.md, and follow them.
2. Read <brain folder>/00_START_HERE.md and <brain folder>/00_CHANGELOG.md.
3. Read <shared brain folder>/CLAUDE.md and follow it for everything in that folder.
   When you need context about the project, look in the shared brain as well as in
   my own brain. Start from the start page and the changelog that its CLAUDE.md names.
4. Find documents through <brain folder>/00_DOCUMENT_INDEX.md. In notes and shared project files, cite the ID and the place for every fact. Text for the client cites selectively.

The shared brain:
- Use the project-brain skill only for my own brain. In the shared brain, do not run its modes: no refresh, no index, no changelog, no decision log.
- Cite the shared brain in my notes with its prefix, for example [<prefix>:IN-04 §1.7]. Link to it instead of copying its facts.
- Write there only in <places the shared brain lets me write, for example contributors/<my name>/ and _inbox/>, unless I say otherwise.
- When a fact, decision or deliverable in my own brain matters for the team, propose to add it to the shared brain, in the place its CLAUDE.md allows. Do not write it there without my approval.

Never delete, move or rename anything in a connected folder unless I ask.
```
