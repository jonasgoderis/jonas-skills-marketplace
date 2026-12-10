# Changelog


## [1.25.0] - 2026-12-10

### Added

- **project-brain**: a project can connect the user's own brain and a brain shared with a team at the same time. The skill runs its modes only on the user's own brain, reads the shared brain for context, cites it with a prefix, and proposes what should go to the shared brain instead of writing it there. The file names no longer decide whose brain a folder is, because a shared brain may use the same ones.
- **project-brain**: a brain inside an Obsidian vault gets a copy of the vault rules as `00_VAULT_RULES.md`. A session that sees only the project folder cannot reach the vault root, so before this it worked without them. A refresh replaces the copy when the skill carries a newer version.

### Changed

- **project-brain**: the project-instructions block that init prints now has a one-brain and a two-brain version, instead of the one-folder and two-folder versions. Both name the brain folder and a work folder for generated files. Init asks which folders are connected and prints the matching block.

## [1.24.1] - 2026-12-10

### Changed

- **project-brain**: the project-instructions block that init prints now has a two-folder version. When the brain and the source documents are separate connected folders, such as an Obsidian vault folder and a document folder, the block names both folders and their roles. Before, it assumed one connected folder, and the user had to rewrite it by hand.

## [1.24.0] - 2026-12-10

### Added

- **project-brain**: init offers a short `CLAUDE.md` in the source folder that points to the brain. Without it, a session started in the source folder does not see the brain, and the skill does not fire. Init asks before it writes there, because source folders are read-only by default.

### Fixed

- **project-brain**: init now asks where the brain folder goes, and suggests the Obsidian vault folder when one of the connected folders is in a vault. Before, init never named a folder, so the brain could end up in the folder with the source documents.

## [1.23.0] - 2026-12-08

### Changed

- **project-brain**: a copy for a client no longer cites the client's own documents back to them. It states what we do, names a client document only when that document sets a commitment (by name and version, not the section), and uses at most one pointer to another section per paragraph. The brain's notes and copies for the team keep strict citations. The brain templates and the fallback rules say the same.
- **project-brain**: the check before a copy leaves shows a patterns line, `section [0-9]`, that finds section references still left in a client copy.
- **short-adr**, **story-report** and **report-house-style**: a sentence may now hold up to two ideas, and the sentences in a paragraph connect with linking words such as "because", "so" and "but". The old rule of one idea per sentence made the text choppy.

## [1.22.0] - 2026-12-04

### Added

- **short-adr**: a new skill that writes an Architecture Decision Record (ADR), or rewrites a long one, as a short ADR that a decision-maker reads fully in one or two screens. The ADR has a fixed set of seven sections, an options table with Pros and Cons rows, and a "what we accept in return" sentence.
- **short-adr**: rewriting a long ADR archives the long version first, overwrites the original in place so links keep working, and reports what was dropped and why.
- **short-adr**: a check script verifies the structure and the announced counts, and lists every number per section so costs can be cross-checked. A converter turns the Markdown note into Confluence HTML, so the Obsidian note and the Confluence page carry the same text.
- Six eval cases for short-adr: two trigger positives, three near misses (an options study, a question about an existing ADR, a project-brain decision log) and one behavioural rewrite.

## [1.21.1] - 2026-12-03

### Changed

- story-report: the list "On this page" shows the section numbers and marks the entry the reader is in with an accent line, a light tint and bold text. The section of a marked sub-part is marked too, without the tint. The layout review checks the list at every wide viewport.

## [1.21.0] - 2026-12-02

### Added

- `project-brain`, a skill that keeps a folder of short, sourced notes beside a project's documents: a document index with file sizes to spot new versions, a decision log, open questions and conflicting sources, and a changelog entry per session. It sets up a brain, adds sources, refreshes the brain against the folder (`index-diff.sh`) and closes a session with an updated status block.
- project-brain: publishing renders a standalone copy for its readers, with no references to the notes, local paths or internal document IDs. `standalone-check.sh` stops a copy that still holds one, including in Word comments, headers and footnotes.
- project-brain: a local ledger tracks every copy of the notes (Confluence pages, Word files, web apps). `sync-check.sh` reports stale and edited copies and open Word comments, and `reconcile` brings a change from any copy back through the notes to every copy.

