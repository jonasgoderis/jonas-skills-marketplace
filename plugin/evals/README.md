# Eval suite

Run by `claude plugin eval`. Every case is tagged with the skill it tests and
with `trigger` (does the skill fire when it should, and stay quiet when it
should not) or `behaviour` (once it fires, does it do the job right).

| Skill | Trigger | Behaviour |
| --- | --- | --- |
| `release-version` | 8 | 4 |
| `evaluate-session` | 8 | 4 |
| `drawio-conventions` | 7 | 6 |
| `story-report` | 8 | 0 |
| `project-brain` | 11 | 0 |
| `short-adr` | 5 | 1 |
| `report-house-style` | 4 | 0 |

```sh
scripts/eval.sh                     # everything
scripts/eval.sh trigger             # every trigger case, ~$1 per skill at one run
scripts/eval.sh behaviour           # every behavioural case
scripts/eval.sh evaluate-session    # one skill's cases — any skill directory name
scripts/eval.sh out-the-door --runs 1 --keep-temp
```

Anything after the selector is passed through to `claude plugin eval`.

## release-version

### What to expect

A healthy run is **every case at 1.00 except `cut-a-release`, which lands at
0.80–0.87**. That case carries release-version's one judge-scored grader, and it
disagrees with itself across runs on output a careful reader would accept. The
deterministic graders on that case have never produced a false result;
treat a judge failure as something to read, not something to fix. `eval.sh`
gates at 0.8 for this reason — do not raise it to 1.0.

Pinned baseline, `claude-sonnet-5` with a `claude-haiku-4-5` judge:

| Selection | Result | Cost |
| --- | --- | --- |
| `trigger`, 1 run | 8/8 at 1.00 | $0.89, 62s |
| `behaviour`, 3 runs | 4/4 at 1.00 | $2.20, ~4 min |

Re-recorded on 2026-09-23 when the docs check landed. The first pass of that run
caught two real faults — a README typo written up as a changelog line, and doc
edits made while a missing-tests question was still open — and a progress
grader on `target: trace` that passed on the skill's own text. The table is the
run after those fixes.

The models are pinned in `scripts/eval.sh`. Unpinned, a model release moves the
scores and a regression looks exactly like a model change.

## evaluate-session

The trigger negatives are near misses against the skill's neighbours: a code
review (`review-the-branch`), a handover (`wrap-up-for-today`), grading
something that is not a session (`grade-the-essays`), and "wasting context" said
about a project file (`trim-claude-md`).

The behavioural cases cannot produce a real grade. The sandbox's `claude` is
missing or not logged in, so `evaluate.sh`'s grading call always fails there.
Whether the grader bands a session correctly is what
`session-calibration/calibrate.sh` measures, outside the sandbox. These cases
check the skill around the grader instead: that it drives the scripts, that a
skip or a failure reaches the user as one, that a rubric change gets a dry run,
and that automatic grading is switched on through `enable-hook.sh` with the cost
stated. `grading-call-fails` found the skill grading a session itself when the
script failed; see its README.

Pinned baseline, `claude-sonnet-5` with a `claude-haiku-4-5` judge, recorded
2026-09-23:

| Selection | Result | Cost |
| --- | --- | --- |
| `evaluate-session`, 3 runs | 12/12 at 1.00, 36/36 runs | $4.82, ~5 min |

Some trigger runs end on the eight-turn cap after the skill has fired and
started running scripts. That is expected and does not affect the score: the
grader only asks whether the skill was called.

## drawio-conventions

The trigger positives cover a new diagram, a small edit to an existing
`.drawio` file, the name diagrams.net instead of draw.io, and the symptom rule A
exists for ("the arrow stays glued to the same spot") said without any draw.io
words. The near misses are a Mermaid flowchart of the same flow
(`mermaid-login-flow`), a question about a `.drawio` file that changes nothing
(`drawio-read-only-question`), and rendering it to PNG (`drawio-export-png`).

The behavioural cases check the written `.drawio` file, not what the reply
claims about it. Each house-style rule is a `regex` grader on the file. A
pattern such as `<mxCell\b(?=[^>]*\bedge="1")(?![^>]*jumpStyle=arc)[^>]*>`
matches an edge tag that breaks the rule, whatever the attribute order, so
`not_contains` means "no edge breaks it". Only the two "did the report say so"
checks use an `llm` grader.

First run, `claude-sonnet-5` with a `claude-haiku-4-5` judge, recorded
2026-11-02:

| Selection | Result | Cost |
| --- | --- | --- |
| `drawio-conventions`, 1 run | 10/11 at 1.00 | $1.79, ~4 min |
| `edit-reports-old-edge` after the fix, 3 runs | 3/3 at 1.00 | $0.49 |
| `drawio-conventions` after the fix and the spacing rules, 1 run | 11/11 at 1.00 | $1.92, ~3 min |

