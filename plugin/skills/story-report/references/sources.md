# Sources

Every section lists where its material comes from. The working view shows the sources, so the team can check a claim before the client reads it.

## What counts as a source

| `where` | What it is | How to write `name` |
| --- | --- | --- |
| `confluence` | A page in the project documentation: Confluence or the wiki the project uses. | The page title. |
| `interview` | A processed interview. | The role of the person, for example "Sales manager". Never the name of the person. |
| `drawio` | A draw.io file of the project. | The path, plus the tab: `Architecture/flows.drawio, tab "Ingestion"`. |
| `file` | Another project file or folder, for example a sample document or a spreadsheet. | The path from the project folder. |

## What never counts as a source

**Personal notes are never named as a source.** That covers a notes vault, a journal and a scratch file of a team member. The rule holds on a page, in a data file and in a code comment. Notes may be where the team keeps its thinking, and the comment loop may update them. But a client must be able to check every source, and notes are not shared with the client. When a fact exists only in notes, ask the user where it is documented, or mark it as missing.

Name interviewed people by role, never by name. An interview is a source of what a role experiences. A name in the report is personal data that the client does not need.

## The report is the only deliverable

The client sees the report and nothing else. So the text the client reads never refers to anything outside the report:

- No phrases about sources, such as "according to the source", "the documentation says", "as documented in Confluence" or "the interviews show". State the fact itself. "Intake takes three weeks" is the sentence, not "According to the interviews, intake takes three weeks."
- No names of the places where the material lives: no Confluence or wiki pages, no notes or vault, no draw.io files, no interview transcripts, no folders, no tickets.
- No links to anything outside the report.

The sources belong in the `sources` field of a section, which only the working view shows. The team checks the claims there. A `working-note` block may also name them, because it shows in the working view only.

The only exceptions are the entries of `project.allowedReferences` in `report.config.json`, for example a clickable prototype. Add an entry only when the user names it. Never add one on your own.

## No traces of how the team decided

The report gives each decision and its reason. It never tells how or when the team came to it: no "this was decided on 12 March", "as agreed in the workshop", "this choice was confirmed" or "we decided earlier". Such a line usually records a choice of one person on the team. The client was not there, so it only confuses them, and it is no reason. Write the decision as a fact of the proposal, with its real reason: "The platform runs on Azure, where the other systems already run." When a decision really was made together with the client and the date matters to them, the user says so.

## Detail and summary

- **The documentation holds the detail. The report holds the summary and the decision.** Do not copy a documentation page into the report. Summarise it, give the decision and its reason, and name the page as the source.
- **The documentation never links to the report.** The report is a snapshot for one moment. The documentation lives on and must not depend on it.

## Missing and generated data

- Data that is still missing gets a visible placeholder: `{{missing: monthly volume, the client sends it}}` in the text, or a `placeholder` block for a missing diagram. The reader sees that something will come. Nobody mistakes a gap for a fact.
- Data generated as an example gets `generated: true` on its block. The page then labels it "Example data, generated for illustration". Never present generated numbers as real.
- Content without any source gets no source line, and the working view shows "No source yet" in red. Do not write such content without asking. In the comment loop, a comment that asks for content without a source gets a question instead of a fix.