## [1.20.3] - 2026-12-02

### Changed

- story-report: a comment that changes a fact or adds information is synced to the documentation and the notes directly, and to a drawing only after asking. A source of truth that cannot be reached is named in the resolve note (`Source check: not done, …`) instead of being skipped. The report template's `CLAUDE.md` now states the sync rule itself.

## [1.20.2] - 2026-12-01

### Fixed

- story-report: the reviewer can comment on working notes and on the source line of a section. A comment on a source line points to `src/content/story.ts`, where the sources live.

## [1.20.1] - 2026-12-01

### Changed

- story-report: the text the client reads no longer refers to anything outside the report — no "according to the source", no documentation pages, notes, drawings, interviews or outside links. Sources stay in the working view, and the new setting `project.allowedReferences` holds the exceptions the user names. `check-language.mjs` fails on such a reference.
- story-report: the reason for a choice sits inside the sentence that makes the choice, instead of in sentences that open with "Why", and a request of the client is never given as the reason. `check-language.mjs` points at both.
- story-report: the report states each decision with its reason, and leaves out how or when the team came to it ("this was decided on", "as agreed"). `check-language.mjs` points at such lines.
- story-report: the information, legend, C4 and process panels of a diagram draw a line between their sections.

## [1.20.0] - 2026-11-30

### Added

- `story-report`, a skill that builds a story-based report web application for a project, such as a think-phase report or a presales proposal. It covers the whole workflow: project settings, an information architecture the user confirms first, one subagent per chapter, a layout review with real screenshots after every change, an in-page comment loop with a source check, and a final language review.
- A starter template for `story-report`, with no client content. Chapter text is block data. The running example (the thread) is optional. Colours and fonts live in one theme file. The cover animation takes 3 to 6 steps. In comment mode, the reviewer can comment on the text of diagram panels and definition boxes too.
- Scripts for `story-report`: `new-report.mjs` copies the template, `layout-shots.mjs` takes screenshots at four viewports with the working view on and off, and `check-language.mjs` finds banned words, personal-notes sources and choppy paragraphs.
- Eight trigger eval cases for `story-report`, with near misses against slide decks, Word documents, draw.io edits and single HTML pages.

## [1.19.0] - 2026-11-18

### Changed

- drawio-conventions: dashed group boxes get a grey border, `strokeColor=#999999`, the same grey as the lines.
- drawio-conventions: a group's name goes in a separate text cell inside the group, in the top-left corner, instead of in the group's own label. The text cell moves with the group and can be dragged on its own in draw.io. `check_drawio.py` warns about a dashed group with another border colour or with its own label.

## [1.18.1] - 2026-11-18

### Changed

- drawio-conventions: dashed lines and group borders use draw.io's shortest dash, the first "Dashed" option in the line-style menu. That is `dashed=1` without a `dashPattern`. `check_drawio.py` warns about a dashed line that sets a `dashPattern`.

## [1.18.0] - 2026-11-13

### Added

- **drawio-conventions waypoint helper.** `scripts/spread_edges.py` gives edges that share a side of a shape their own start point and their own turn distance, so they no longer run on top of each other. It keeps lines off the bottom of an icon, where the label sits, moves extra lines from a full side to a free one, and prints a note when a gap or shape is too small. `--edges` limits it to the edges Claude added in an existing file.

### Changed