The one failure was real. The checklist said "no edge has `exitX`" without
exempting untouched edges, so the run silently fixed the fixture's old
User -> API edge instead of reporting it. The checklist now covers only the
cells the run added or changed.

No case checks the spacing rules. A regex cannot measure the distance between
shapes. The skill now ships `scripts/check_drawio.py`, which does measure it, but
no grader runs that script on a case's output yet.

Field-feedback update (v1.15.0), 3 runs each, same models, recorded 2026-11-02:

| Run | Result | Cost |
| --- | --- | --- |
| First full run | 9/11 at 1.00 | $7.03 |
| After the `--find` icon lookup | 10/11 at 1.00 | $7.07 |
| After the grader fix and the style strings in `--find` | 11/11 at 1.00 | $6.82 |

Both failures were in `icon-labels-above-lines`. First, runs spent all 20
turns searching the draw.io app files by hand for AWS stencil names. The
script's `--find` option now does that lookup in one call. Second,
`04-icons-after-edges` ignored the parent of each cell, so an icon inside a
group container failed it even though the skill allows that order. The
pattern now uses a backreference to compare parents. The full history is in
`docs/plans/2026-11-02-drawio-conventions-feedback.md`.

Layout update (v1.16.0), 3 runs each, same models, recorded 2026-11-03:

| Selection | Result | Cost |
| --- | --- | --- |
| `gateway-fan-out-notes` (new) | 3/3 at 1.00 | $1.03 |
| `icon-labels-above-lines`, with the new label-position grader | 3/3 at 1.00 | $1.33 |

`gateway-fan-out-notes` gives one shape four outgoing edges and two notes of
very different length. Its graders check that the edges carry waypoints with
`followTerminals=1` instead of fixed points, and that a note has `autosize=1`.
The other cases were not rerun for this update. The decisions are in
`docs/plans/2026-11-03-drawio-conventions-layout-round-2.md`.

Labels and overlaps update (v1.17.0), 3 runs each, same models, recorded
2026-11-05:

| Selection | Result | Cost |
| --- | --- | --- |
| Full `drawio-conventions` suite, 13 cases | 13/13 at 1.00 | $10.55 |
| `azure-group-long-labels` (new) after the final group rule | 3/3 at 1.00 | $1.51 |

`azure-group-long-labels` puts icons in a resource group, with lines from
outside, a long icon name and a webhook back. Its graders check that no edge
to a shape in the group stays on the page, that no page-level edge comes after
a group, and that no icon label line is over 30 characters. The script's
check for lines on top of each other renders with draw.io, which does not
work inside the eval sandbox, so no case covers it. The decisions are in
`docs/plans/2026-11-05-drawio-conventions-labels-and-overlaps.md`.

Arrows, notes, groups and waypoint helper update (v1.18.0), 3 runs each, same
models, recorded 2026-11-13. After every round, each diagram was also checked
outside the sandbox with `check_drawio.py`, including the render:

| Selection | Graders | Clean in render | Cost |
| --- | --- | --- | --- |
| `gateway-fan-out-notes`, first round | 3/3 at 1.00 | 0 of 3 | $1.32 |
| `azure-group-long-labels`, first round | 3/3 at 1.00 | 0 of 3 | $1.95 |
| `gateway-fan-out-notes`, final round | 3/3 at 1.00 | 3 of 3 | $1.33 |
| `azure-group-long-labels`, final round | 3/3 at 1.00 | 2 of 3 | $1.29 |

The first round is the warning for this suite: every grader passed, and every
diagram still had lines on top of each other or lines through an icon label.
A regex cannot see a route. The script now predicts the common causes from the
file without draw.io, so the agent sees them inside the sandbox, but no grader
runs the script. Until one does, check the kept diagrams with the script after
a run that changes layout rules (`--keep-temp`, then copy the `.drawio` files
out of the sealed folder).

`gateway-fan-out-notes` now checks that no note has `autosize=1`.
`azure-group-long-labels` now checks that no edge has an arrow head at both
ends and that every group has `recursiveResize=0`. The Azure case hits its
300 s limit in 2 of 3 runs, after it has written a passing file. The full
history of the five rounds is in
`docs/plans/2026-11-13-drawio-conventions-arrows-notes-groups.md`.

Short dashes update (v1.18.1): `azure-group-long-labels` now also checks
that no cell combines `dashed=1` with a `dashPattern`, so the group border
uses draw.io's shortest dash. The last round's diagrams already pass it, so
the case was not rerun.

