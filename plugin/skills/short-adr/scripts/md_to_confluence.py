#!/usr/bin/env python3
"""Convert a short ADR in Markdown to Confluence HTML.

Usage:
  md_to_confluence.py <adr.md> [--link "Note name=URL" ...] > page.html

It handles the Markdown a short ADR uses and nothing more: level-2 headings,
paragraphs, bullet lists, task lists, pipe tables, an Obsidian callout
(> [!warning] Title), **bold**, `code`, [text](url), [[wikilinks]] and <br>.
Output is the HTML format the Atlassian connector reads and writes.

A [[wikilink]] has no meaning on Confluence. Map it with --link; an unmapped
one becomes plain text and is reported on stderr.
"""
import argparse
import html
import re
import sys
from datetime import datetime

STATUS_COLOURS = {"PROPOSED": "blue", "ACCEPTED": "green", "SUPERSEDED": "neutral"}
PANELS = {"warning": "panel-warning", "caution": "panel-warning",
          "danger": "panel-error", "info": "panel-info", "note": "panel-note",
          "tip": "panel-success", "success": "panel-success"}
EMOJI = {"➕": "plus", "➖": "minus"}

links = {}
unmapped = []


def emoji(name):
    return (f'<span data-type="emoji" data-shortname=":{name}:" '
            f'data-emoji-id="atlassian-{name}" data-emoji-text=":{name}:">'
            f':{name}:</span>')


def inline(text):
    """Inline Markdown to HTML. Escapes first, then adds tags."""
    out, pos = [], 0
    token = re.compile(r"\[\[([^\]|]+)(?:\|([^\]]+))?\]\]|\[([^\]]+)\]\(([^)]+)\)|`([^`]+)`")
    for m in token.finditer(text):
        out.append(_marks(text[pos:m.start()]))
        if m.group(1):
            target, label = m.group(1).strip(), (m.group(2) or m.group(1)).strip()
            if target in links:
                url = html.escape(links[target], quote=True)
                out.append(f'<a href="{url}">{_marks(label)}</a>')
            else:
                if target not in unmapped:
                    unmapped.append(target)
                out.append(_marks(label))
        elif m.group(3):
            url = html.escape(m.group(4), quote=True)
            out.append(f'<a href="{url}">{_marks(m.group(3))}</a>')
        else:
            out.append(f"<code>{html.escape(m.group(5))}</code>")
        pos = m.end()
    out.append(_marks(text[pos:]))
    return "".join(out)


def _marks(text):
    text = html.escape(text, quote=False)
    text = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", text)
    for char, name in EMOJI.items():
        text = text.replace(char, emoji(name))
    return text


def date_cell(value):
    for fmt in ("%B %d, %Y", "%d %B %Y", "%Y-%m-%d"):
        try:
            iso = datetime.strptime(value.strip(), fmt).strftime("%Y-%m-%d")
            return f'<p><time datetime="{iso}">{html.escape(value.strip())}</time></p>'
        except ValueError:
            continue
    return f"<p>{inline(value)}</p>"


def status_cell(value):
    m = re.match(r"\s*(Proposed|Accepted|Superseded)\b\.?\s*(.*)", value, re.I)
    if not m:
        return f"<p>{inline(value)}</p>"
    word = m.group(1).upper()
    lozenge = (f'<span data-type="status" data-color="{STATUS_COLOURS[word]}" '
               f'data-status-style="bold">{word}</span>')
    rest = f"<p>{inline(m.group(2))}</p>" if m.group(2).strip() else ""
    return f"<p>{lozenge}</p>{rest}"


def cell(value):
    """A table cell. Several ➕/➖ points separated by <br> become a list."""
    parts = [p.strip() for p in re.split(r"<br\s*/?>", value) if p.strip()]
    if len(parts) > 1 or (parts and parts[0][:1] in EMOJI):
        items = "".join(f"<li><p>{inline(p)}</p></li>" for p in parts)
        return f"<ul>{items}</ul>"
    return f"<p>{inline(value)}</p>"


def split_row(line):
    return [c.strip() for c in line.strip().strip("|").split("|")]


