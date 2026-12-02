# Decisions, conflicts and Superseded

## Decided or not

A decision needs three things: what was decided, who decided it, and when. Add the source where it was recorded.

```
| Date | Decision | Who | Source |
|---|---|---|---|
| 2026-11-10 | We bid for lot 1 only | Sam Lee | meeting note `notes/2026-11-10-kickoff.md` |
```

Anything without a named person and a date goes under "Proposed":

```
| Raised | Proposal | By | Status |
|---|---|---|---|
| 2026-11-11 | Use the client's terms for the phases | Ana Ruiz | open |
```

"The team agreed" is not a name. Write the meeting and its date, and who chaired it if known. When a proposal is decided, move it to the decision table with who and when. Leave a line in "Proposed" that says where it went.

## Conflicts between sources

When two sources disagree, keep both. Write the pair in `open-questions.md`:

```
| # | Point | Source A | Source B | Working position |
|---|---|---|---|---|
| C3 | Delivery date | end of March [IN-01 §4] | end of May [IN-02 §4] | proposal: plan for March until the client confirms; asked on 12 Nov |
```

- Cite both sides precisely.
- A working position is allowed. Label it as a proposal, and say who proposed it if it was not you.
- Do not resolve a conflict by quietly using one side in the notes. The notes cite the conflict: "delivery date: see C3".
- When the conflict is settled, say how and by whom, and move the row to "Superseded" at the bottom of the file.

## Superseded

Content is never deleted. When something stops being true:

1. Move it to the `## Superseded` section at the end of its note.
2. Add the date and the reason: `(superseded 2026-11-12: IN-02 moved the portal to phase 2)`.
3. Put the new fact in its place, with its source.

This keeps the history of what was believed, and when. That matters when someone asks why an earlier draft said something else.
