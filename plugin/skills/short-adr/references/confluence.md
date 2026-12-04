# Confluence

`scripts/md_to_confluence.py` produces the page body from the Markdown note. Use it rather than writing the HTML by hand, so the page and the note carry the same text. This file explains what the converter produces, so you can check the page and fix a page that someone edited by hand.

## Page title

Use the ADR ID and a question or a short subject: `ADR-001 – Message queue: Azure Service Bus or RabbitMQ`. Keep the title when you rewrite the page. The page ID, not the title, carries the links, but people search by title.

## Markup the converter produces

This is the HTML format that the Atlassian connector reads and writes (`content_format: html`).

| Markdown | Confluence HTML |
|---|---|
| Status cell `Proposed. It becomes …` | `<span data-type="status" data-color="blue" data-status-style="bold">PROPOSED</span>` followed by a `<p>` with the rest. Accepted is `green`, Superseded is `neutral`. |
| Date cell `December 3, 2026` | `<time datetime="2026-12-03">December 3, 2026</time>` |
| Status table | No header row. Each row is `<th>` (the field) and `<td>` (the value). |
| Options table | `<thead>` with an empty first cell and the bold option names. Each body row starts with a bold `<th>`. |
| `➕ text` / `➖ text` in a cell | A `<ul>` in the cell. Each point starts with `<span data-type="emoji" data-shortname=":plus:" data-emoji-id="atlassian-plus" data-emoji-text=":plus:">:plus:</span>` (or `minus`). |
| `- [ ] text` | `<ul data-type="task-list"><li data-type="task-item"><input type="checkbox"> text</li></ul>`. A done item has `checked`. |
| `> [!warning] Title` + body | `<div data-type="panel-warning"><p><strong>Title</strong>, body</p></div>`. `[!info]`, `[!note]` and `[!tip]` map to `panel-info`, `panel-note` and `panel-success`. |
| `[[Note name]]` | The Confluence link given with `--link "Note name=URL"`, else the plain name. |

## Publish steps

1. Find the target. For an update, read the page with `getConfluenceContent` (`detail: full`, `content_format: html`). Note the version.
2. For a rewrite, archive first: create a page titled `<title> (archived long version)` under the space's Archive page, with the current body unchanged. Create the Archive page if the space has none, and ask the user where it goes.
3. Convert the note and check the output for local paths. A link to a file on someone's laptop does not work for a reader.
4. Show the user the title, the space and whether it is a create or an update. Then call `updateConfluenceContent` (or `createConfluenceContent`) with the converted body. Use a version message that says what changed, for example "Short ADR format. The long version is in the archive." The page history replaces the change history that the ADR text no longer carries.
5. Read the page back once and compare the number of table rows and bullets with the note.