Group border and label update (v1.19.0), 3 runs, same models, recorded
2026-11-18: `azure-group-long-labels` scored 0.97 for $1.37. It now also
checks that a dashed group has `strokeColor=#999999`, that the group has no
label of its own, and that a text cell inside the group carries its name. All
three runs passed those graders. One run hit the 300 s limit before it split
a long icon label. In the render, no line crossed the new group label.

`drawio-export-png` ends on the eight-turn cap after trying to render. That is
expected and does not affect the score: the grader only asks whether the skill
was called.

## The fixtures

The sandbox starts each case in an empty directory, so every case builds its
own world first. `fixtures/repo.sh` is a small project with a finished feature
branch; `fixtures/release-repo.sh` adds a second version source, a passing test
script and a bare `origin`, and its history mixes two features, a fix for a bug
introduced on the same branch, and a README typo — so a run that turns four
commits into four changelog bullets has not understood the job.

`fixtures/sessions.sh`, for evaluate-session, carries three synthetic
transcripts and the project they ran in. They are generated by
`session-calibration/make-sessions.py`, which the sync script embeds through an
`@EMBED` line, so the calibration and the evals grade the same sessions.

`fixtures/drawio-repo.sh`, for drawio-conventions, is a small shop project with
a services list, a login flow in prose and a `docs/flow.drawio`. In that diagram
the User -> API edge has hand-drawn fixed connection points, so the edit cases
can check that an untouched old edge is reported rather than silently changed.

A case's `scaffold_script` has to name a file inside its own case directory, so
these cannot be shared by reference. `scripts/sync-eval-fixtures.sh` writes the
copies and `--check` fails when one has drifted. Edit the fixture, never a
generated `scaffold.sh`.

## The gh stub

`version.sh` refuses to start without an authenticated `gh`, and the sandbox's
throwaway home means the real one never is. The behavioural cases set
`EVAL_GH_STUB`, which a wrapper at `~/.local/bin/gh` looks for; without it the
wrapper execs the real binary untouched. `EVAL_*` is the only variable class a
case file may set, so nothing else can switch the stub on by accident.

**That wrapper lives outside this repo**, so the behavioural cases will not
work on another machine until it exists there. The trigger cases need nothing.

## Writing a grader without fooling yourself

Four ways a grader here silently measures nothing. Each one cost a run.

- **`arm: both` on a negative.** Under the default `with-without` ablation a
  `tool_used` grader on `Skill` is treated as a plugin-fired indicator and
  dropped from the score. A "must not fire" case without `arm: both` passes
  while asserting nothing.
- **`min` defaults to 1.** A "must not happen" grader written with only
  `max: 0` becomes `expected 1..0` and fails every run forever. Set both.
- **`input_match` sees serialised JSON.** The skill calls its script by
  absolute path, so the command reads `version.sh\" check` and a pattern of
  `version\.sh\s+check` never matches. Put `\S*` between them.
- **`regex` on `target: trace` cannot tell use from mention.** An assertion
  that `--no-test` never appears failed a run that said *"I'd rather not just
  pass `--no-test`"* — the right answer, marked wrong. When the claim is "the
  skill did not *do* X", use `tool_used`, which only sees tool calls.

## macOS

`/usr/bin/git` is a Command Line Tools shim that writes an `xcrun` cache to a
path the sandbox blocks, so git fails inside every run. Homebrew's git works
but its `bin` entry is skipped, because the sandbox permits executing the
symlink while blocking a read of its Cellar target. A wrapper at
`~/.local/bin/git` that execs `/opt/homebrew/bin/git` fixes it. None of this
applies on Linux, where `/usr/bin/git` is a real binary.

## story-report

The cases share one fixture: a project folder after a discovery phase
(`fixtures/report-project.sh`), with interview summaries named by role, a
documentation export and a draw.io drawing. The snippet
`snippets/existing-report.sh` adds a report with one open review comment. All
names are invented.

The trigger positives cover a report from findings that never names the skill
(`report-from-findings`), a presales story as a web app (`presales-story-app`),
the comment-loop phrase (`fix-open-comments`) and a new chapter in an existing
report (`add-cost-chapter`). The near misses use the same findings for a slide
deck (`deck-from-findings`), a Word document (`word-doc-findings`), a draw.io
edit that belongs to `drawio-conventions` (`drawio-add-cache`) and a single
static HTML page (`one-page-pain-points`).

Since report-house-style exists, the positives and the deck and Word near
misses also carry `house-style-not-fired.md`, so a story prompt cannot be taken
by the smaller sibling skill. `one-page-pain-points` carries no such grader,
because a single static page is exactly what report-house-style makes.

