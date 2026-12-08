# Sources

Every section lists where its material comes from. The working view shows the sources, so the team can check a claim before the client reads it.

The rules that every deliverable shares are in `references/writing.md` of the report-house-style skill: the deliverable is the only thing the reader gets, no traces of how the team decided, personal notes are never a source, people are named by role, and how to mark missing and generated data. Read that file. This file adds what is specific to a story report.

## What counts as a source

| `where` | What it is | How to write `name` |
| --- | --- | --- |
| `confluence` | A page in the project documentation: Confluence or the wiki the project uses. | The page title. |
| `interview` | A processed interview. | The role of the person, for example "Sales manager". Never the name of the person. |
| `drawio` | A draw.io file of the project. | The path, plus the tab: `Architecture/flows.drawio, tab "Ingestion"`. |
| `file` | Another project file or folder, for example a sample document or a spreadsheet. | The path from the project folder. |

## Detail and summary

- **The documentation holds the detail. The report holds the summary and the decision.** Do not copy a documentation page into the report. Summarise it, give the decision and its reason, and name the page as the source.
- **The documentation never links to the report.** The report is a snapshot for one moment. The documentation lives on and must not depend on it.

## In a story report

- The `sources` field of a section shows in the working view only. A `working-note` block may also name sources, because it shows in the working view only.
- Content without any source gets no source line, and the working view shows "No source yet" in red. Do not write such content without asking. In the comment loop, a comment that asks for content without a source gets a question instead of a fix.
- A missing diagram gets a `placeholder` block, so the reader sees that something will come.
