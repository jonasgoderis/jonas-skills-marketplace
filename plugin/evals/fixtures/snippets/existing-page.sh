
# Snippet: an advice note made with report-house-style already exists in advice-note/.
# It has a report.config.json like a story report, but page.ts instead of story.ts.
mkdir -p advice-note/src/content
cat > advice-note/package.json <<'EOF2'
{ "name": "acme-advice-note", "private": true, "type": "module",
  "scripts": { "dev": "vite", "build": "tsc -b && vite build" } }
EOF2
cat > advice-note/report.config.json <<'EOF2'
{ "project": { "language": "British English", "bannedWords": ["MVP"] } }
EOF2
cat > advice-note/src/content/page.ts <<'EOF2'
export const page = {
  client: "Acme Logistics",
  kind: "Advice note",
  title: "Which pain point to fix first",
  lead: "The sponsor asked where to start.",
  date: "2026-12-01",
  keyMessage: "Fix re-planning after a late order first, because it costs the most time every day.",
  figures: [{ value: "40 min", label: "per re-plan by hand" }],
  sections: [
    { id: "why", title: "Why re-planning comes first", blocks: [{ block: "prose", items: ["A late order means re-planning by hand, about 40 minutes each time."] }], sources: [{ where: "file", name: "findings/interviews.md" }] },
  ],
}
EOF2
git add -A
git commit -q -m "Advice note page"
