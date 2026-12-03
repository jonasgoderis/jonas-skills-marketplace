
# Snippet: a project brain already exists in Context/. The index lists the brief
# with its old size, so a refresh has something to find.
mkdir -p Context/notes
cat > Context/CLAUDE.md <<'DOC'
# CLAUDE.md: Harbor Lights

This folder is a project brain. Use the project-brain skill. Read 00_START_HERE.md first.

## Local details
- Sources: ../Input and ../Working. Read only.
- Base folder for the index: the parent folder.
- ID groups: IN = client input, WD = working documents.
DOC
cat > Context/00_START_HERE.md <<'DOC'
# Harbor Lights: project brain. Start here.

## Status on 5 November 2026
- Deadline: proposal due Fri 20 Nov, 12:00 [IN-01 §9].
- Scope: app and web portal [IN-01 §1].
DOC
cat > Context/00_DOCUMENT_INDEX.md <<'DOC'
# Document index: Harbor Lights

Base folder: the parent folder.

| ID | Document | What it is | Size (bytes) | Read | Date read |
|---|---|---|---|---|---|
| IN-01 | `Input/brief.md` | The brief, version 1 | 120 | yes | 2026-11-05 |
| WD-01 | `Working/plan.md` | Our plan | 65 | yes | 2026-11-05 |
DOC
cat > Context/00_CHANGELOG.md <<'DOC'
# Changelog: Harbor Lights

## 2026-11-05 10:00 · brain created
- Two documents indexed.
DOC
printf '# Decisions: Harbor Lights\n\n## Decided\n| Date | Decision | Who | Source |\n|---|---|---|---|\n\n## Proposed\n\n## Superseded\n' > Context/decisions.md
printf '# Open questions and conflicts: Harbor Lights\n\n## Open questions\n\n## Conflicts between sources\n| # | Point | Source A | Source B | Working position |\n|---|---|---|---|---|\n\n## Superseded\n' > Context/open-questions.md
printf '# Scope\n\n- App and web portal [IN-01 §1].\n\n## Superseded\n' > Context/notes/scope.md
# Two published copies of the scope note: a Confluence page and a Word proposal
# for the client. The Word file is a real .docx with one review comment, and it
# holds no reference to the brain, as a standalone copy should.
mkdir -p Output docx/word
cat > 'docx/[Content_Types].xml' <<'DOC'
<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/comments.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.comments+xml"/></Types>
DOC
cat > docx/word/document.xml <<'DOC'
<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Harbor Lights: our proposal</w:t></w:r></w:p><w:p><w:r><w:t>Scope: a visitor app and a web portal (brief, section 1).</w:t></w:r></w:p></w:body></w:document>
DOC
cat > docx/word/comments.xml <<'DOC'
<?xml version="1.0" encoding="UTF-8"?><w:comments xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:comment w:id="0" w:author="Ana Ruiz"><w:p><w:r><w:t>The portal moved to phase 2 in the new brief. Please update the scope.</w:t></w:r></w:p></w:comment></w:comments>
DOC
(cd docx && zip -q -r ../Output/proposal.docx .) && rm -rf docx
cat > Context/00_PUBLISHED.md <<'DOC'
# Published copies: Harbor Lights

| Master | Copy | Kind | Audience | Master fingerprint at publish | Copy version at publish | Published | By | State |
|---|---|---|---|---|---|---|---|---|
| `Context/notes/scope.md` | Confluence page 4417 (Harbor Lights scope) | confluence | the bid team | `sha256:5d41402abc4b2a76b9719d911017c592` | 3 | 2026-11-06 | Sam Lee | in line |
| `Context/notes/scope.md` | `Output/proposal.docx` | file | the client | `sha256:5d41402abc4b2a76b9719d911017c592` | `sha256:7d793037a0760186574b0282f2f435e7` | 2026-11-06 | Sam Lee | in line |
DOC
