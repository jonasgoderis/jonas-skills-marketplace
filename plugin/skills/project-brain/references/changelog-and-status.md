# Changelog and status block

## Changelog entry

One entry per working session or refresh, at the top of `00_CHANGELOG.md`. Short: a reader should see in ten seconds what changed and what needs them.

```
## 2026-11-12 16:40 · brief version 2 read; scope note updated
- New: IN-02 `Input/brief v2.docx`, read in part (chapters 1 to 3).
- Updated: `notes/scope.md` (the portal is now in phase 2 [IN-02 §2.1]); IN-01's old scope line moved to Superseded.
- Conflict added: C3, delivery date [IN-01 §4] vs [IN-02 §4].
- Folder check: no other new or changed files.
- Copies: `deliverables/proposal.docx` is stale (scope note changed); Confluence page 4417 in line.
- Needs a person: C3; who decides the delivery date? Publish the proposal again?
```

- The heading carries the date, the time and a few words on what happened.
- "New", "Updated", "Conflict added", "Folder check" and "Needs a person" are the usual lines. Leave out the ones with nothing to say.
- When `00_PUBLISHED.md` exists, add a "Copies" line with every copy that is not "in line", and repeat it under "Needs a person".
- "Needs a person" is the most useful line. Write it even when the answer is "nothing".
- If a handoff skill also wrote a file this session, add one line: `Handoff: <path>`.

## Status block

The status block sits near the top of `00_START_HERE.md`. It answers "where are we?" in a few bullets.

```
## Status on 12 November 2026
- Deadline: proposal due Fri 20 Nov, 12:00 [IN-01 §9].
- Scope: portal in phase 2 [IN-02 §2.1]; see conflict C3 on the date.
- Waiting for: the client's answers to our 12 questions (asked 6 Nov).
- Next: draft of chapter 3 by Tue 17 Nov (owner: Sam Lee).
```

- Put the date of the status in the heading.
- Cite sources, as everywhere else.
- When a line stops being true, change it. If the old line mattered, move it under "Superseded" at the bottom of the page with the date.
