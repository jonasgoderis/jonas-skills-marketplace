---
name: short-adr
description: Write a new Architecture Decision Record (ADR) or rewrite a long one into a short ADR that a decision-maker reads fully in one or two screens — status table, context, decision with its reasons and trade-off, one options table with pros and cons, consequences, open points and links. Use it whenever the user wants to write, draft, shorten, trim, clean up or restructure an ADR, a decision record or an architecture decision page, turn an analysis or a comparison into a decision, "make this ADR readable for the steering committee", or publish an ADR to Confluence or an Obsidian vault. Reach for it too when the user says "AD-", "ADR-", "decision record" or "we chose X over Y, write it up", even without the word "short". Not for a research report or an options study that does not record a decision yet, and not for logging a one-line decision in a project brain's decision log.
---

# Short ADR

A short ADR records three things: what we decided, why, and what we must live with. A decision-maker reads it fully in one or two screens. It is not a proposal and not a research report. The research stays in the sources, or in an archived long version.

Most long ADRs fail the same way. The decision sits on page three, the same summary appears three times, and every NFR (non-functional requirement) is listed even when only two of them decide anything. The structure below removes those failures. Each section exists because a reader asks one question, and each section answers only that question.

## The structure

Seven sections, in this order, and nothing else. `references/example.md` is a complete example. Read it before the first ADR in a session. `assets/template.md` is the empty skeleton.

1. **Status table.** Two columns, one row per field:
   - **Status**: Proposed, Accepted or Superseded. When it is Proposed and points are still open, add the condition to become Accepted: "It becomes Accepted when …". The reader then knows what is still missing.
   - **Date**, **Decision owner** (the person or body that decides, not the author), **Proposed by**.
   - **Replaces**: only when this decision replaces an earlier one. Leave the row out otherwise.
2. **Context.** Two to four sentences that place the decision in the system. Then "N facts drive this decision:" with three or four bullets. Each bullet starts with a bold sentence that states the fact. Mention only the NFRs that decide something, with their ID. Link to design pages instead of explaining the whole system.
3. **Decision.** One short paragraph with the choice in bold. Then "We choose X for N reasons:" with bold-led bullets. End with one sentence: "In return, we accept …". That sentence is the trade-off. It shows the reader that the cost was seen.
4. **Options considered.** One table:
   - Options are columns. The chosen option is the first column.
   - Criteria are rows. The header row and the left column are bold.
   - The first row is **Description**: what the option is, in one or two sentences.
   - Then only the criteria that decide. A criterion where all options score the same decides nothing. Leave it out unless it is a hard requirement the reader will ask about.
   - When cost matters, use **Infrastructure cost per month** and a separate **Operations effort** row. The Operations effort row says that this effort is not in the cost. Readers compare the cost row and forget the people who run the system.
   - The last two rows are **Pros** and **Cons**, one bullet per point in the cell. Markdown uses `➕` / `➖` with `<br>` between the points. Confluence uses the Atlassian `:plus:` and `:minus:` emoji. The converter handles that.
   - An option that fails a hard requirement is not a column. It gets one sentence under "N other options were rejected:", naming the requirement it fails. An option that was dropped early for another clear reason, such as no support in our time zone, goes there too, with that reason.
   - When a source gives no level for a row, such as Operations effort, write what the source says ("Higher than APIM: the team runs the cluster") rather than inventing Low, Medium or High. When a cost covers only production, label the row "(production)".
5. **Consequences.** The concrete work and requirements that follow from the choice. Examples are an idempotent consumer, monitoring and alerts, secret rotation, an operations agreement, the fallback and the replaced earlier decision. Start each bullet with a bold sentence. Do not repeat the cons. A con says what is worse. A consequence says what we now must do about it.
6. **`## Open points`** as a task list (`- [ ]`). If one check can overturn the decision, add a warning panel "If <check> fails, we …". It tells the reader the fallback in advance. For an Accepted decision without open points, the heading is **`## Revisit when`** instead, with three or four triggers. Good triggers come from the assumptions of the long version: "when traffic passes 2 million calls per month".
7. **Links.** Related ADRs, the NFR page, one or two key sources, and the archived long version if one exists. No long source lists.

### Leave out

- Change history in the text. The page or file history keeps it.
- A summary that repeats the decision. The Decision section is the summary.
- Full NFR lists, assumption tables, build and maintenance tables, long source lists.
- Content that belongs to another ADR. Link to that ADR instead.

### Before you write

The facts come from the user, the long version or the project's documents. Do not invent a cost, an NFR ID, a decision owner or a date. When one is missing, ask, or write `TODO: <what is missing>` in the place so the gap stays visible. A decision owner is a named person or body. If nobody has decided, the status is Proposed.