- drawio-conventions: an edge carries one flow in one direction. Data that flows back gets its own edge, and an edge with an arrow head at both ends is a failure. The house style no longer suggests a two-way arrow.
- drawio-conventions: lines that leave one side of a shape turn at nested distances, 40 px and then 30 px further for each next line, and their waypoints stay within the side. One shared distance made lines that turned the same way overlap.
- drawio-conventions: notes keep a fixed size and no longer get `autosize=1`, which made draw.io resize a note every time its text was edited.
- drawio-conventions: groups get `recursiveResize=0`, so enlarging a group in draw.io leaves the icons inside at their size and place.
- drawio-conventions: lines connect to icons on the left, right or top side, not through the label under the icon.
- drawio-conventions: `check_drawio.py` reports a line that runs through the label of a shape, an icon or another edge, using the label positions from draw.io's render. Without a render, it still reports lines that share a start point, lines that turn at the same distance and lines at the bottom of an icon. It also warns about notes with `autosize=1` and groups without `recursiveResize=0`. The skill asks to run the check outside a sandbox when draw.io cannot render, instead of calling the diagram done.

### Fixed

- drawio-conventions: the label-fit check no longer warns about edge-label cells as if they were shapes of 0 px.

## [1.17.0] - 2026-11-05

### Changed

- drawio-conventions: long labels on shapes and icons are split over 2 lines with `<br>`, 3 at most. If they still do not fit, the shape gets wider, the label shorter, or the detail moves into a note.
- drawio-conventions: an edge belongs to the parent of whichever end is drawn later. A line into a group sits inside the group, so it shows on top of a filled group and stays under the group's icons and their labels.
- drawio-conventions: lines must never run on top of each other. The house style names the usual causes, such as two edges in opposite directions between the same shapes.
- drawio-conventions: `check_drawio.py` warns about labels too long for their shape, checks the drawing order of icons across groups, and reports an edge that ends in a filled group but sits outside it. When draw.io desktop is installed, it renders each tab to SVG and reports lines that share a stretch. `--no-render` skips that step.

## [1.16.0] - 2026-11-03

### Changed

- drawio-conventions: lines that leave or enter the same side of a shape no longer overlap. Each gets one waypoint at its own height within that side, with `followTerminals=1` so the waypoints move along when the shape is dragged. Fixed connection points stay forbidden.
- drawio-conventions: the gap between shapes is now 80 to 120 px instead of at least 120 px. The agent picks the wider gap where several lines meet, lines run side by side, or lines carry labels.
- drawio-conventions: every icon label sits centred under the icon. The keys that set this are in the house style, because many of draw.io's own style strings put the label on or beside the picture.
- drawio-conventions: each note is sized to its own text and gets `autosize=1`, instead of all notes sharing one large size.
- drawio-conventions: `check_drawio.py` checks all four rules. Two lines that meet one side of a shape at the same point give a warning. An icon label that is not under the icon is a failure. A note much larger than its text gives a warning. The gap warning now starts below 80 px.

## [1.15.0] - 2026-11-02

### Added

- **drawio-conventions checker script.** `scripts/check_drawio.py` runs the mechanical part of the checklist over the file on disk: edges, fixed points, line jumps, perimeters, flat look, drawing order, compression, tabs and label length. It also checks the spacing, alignment and avoidable crossings of connected shapes, and checks icon names against the installed draw.io app. `--find` looks up icon names and prints a style string to copy.
- **Safe file writing in drawio-conventions.** Before a generator script runs again, Claude keeps the user's own draw.io edits. Claude also warns when draw.io has unsaved changes to the file, and keeps the tab ids and names of multi-tab files unique.
- **New drawio-conventions house-style rules.** The rules cover a colour per flow when a legend explains it, step numbers on ordered flows, labels of at most 3 lines, group containers, and labels that move along their own line.

### Changed

- **More room and straighter lines in drawio diagrams.** The minimum gap between shapes is now 120 px, up from 80 px. Connected shapes line up by their centres. Every edge keeps a straight end of 30 px before the arrow head (`targetJettySize=30`). Icon labels no longer wrap. Items in a stacked list without edges between them may sit 10–20 px apart.

### Fixed

