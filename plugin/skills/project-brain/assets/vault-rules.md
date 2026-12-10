# Obsidian vault: rules for Claude

This folder is an Obsidian vault, not just a folder of Markdown files. These rules
apply to every Claude session that works here: Claude Code, Cowork, or a chat with
the folder connected.

This file is the same in every vault. Its master is `obsidian/CLAUDE.md` in my
dotfiles repo, so edit it there, not here. At the vault root it is a symlink. Inside
a project folder it is a copy named `00_VAULT_RULES.md`, which the project-brain
skill writes, because a session that sees only the project folder cannot reach the
vault root. What is specific to this vault (its folders, its projects, its
conventions) is in `Vault map.md` at the vault root. **Read `Vault map.md` before
you create or move a note.** When you cannot reach it, ask me where a new note goes.

## The vault is Obsidian

- The folder structure is meaningful. Do not reorganise, flatten or "clean up" the
  layout on your own initiative.
- Notes use Obsidian syntax: `[[wikilinks]]`, `![[embeds]]`, `#tags`, callouts
  (`> [!note]`), block references (`^block-id`), tasks (`- [ ]`) and YAML
  frontmatter. This is not broken Markdown. Never convert it to plain Markdown.
- `.obsidian/` holds the app settings, plugins and workspace state. Never touch it
  unless I ask.
- Keep the vault's indentation (tabs for nested bullets). Do not reflow paragraphs
  you were not asked to change.
- File names may contain spaces and emoji. Always quote paths in shell commands.

## House style

- File names are Title Case with spaces and no date prefix, for example
  `Non Functional Requirements.md`. Add a `YYYY-MM-DD` prefix only where versions
  matter, such as meeting notes.
- Notes start straight with content or an `##` heading. Do not add YAML
  frontmatter, tags or a `# Title` heading unless the notes nearby have them, or I
  ask. Meeting notes are the exception; `Vault map.md` says where their convention is.
- Project brains are an accepted exception to the file names. A folder whose
  CLAUDE.md says "This folder is a project brain" keeps its `00_START_HERE.md`,
  `00_DOCUMENT_INDEX.md`, `00_CHANGELOG.md` and `00_VAULT_RULES.md` names. Follow the project-brain
  skill there.

## Before you create a note

Search the vault first (grep or find over `.md`) for a note on the same topic.
Extend that note rather than creating a near-duplicate. Match the folder and the
naming you find nearby. When there is no convention yet for something new, ask me
once how to file it. Then follow that answer every time.

## Editing rules

- Never overwrite a whole note when the request is to add or update a section.
  Edit in place and keep what is already there.
- Never delete a note without asking first.
- Renaming or moving a note is risky. Obsidian updates `[[wikilinks]]` only when
  the rename happens inside the app. A move from a script or the shell breaks the
  backlinks without any warning. Before you move or rename a note, search the vault
  for links to it. Then either update them all, or ask me first.

## When more than one folder is connected

The vault is the connected folder that contains a `.obsidian/` directory, or that
the project instructions name as my vault folder. A connected folder that holds
someone else's brain, such as a brain shared with a team, follows its own
`CLAUDE.md`. Any other connected folder is the working or output folder.

- Notes (knowledge I want to keep, search and link) go in the vault as `.md`.
- Deliverables and generated files go in the other folder, not in the vault. This
  covers HTML pages, PDFs, spreadsheets, slide decks, exports, scripts, and Markdown
  that belongs to a project there, such as a README or a spec.
- Exception: when I ask a note to embed or link a file (`![[report.pdf]]`), put that
  file in the vault next to the note, or in the vault's attachments folder if there
  is one.
- When a note is about a deliverable, write the deliverable's file name and folder
  in the note as plain text. A link to a file outside the vault does not work in
  Obsidian.
- When only the vault is connected and the output is not a note, ask me where it
  should go.

## Delivery

Prefer editing over rewriting, small notes over one big note, and links to existing
notes over copies of their content. When you have written or changed something, tell
me the vault-relative path and what changed.