def table(rows):
    header, body = rows[0], rows[1:]
    is_status = [c.replace("*", "").strip().lower() for c in header] in (
        ["field", "value"], ["", ""])
    if is_status:
        out = []
        for r in body:
            field = r[0].replace("*", "").strip()
            value = r[1] if len(r) > 1 else ""
            if field == "Status":
                content = status_cell(value)
            elif field == "Date":
                content = date_cell(value)
            else:
                content = f"<p>{inline(value)}</p>"
            out.append(f"<tr><th><p>{html.escape(field)}</p></th><td>{content}</td></tr>")
        return f"<table><tbody>{''.join(out)}</tbody></table>"
    head = "".join(f"<th><p>{inline(c)}</p></th>" for c in header)
    out = []
    for r in body:
        first = r[0] if r[0].startswith("**") else f"**{r[0]}**"
        cells = "".join(f"<td>{cell(c)}</td>" for c in r[1:])
        out.append(f"<tr><th><p>{inline(first)}</p></th>{cells}</tr>")
    return f"<table><thead><tr>{head}</tr></thead><tbody>{''.join(out)}</tbody></table>"


def callout(lines):
    m = re.match(r">\s*\[!(\w+)\]\s*(.*)", lines[0])
    kind, title = m.group(1).lower(), m.group(2).strip()
    body = " ".join(l.lstrip(">").strip() for l in lines[1:]).strip()
    panel = PANELS.get(kind, "panel-info")
    if title and body:
        body = body[0].lower() + body[1:] if body[:2] != body[:2].upper() else body
        text = f"<strong>{inline(title)}</strong>, {inline(body)}"
    else:
        text = inline(title or body)
    return f'<div data-type="{panel}"><p>{text}</p></div>'


def convert(text):
    lines = text.splitlines()
    out, i = [], 0
    while i < len(lines):
        line = lines[i]
        s = line.strip()
        if not s:
            i += 1
        elif s.startswith("#"):
            level = len(s) - len(s.lstrip("#"))
            out.append(f"<h{level}>{inline(s[level:].strip())}</h{level}>")
            i += 1
        elif s.startswith("|"):
            rows = []
            while i < len(lines) and lines[i].strip().startswith("|"):
                if not re.match(r"^\s*\|[\s:|-]+\|\s*$", lines[i]):
                    rows.append(split_row(lines[i]))
                i += 1
            out.append(table(rows))
        elif re.match(r">\s*\[!", s):
            block = []
            while i < len(lines) and lines[i].strip().startswith(">"):
                block.append(lines[i].strip())
                i += 1
            out.append(callout(block))
        elif re.match(r"[-*] \[[ xX]\] ", s):
            items = []
            while i < len(lines) and re.match(r"\s*[-*] \[[ xX]\] ", lines[i]):
                m = re.match(r"\s*[-*] \[([ xX])\] (.*)", lines[i])
                checked = " checked" if m.group(1) in "xX" else ""
                items.append(f'<li data-type="task-item"><input type="checkbox"{checked}> '
                             f"{inline(m.group(2))}</li>")
                i += 1
            out.append(f'<ul data-type="task-list">{"".join(items)}</ul>')
        elif re.match(r"[-*] ", s):
            items = []
            while i < len(lines) and re.match(r"\s*[-*] ", lines[i]):
                items.append(f"<li><p>{inline(lines[i].strip()[2:])}</p></li>")
                i += 1
            out.append(f"<ul>{''.join(items)}</ul>")
        else:
            par = []
            while i < len(lines) and lines[i].strip() and not re.match(
                    r"\s*(#|\||>|[-*] )", lines[i]):
                par.append(lines[i].strip())
                i += 1
            out.append(f"<p>{inline(' '.join(par))}</p>")
    return "".join(out)


def main():
    p = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    p.add_argument("file")
    p.add_argument("--link", action="append", default=[],
                   help='map a wikilink to a URL: "Note name=https://…"')
    a = p.parse_args()
    for spec in a.link:
        name, sep, url = spec.partition("=")
        if not sep:
            p.error(f"--link needs 'Note name=URL', got {spec!r}")
        links[name.strip()] = url.strip()
    text = open(a.file, encoding="utf-8").read()
    if text.startswith("---\n"):
        print("note: skipped frontmatter; a short ADR has none", file=sys.stderr)
        text = text.split("\n---\n", 1)[-1]
    sys.stdout.write(convert(text) + "\n")
    for name in unmapped:
        print(f"unmapped wikilink, written as plain text: [[{name}]]", file=sys.stderr)


if __name__ == "__main__":
    main()
