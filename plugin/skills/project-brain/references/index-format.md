# The document index

`00_DOCUMENT_INDEX.md` gives every document an ID. Notes cite the ID instead of a file name, so a renamed or moved file is fixed in one place.

## Columns

```
| ID | Document | What it is | Size (bytes) | Read | Date read |
|---|---|---|---|---|---|
| IN-01 | `Input/brief.docx` | The client's brief, version 1 (3 Nov) | 48213 | yes | 2026-11-04 |
| IN-02 | `Input/brief v2.docx` | The brief, version 2; replaces IN-01 | 51007 | in part | 2026-11-12 |
| WD-01 | `Working/plan.xlsx` | Our plan and owners | 19246 | no | |
```

- **ID**: a group prefix and a number. Numbers are never reused, also when a document disappears.
- **Document**: the path in backticks, relative to the base folder (see below). A link may follow, but the backticked path comes first, because the script reads it.
- **What it is**: one line. Say which version it is and what it replaces.
- **Size (bytes)**: the exact size on disk. The refresh compares it with the file now.
- **Read**: `yes`, `in part` or `no`. "In part" says which parts in the description.
- **Date read**: when the brain last read it.

Add columns when the project needs them, such as a web link or an owner. Keep the header words "Document" and "Size" so the script finds the columns.

## ID groups

One group per kind of source, two or three capital letters. Write the groups in the brain's `CLAUDE.md`. Examples:

| Group | Meaning |
|---|---|
| `IN` | input from the client or the requester |
| `WD` | our own working documents |
| `EX` | earlier work used as an example |
| `MT` | meeting transcripts |

A new document gets the next free number in its group. The script prints the highest number per group.

## How a size detects a new version

Most tools keep the file name when a document is saved again. The size almost always changes. So a refresh compares the size in the index with the size on disk:

- different size: the document changed; read it again;
- no row: a new document; give it an ID;
- row but no file: missing; mark it, do not remove the row.

A save that keeps the exact size is rare. If it matters, compare the modification date as well, and say in the changelog that you did.

## The base folder

Paths in the index are relative to the base folder. By default that is the brain folder itself. When the documents sit next to the brain, for example `Project/Input/` and `Project/Context/` with the brain in `Context/`, the base is the parent folder and the rows read `Input/brief.docx`. Run the script with `--base ..` in that case, and write the base in the index header so the next session knows.
