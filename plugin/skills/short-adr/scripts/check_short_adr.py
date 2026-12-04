#!/usr/bin/env python3
"""Check a short ADR in Markdown against the short-adr structure.

Usage: check_short_adr.py <adr.md>

Prints ERROR lines (the structure is broken), WARN lines (read and decide) and
then every number found, grouped by section, so the reader can check that the
costs and ratios agree across the reasons, the table and the consequences.
Exit code 1 when there is at least one error.
"""
import re
import sys

SECTIONS = ["Context", "Decision", "Options considered", "Consequences"]
CLOSING = {"Open points", "Revisit when"}
STATUS_FIELDS = ["Status", "Date", "Decision owner", "Proposed by"]
OPTIONAL_FIELDS = {"Replaces"}
NUMBER_WORDS = {
    "one": 1, "two": 2, "three": 3, "four": 4, "five": 5, "six": 6,
    "seven": 7, "eight": 8, "nine": 9, "ten": 10,
}
LONG_WORDS = 1400  # roughly two laptop screens, the table included

errors, warnings = [], []


def err(msg):
    errors.append(msg)


def warn(msg):
    warnings.append(msg)


def plain(cell):
    """Cell text without bold markers and surrounding spaces."""
    return cell.replace("**", "").strip()


def split_row(line):
    return [c.strip() for c in line.strip().strip("|").split("|")]


def tables(lines):
    """Yield tables as lists of rows (header first, separator dropped)."""
    block = []
    for line in lines + [""]:
        if line.strip().startswith("|"):
            block.append(line)
            continue
        if block:
            rows = [split_row(r) for r in block
                    if not re.match(r"^\s*\|[\s:|-]+\|\s*$", r)]
            yield rows
            block = []


def as_number(word):
    word = word.lower()
    return int(word) if word.isdigit() else NUMBER_WORDS.get(word)


def bullets_after(lines, index):
    """Count the top-level bullets that follow line `index`."""
    count, started = 0, False
    for line in lines[index + 1:]:
        if re.match(r"^[-*] ", line):
            count, started = count + 1, True
        elif line.strip() == "" and not started:
            continue
        elif line.startswith((" ", "\t")) and started:
            continue
        else:
            break
    return count


def check_count(lines, pattern, what):
    found = False
    for i, line in enumerate(lines):
        m = re.search(pattern, line, re.IGNORECASE)
        if not m:
            continue
        found = True
        claimed = as_number(m.group(1))
        actual = bullets_after(lines, i)
        if claimed is None:
            warn(f"cannot read the number in '{line.strip()}'")
        elif claimed != actual:
            err(f"'{line.strip()}' announces {claimed} {what}, "
                f"but {actual} bullet(s) follow")
    return found