## Writing style

The readers are often not native English speakers. They read on a laptop between meetings.

- Keep sentences short, with at most two ideas each. Do not glue sentences together with a dash or a colon.
- Connect the sentences in a paragraph with linking words such as "because", "so" and "but". A paragraph should not read like a row of separate statements.
- Put the main fact first, then the explanation.
- Write complete sentences with a verb. A table cell may be a short phrase, such as "Yes" or "About $370".
- Explain a technical term in brackets the first time: "idempotent (processing the same message twice gives the same result)".
- No idioms and no metaphors.
- Use the same name for a thing everywhere. If the table says "Azure Service Bus Premium", the reasons do not switch to "ASB".

## Write a new ADR

1. Collect the decision, the options, the deciding facts, the costs and the owner. Ask for what is missing.
2. Copy `assets/template.md` and fill it in. Follow `references/example.md` for tone and length.
3. Run the check (see "Check the result").
4. Write the outputs the project uses (see "Outputs").

## Rewrite a long ADR

The long version stays available, and the links to the ADR keep working.

1. **Archive first.** Copy the long version into an `Archive` folder next to it, titled `<title> (archived long version)`. On Confluence, create a child page under the space's Archive page with the same body. Do this before you change anything. Then nothing is lost if the rewrite goes wrong.
2. **Overwrite the original.** Keep the original file or page, and replace its content with the short version. A new page breaks every link that points to the old one.
3. **List the weight.** Before you write, list every advantage, disadvantage, risk and consequence in the long version that has real weight. Real weight means it could change a reader's mind, costs money or creates work. Keep the list in the scratchpad.
4. Write the short version from the template.
5. **Check coverage.** Go through the list from step 3. Each item is either in the short version (a reason, a table cell, a consequence, an open point) or dropped on purpose. Report the dropped items to the user with the reason, for example "repeated", "no weight for this decision" or "belongs to ADR-004". A silent drop is the main risk of a rewrite.
6. **Check the numbers.** A cost or a ratio often appears three times: in a reason, in the table and in a consequence or the warning panel. All three must agree, and "about five times cheaper" must match the table. The check script lists every number per section to make this quick.
7. Link the archived long version under Links.

A rewrite is not always much shorter in words. It is shorter to read, because the decision comes first and nothing is said twice. If the result still runs past two screens, cut the Pros and Cons cells first. They tend to repeat the reasons and the criteria rows.

## Check the result

```bash
python3 scripts/check_short_adr.py <adr.md>
```

The script checks the section order, the status table, the counts ("three facts" against three bullets, "four reasons" against four bullets, "two other options" against two bullets), the options table rows and the absence of frontmatter. It ends with every number per section, for the consistency check in step 6. Errors must be fixed. Read the warnings and decide. The script cannot judge the writing. Read the ADR once as the decision-maker would.

## Outputs

Write the same content to every place the project keeps its ADRs. Write the Markdown version first. It is the source, and the other formats are generated from it.

- **Markdown or Obsidian vault.** No frontmatter. In an Obsidian vault (the folder has `.obsidian/`), link related notes with `[[wikilinks]]`. Elsewhere use normal Markdown links. Keep the project's file naming, for example `ADR-001 Message Queue.md`.
- **Confluence.** Convert the Markdown with the bundled converter, then create or update the page through the Atlassian connector:

  ```bash
  python3 scripts/md_to_confluence.py <adr.md> \
      --link "ADR-004 Portability Layer=https://…/pages/123" > page.html
  ```

  Wikilinks have no meaning on Confluence. Map each one to its Confluence page with `--link "Note name=URL"`. An unmapped wikilink becomes plain text, and the script names it on stderr. The Confluence page must stand on its own: no local paths and no links to files its readers cannot open. `references/confluence.md` describes the markup and the archive step.

  A Confluence page is outbound. Before the first publish of a page, show the user the title and the space, and check the content for credentials and personal data. A decision owner's name is expected. A phone number or an e-mail address is not.

If the folder is a project brain (its `CLAUDE.md` says so), the Markdown note is the master and the Confluence page is a copy. Record the copy in the brain's ledger as the project-brain skill describes, not in the ADR itself.

## Files

- `assets/template.md`: the empty skeleton.
- `references/example.md`: a complete short ADR (a message queue choice for a fictional company).
- `references/confluence.md`: the Confluence markup, the archive step and the publish steps.
- `scripts/check_short_adr.py`: the structure, count and number check.
- `scripts/md_to_confluence.py`: Markdown to Confluence HTML.