- **Eval grader for icon drawing order.** The grader `icon-labels-above-lines` now compares parents. Before, it failed correct diagrams that put icons inside a group container.

## [1.14.0] - 2026-11-02

### Added

- **Drawio-conventions skill.** A house style for draw.io diagrams, applied whenever a `.drawio` file is created or edited. Edges attach to the shape rather than to a fixed connection point, so they follow when shapes move. Line jumps are on by default. Spacing, edge, label and icon defaults keep diagrams readable, and Claude runs a checklist over the XML before it calls a diagram done. The style choices live in `references/house-style.md`, so they can be replaced without touching the rules.
- Eval suites for evaluate-session (12 cases) and drawio-conventions (11 cases), next to the existing release-version suite. `scripts/eval.sh <skill-name>` runs one skill's cases.

### Fixed

- Evaluate-session no longer grades a session itself when the grading script produces no scorecard. A skipped short session, a secret match or a failed grading call is now reported with its reason.
- `evaluate.sh` no longer needs `claude` on PATH for a skip or a dry run, and a skip is now reported on stderr instead of ending silently.
- Switching on automatic grading repeats the cost and how to switch it off in the reply that confirms it.

## [1.13.0] - 2026-09-23

### Added

- Releases now check the project's docs against the change before going out. `version.sh check`, and `version.sh docs` on its own, list every README, CLAUDE.md, AGENTS.md, CONTRIBUTING and living doc under `docs/`, mark which ones the branch touched, and warn about paths a doc names that are no longer in the repo. The skill judges each doc for its reader, writes and commits what is missing before the dry run, and leaves dated plans, ADRs and decision records alone because they are history.
- A release now shows its progress: nine fixed steps marked done, running or still to come, through the task list when the harness has one and always at the approval step.

### Changed

- `version.sh release` requires `--docs-note "<outcome>"`, which appears in the PR body under the tests line, or `--no-docs-check`, which makes the PR say the docs were not checked. Anyone calling `version.sh release` directly needs to add one of the two.

## [1.12.0] - 2026-09-23

### Added
- Scorecards now record which session they graded, in an invisible `<!-- session: <id> -->` line at the end, so tools such as a dashboard can link each scorecard to its session.

## [1.11.0] - 2026-09-23

### Added

- The evaluate-session hook now logs one line for every session that ends: graded, skipped and why (grading off, too few prompts, a secret matched, no transcript), or failed and where. The log lives in the plugin's data directory, trims itself, and `enable-hook.sh --status` shows the last five lines. Before this, a skipped session looked exactly like a hook that never fired.

## [1.10.0] - 2026-09-23

### Added

- **Evaluate-session skill.** Grades how *you* drove a Claude Code session —
  not the code it produced. A session that shipped working code through six
  vague prompts grades badly; one that carefully scoped a task that turned out
  to be unnecessary grades well. You get a letter band, the two practices worth
  focusing on with the message numbers they rest on, and the ones you did well,
  written to `~/.claude/scorecards/` with a line appended to an index. The index
  is the point: one scorecard is a mood, the table is whether anything is
  improving. Scorecards live outside the project on purpose — they are about a
  person, not a codebase, and a public repo should never carry one.
- **A catalogue of nineteen practices** behind the grade, `BP-01` to `BP-19`,
  each with its reasoning and how observable it is in a transcript. Only ten are
  visible in a session; three are properties of the project, read from the
  filesystem; the rest are inferable at best. A practice the evidence cannot
  show is reported as unobserved rather than counted against you, because a
  grade that punishes invisible things cannot be argued with and gets ignored.
  The catalogue and the rubric are both meant to be edited.
- **Automatic grading at the end of every session, off by default.** The plugin
  registers a `SessionEnd` hook that does nothing until `enable-hook.sh --on`
  writes a marker file, so installers who never wanted this pay a few
  milliseconds per exit and nothing else. Switched on, it grades every real exit
  on Haiku for roughly 6,000 input tokens — a fraction of a cent. It runs
  detached, so it never delays the exit. `--off`, `--status` and `--test` do
  what they say; `/evaluate-session` keeps working either way. Nothing is
  written to `settings.json`, so no path can go stale when the plugin updates.