def main(path):
    text = open(path, encoding="utf-8").read()
    lines = text.splitlines()

    if lines and lines[0].strip() == "---":
        err("the file starts with frontmatter; a short ADR has none")

    # Sections and their order.
    heads = [(i, l[3:].strip()) for i, l in enumerate(lines) if l.startswith("## ")]
    names = [h for _, h in heads]
    if any(l.startswith("# ") for l in lines):
        warn("a level-1 heading is present; the file name or page title is the title")
    expected = SECTIONS[:]
    rest = [n for n in names if n not in SECTIONS]
    closing = [n for n in rest if n in CLOSING]
    extra = [n for n in rest if n not in CLOSING and n != "Links"]
    for n in extra:
        err(f"unexpected section '## {n}'")
    for n in SECTIONS + ["Links"]:
        if n not in names:
            err(f"missing section '## {n}'")
    if not closing:
        err("missing '## Open points' or '## Revisit when'")
    order = [n for n in names if n in SECTIONS or n in CLOSING or n == "Links"]
    wanted = expected + closing + ["Links"]
    if [n for n in order if n in wanted] != [n for n in wanted if n in order]:
        err("sections are out of order; expected: " + ", ".join(wanted))

    def section(name):
        for k, (i, h) in enumerate(heads):
            if h == name:
                end = heads[k + 1][0] if k + 1 < len(heads) else len(lines)
                return lines[i + 1:end], i + 1
        return [], 0

    first = heads[0][0] if heads else len(lines)
    head_lines = lines[:first]

    # Status table.
    status_tables = list(tables(head_lines))
    if not status_tables:
        err("no status table before the first section")
    else:
        rows = status_tables[0]
        if rows and [plain(c).lower() for c in rows[0]] in (["field", "value"], ["", ""]):
            rows = rows[1:]
        fields = {plain(r[0]): plain(r[1]) if len(r) > 1 else "" for r in rows}
        for f in STATUS_FIELDS:
            if f not in fields:
                err(f"status table has no '{f}' row")
            elif not fields[f] or "<" in fields[f]:
                warn(f"status table row '{f}' is empty or still a placeholder")
        for f in fields:
            if f not in STATUS_FIELDS and f not in OPTIONAL_FIELDS:
                warn(f"status table has an extra row '{f}'")
        status = fields.get("Status", "")
        word = status.split(".")[0].split()[0] if status.split() else ""
        if word not in ("Proposed", "Accepted", "Superseded"):
            err(f"status '{word}' is not Proposed, Accepted or Superseded")
        if word == "Proposed" and "Open points" in names and "Accepted when" not in status:
            warn("status is Proposed with open points, but does not say "
                 "'It becomes Accepted when …'")

    # Context.
    ctx, _ = section("Context")
    if ctx and not check_count(ctx, r"^(\w+) facts? drives? this decision", "facts"):
        err("Context has no 'N facts drive this decision:' line")
    for i, line in enumerate(ctx):
        m = re.search(r"^(\w+) facts? drives?", line, re.IGNORECASE)
        if m and as_number(m.group(1)) not in (3, 4):
            warn("Context should have three or four deciding facts")

    # Decision.
    dec, _ = section("Decision")
    if dec:
        first_par = next((l for l in dec if l.strip()), "")
        if "**" not in first_par:
            err("the first Decision paragraph does not put the choice in bold")
        if not check_count(dec, r"for (\w+) reasons?", "reasons"):
            err("Decision has no 'We choose X for N reasons:' line")
        if not any(l.strip().startswith("In return, we accept") for l in dec):
            err("Decision does not end with 'In return, we accept …'")

    # Options considered.
    opt, _ = section("Options considered")
    if opt:
        opt_tables = list(tables(opt))
        if len(opt_tables) != 1:
            err(f"Options considered has {len(opt_tables)} tables; expected one")
        if opt_tables:
            rows = opt_tables[0]
            header, body = rows[0], rows[1:]
            if plain(header[0]):
                warn("the first header cell of the options table should be empty")
            if len(header) < 3:
                warn("the options table has fewer than two options")
            if any(c and not c.startswith("**") for c in header[1:]):
                err("the option names in the header row are not bold")
            labels = [plain(r[0]) for r in body]
            if any(r[0] and not r[0].startswith("**") for r in body):
                err("the left column of the options table is not bold")
            if not labels or labels[0] != "Description":
                err("the first row of the options table is not 'Description'")
            if labels[-2:] != ["Pros", "Cons"]:
                err("the last two rows of the options table are not 'Pros' and 'Cons'")
            for r in body:
                for cell in r[1:]:
                    if plain(r[0]) == "Pros" and cell and "➕" not in cell:
                        err("a Pros cell has no ➕ points")
                    if plain(r[0]) == "Cons" and cell and "➖" not in cell:
                        err("a Cons cell has no ➖ points")
            cost = [l for l in labels if l.startswith("Infrastructure cost per month")]
            effort = "Operations effort" in labels
            if cost and not effort:
                err("there is an infrastructure cost row but no 'Operations effort' row")
            if effort:
                row = body[labels.index("Operations effort")]
                if not any("not" in c and "cost" in c for c in row[1:]):
                    warn("the Operations effort row should say the effort is not in the cost")
            if not cost:
                warn("no 'Infrastructure cost per month' row; fine only if cost does not decide")
        check_count(opt, r"^(\w+) other options? (?:was|were) rejected", "rejected options")

    # Consequences.
    con, _ = section("Consequences")
    if con and not any(re.match(r"^[-*] ", l) for l in con):
        err("Consequences has no bullets")

    # Open points.
    op, _ = section("Open points")
    if op and not any(re.match(r"^[-*] \[[ xX]\]", l) for l in op):
        warn("Open points is not a task list ('- [ ] …')")
    rv, _ = section("Revisit when")
    if rv:
        n = sum(1 for l in rv if re.match(r"^[-*] ", l))
        if not 3 <= n <= 4:
            warn(f"Revisit when has {n} triggers; three or four is the aim")

    # Things to leave out.
    for i, l in enumerate(lines):
        if re.search(r"\b(change history|version history|revision history)\b", l, re.I):
            warn(f"line {i + 1} mentions a change history; the page history keeps it")
        if re.search(r"\bTODO\b|<(?!br\s*/?>)[A-Za-z][^>]*>", l):
            warn(f"line {i + 1} still has a TODO or a placeholder")

    words = len(re.findall(r"\w+", text))
    if words > LONG_WORDS:
        warn(f"{words} words; above about {LONG_WORDS} the ADR no longer fits two screens")

    # Report.
    for e in errors:
        print(f"ERROR {e}")
    for w in warnings:
        print(f"WARN  {w}")
    print(f"\n{len(errors)} error(s), {len(warnings)} warning(s), {words} words.")

    print("\nNumbers by section (check that they agree):")
    pattern = re.compile(
        r"(?:[$€£]\s?\d[\d,.]*\s?[kKmM]?|\d[\d,.]*\s?(?:%|percent|EUR|USD)"
        r"|\b(?:\w+) times\b|\b\d[\d,.]*\s?(?:per \w+|/\s?\w+))")
    bounds = [("Status table", 0, first)] + [
        (h, i, heads[k + 1][0] if k + 1 < len(heads) else len(lines))
        for k, (i, h) in enumerate(heads)]
    for name, start, end in bounds:
        found = []
        for l in lines[start:end]:
            found += [m.group(0).strip() for m in pattern.finditer(l)]
        if found:
            print(f"  {name}: " + "; ".join(found))
    return 1 if errors else 0


if __name__ == "__main__":
    if len(sys.argv) != 2:
        print(__doc__.strip())
        sys.exit(2)
    sys.exit(main(sys.argv[1]))
