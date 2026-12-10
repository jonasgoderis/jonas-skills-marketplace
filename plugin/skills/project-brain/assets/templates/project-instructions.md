<!--
The block below goes into the instructions of a Claude project or a Cowork
project. `init` fills in the placeholders and prints it for the user to paste.
A cloud session does not always load CLAUDE.md by itself, so this block tells
it to read the file first.

There are two versions. Print the one that matches the setup:
- One connected folder: the brain sits inside the folder with the documents.
- Two connected folders: the brain is its own folder, such as a project
  folder in an Obsidian vault, and the documents sit in a second folder.
  Naming both folders with their roles stops a session from guessing which
  folder holds the brain.
-->

## One connected folder

```text
This project works on <project name>.
Connected folder: <folder name>. The project brain is in <brain folder, relative to the connected folder>.

Before any work in a new conversation:
1. Read <brain folder>/CLAUDE.md and follow it.
2. Read <brain folder>/00_START_HERE.md and <brain folder>/00_CHANGELOG.md.
3. Find documents through <brain folder>/00_DOCUMENT_INDEX.md. In notes and shared project files, cite the ID and the place for every fact. Text for the client follows the rules for other readers in my writing rules: it cites selectively.
4. Never delete, move or rename anything in the folder unless I ask.
```

## Two connected folders

```text
This project works on <project name>.
Connected folders:
- <brain folder name>: the project brain.
- <source folder name>: the source documents. Read only.

Before any work in a new conversation:
1. Read <brain folder>/CLAUDE.md and follow it.
2. Read <brain folder>/00_START_HERE.md and <brain folder>/00_CHANGELOG.md.
3. Find documents through <brain folder>/00_DOCUMENT_INDEX.md. In notes and shared project files, cite the ID and the place for every fact. Text for the client follows the rules for other readers in my writing rules: it cites selectively.
4. Never delete, move or rename anything in either folder unless I ask.
```