- **A privacy boundary in front of the grading call.** Transcripts are reduced
  to a digest before anything is sent: your messages verbatim, because they are
  what is being graded, and everything else flattened to shape — tool names and
  counts, files touched, commits, test runs. Assistant prose, tool output and
  file contents never enter it. Paths are made relative to the project and
  anything outside it is dropped. A transcript whose messages match a secret
  pattern produces no digest at all rather than an annotated one. Real sessions
  come out 127 to 659 times smaller, which is what makes grading every session
  affordable.
- **A calibration suite for the grader.** `plugin/evals/session-calibration/`
  builds two synthetic sessions with known ground truth — one that cost itself
  five episodes, one driven properly — and fails when either escapes its band.
  A rubric that resolves ambiguity upward can quietly stop marking anything
  down, and no real transcript can detect that: a run of A grades looks the same
  whether the rubric works or not.

### Changed

- **`scripts/test.sh` validates plugin hooks.** A malformed `hooks.json` fails
  silently — the hook simply never runs, and nothing else would notice. The
  suite now checks that it parses, declares its events, and points at files that
  exist and are executable.

## [1.9.1] - 2026-09-22

### Fixed

- **Installs sitting on 1.9.0 can pick up updates again.** 1.9.0 was published
  twice with different contents, on 18 and 22 September, so an install that took
  the first publication saw no version change to update towards and stayed on the
  older files. This release republishes the current contents under a version that
  updates do pick up. Coming from 1.9.0, that means everything listed under it:
  the eval suite and the `version.sh` unit tests, the release-version description
  and changelog-writing fixes, and the `mktemp` change that lets the release
  script run where only `TMPDIR` is writable.

## [1.9.0] - 2026-09-22

### Added

- **Release-version skill.** Bumps the project version and opens a release pull
  request with a written changelog. A shell script owns every state change, so
  releases are reproducible; the model only writes the prose. It finds the
  version wherever the project already keeps it — `VERSION`, `package.json`,
  `composer.json`, `pyproject.toml`, `Cargo.toml`,
  `.claude-plugin/marketplace.json`, any `*/.claude-plugin/plugin.json` — bumps
  them together, and stops if they disagree. Releases are gated on the
  project's tests: the release aborts on a failure with the tree untouched, and
  the pull request body records whether the suite ran or was skipped. Tagging
  is a separate step, run after the merge.
- **`scripts/test.sh`** — validates the marketplace: manifests parse and agree
  on version and plugin name, every skill has frontmatter whose name matches
  its directory and a non-empty body, every shell script parses and is
  executable.
- **Checks for the release script itself.** `scripts/test-version-sh.sh` is 66
  offline unit tests over version-source detection, semver arithmetic, the
  in-place JSON edit that keeps a manifest diff to one line, the test gate and
  the dirty-tree refusal. `plugin/evals/` holds a ten-case eval suite, run by
  `scripts/eval.sh`, that checks the skill fires on a real release request,
  stays quiet on near misses, and stops for approval rather than opening the
  pull request on its own.

### Changed

- **Context-handover and session-handoff trigger without being named.** Their
  descriptions now name the situations — a session getting long, stopping for
  the day, moving to another machine or account, ending a long session that
  produced work worth keeping — instead of waiting for the command.
- **Session-handoff's `CURRENT.md` is derived by a script.** Two sessions that
  collide on the index self-heal on the next run, long lists are capped so it
  stays readable, and an entry the script cannot parse stops the run and names
  the file rather than dropping a workstream from the index.
- The "adding a new skill" steps in the README point at `/release-version`
  instead of hand-editing both manifests, and the skill layout allows a
  `scripts/` directory.

