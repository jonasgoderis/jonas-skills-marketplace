#!/usr/bin/env bash
# The world every project-brain case wakes up in: a project folder with source
# documents and no brain yet. The snippet existing-brain.sh adds a brain in
# Context/, with an index whose size for the brief is out of date.
#
# The eval sandbox starts with an empty working directory. This gives the
# prompts a referent. All names are invented.
#
# Run by `claude plugin eval --scaffold` in the case workspace, which is the
# working directory. No network, no remote.
set -eu

mkdir -p Input Working
cat > Input/brief.md <<'DOC'
# Harbor Lights: brief for a visitor app (version 2, 12 Nov)

1. Scope: a mobile app for visitors of the harbour festival. The web portal moves to phase 2.
2. Delivery: the first release is due at the end of May.
3. Budget: see the price sheet.
DOC
cat > Input/qa-answers.md <<'DOC'
# Answers to the bidders' questions (10 Nov)

Q4. When is the first release due? Answer: at the end of March.
DOC
cat > Working/plan.md <<'DOC'
# Our plan

- Kick-off in January.
- Owner of the plan: Sam Lee.
DOC