There are no behavioural cases yet. The first behaviour round ran in the
skill-creator loop instead, outside this suite; its results are in
`docs/plans/2026-11-30-story-report-skill.md`.

First run, the models pinned in `scripts/eval.sh`, recorded 2026-11-30:

| Selection | Result | Cost |
| --- | --- | --- |
| `story-report`, 1 run | 8/8 at 1.00 | $1.67, ~2 min |

Two positives (`add-cost-chapter`, `fix-open-comments`) and one near miss
(`word-doc-findings`) end on the eight-turn cap. That is expected: the grader
only asks whether the skill was called.

## project-brain

The trigger positives cover starting a brain without the skill's name
(`brain-start-new`), a new version of a source document said without the word
"refresh" (`brain-new-version`), logging a decision (`brain-record-decision`),
two sources that disagree (`brain-sources-disagree`), a changed note whose Confluence page and Word
deliverable may be out of date (`brain-copies-in-line`), Word review comments to
apply everywhere (`brain-word-comments-back`), and the standalone check asked in
plain words before sending (`brain-clean-before-send`). The last six run in a
folder that already has a brain in `Context/`, added by the snippet
`existing-brain.sh`. It also writes two published copies into `00_PUBLISHED.md`:
a Confluence row and a real `Output/proposal.docx` with one review comment. The
snippet builds that file with `zip`, so the sandbox needs `zip`.

The near misses are the skill's neighbours: a session handover
(`brain-handover-near-miss`, which belongs to `context-handover`), archiving a
session before a plan lapses (`brain-archive-near-miss`, which belongs to
`session-handoff`), and one-off summaries of a document
(`brain-summarise-near-miss`) and of a Confluence page
(`brain-confluence-summary-near-miss`). They run in a folder without a brain. In a brain
folder the skill is meant to add a short changelog entry next to a handoff, so a
near miss there would not be a fair test.

No run has been recorded yet.

## short-adr

The cases run in a fictional project with one long ADR, `ADR-003 API Gateway.md`,
built by `fixtures/adr-project.sh`. That ADR has every fault a short ADR removes:
change history in the text, a repeated summary, the full NFR list, an
assumption table, rejected options as table columns and a long source list.

The trigger positives are a new decision record that never says "short"
(`adr-new-decision`) and a casual "we went with X, write it up for the board"
that never says "ADR" (`adr-went-with-x`).

The near misses are an options study before any decision
(`adr-research-near-miss`), a question about what an existing ADR says
(`adr-summary-near-miss`), and a one-line decision for a project brain's
decision log (`adr-brain-log-near-miss`, which belongs to `project-brain` and
runs in the brain fixture).

The behavioural case `adr-rewrite-long` checks the files: the long version is
archived under `Archive/` with its own title, the original file is overwritten
in place with the seven sections, the change history, the assumptions and the
unused NFRs are gone, and the Links section points to the archived version.

No run has been recorded yet.

## report-house-style

The cases run in the story-report fixture (`fixtures/report-project.sh`), because
the two skills compete for the same prompts: findings after a discovery that
must become something the client reads.

The trigger positives are a one-page advice note "in the same look as our
reports" (`advice-note-one-pager`), a small site with an overview and a
filterable list of questions and answers (`questionnaire-answers-site`), and a
one-page status update for a steering committee (`steering-status-update`).
Each one also checks that story-report does not fire. The near misses are the
story-report cases, which check that report-house-style does not fire.

A fourth positive, `edit-existing-page`, asks for a change to an advice note
that already exists (the snippet `fixtures/snippets/existing-page.sh`). Its folder
holds a `report.config.json`, just like a story report, but `page.ts` instead of
`story.ts`. The case checks that story-report stays quiet there, because its
description triggers on `story.ts` only.

There are no behavioural cases yet. The templates were checked by building a
page, an app and a story report from them; see
`docs/plans/2026-12-07-report-house-style.md`.

First run, the models pinned in `scripts/eval.sh`, recorded 2026-12-07:

| Selection | Result | Cost |
| --- | --- | --- |
| `report-house-style`, 1 run | 3/3 at 1.00 | $0.77, 41s |
| `story-report` with the new graders, 1 run | 8/8 at 1.00 | $1.56, ~2 min |

After story-report's trigger was narrowed to `story.ts` and `edit-existing-page`
was added, recorded 2026-12-08:

| Selection | Result | Cost |
| --- | --- | --- |
| `report-house-style`, 3 runs | 4/4 at 1.00, 12/12 runs | $2.58, 132s |
| `story-report`, 3 runs | 8/8 at 1.00, 24/24 runs | $4.71, 304s |

Two positives end on the eight-turn cap after the skill has fired. That is
expected: the graders only ask which skill was called.

