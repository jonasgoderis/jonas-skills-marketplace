# Published copies: <project name>

The ledger. One row per copy of a note made for other people: a Confluence page or a file such as a Word document or an HTML report. The note in this brain is the master. This file is the only place that records which copy comes from which note. It stays local. The copies themselves never refer to this brain.

A change can start in the master or in any copy. A change in a copy (a comment, a tracked change, a direct edit) is brought into the master first and then sent to every copy (the reconcile mode).

Fill in the fingerprints with `scripts/sync-check.sh --record <master> [<copy>]`. Check every row with `scripts/sync-check.sh 00_PUBLISHED.md`.

States: `in line`, `copy is stale`, `copy was edited`, `both changed`, `missing`, `diverged (owner: <name>)`. A diverged copy was handed over or edited on purpose and is now its own master; it is not checked any more.

| Master | Copy | Kind | Audience | Master fingerprint at publish | Copy version at publish | Published | By | State |
|---|---|---|---|---|---|---|---|---|

## Reconcile log
Newest first. One line per reconcile: date, where the change requests came from, what was applied, what went to open-questions.md, which copies were republished.
