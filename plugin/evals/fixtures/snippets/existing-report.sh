
# Snippet: a story report already exists in report/, with one open review comment.
mkdir -p report/src/content/chapters report/comments/open report/comments/archive
cat > report/package.json <<'EOF'
{ "name": "acme-route-report", "private": true, "type": "module",
  "scripts": { "dev": "vite", "build": "vite build", "comments": "node scripts/comments.mjs" } }
EOF
cat > report/report.config.json <<'EOF'
{ "project": { "language": "British English", "bannedWords": ["MVP"] }, "comments": { "reviewer": "Reviewer" }, "diagrams": { "folder": "../diagrams", "sources": [] } }
EOF
cat > report/src/content/story.ts <<'EOF'
export const parts = [
  { id: "why", title: "Why", summary: "Planning takes too long.", chapterIds: ["challenge"] },
  { id: "how", title: "How", summary: "How the planner works.", chapterIds: ["how-it-works"] },
  { id: "next", title: "Next", summary: "The decision.", chapterIds: ["decision"] },
]
export const chapters = [
  { id: "challenge", number: 1, navTitle: "The challenge", title: "The challenge", question: "Why does planning take so long?", keyMessage: "", bridge: "", audience: ["Fleet manager"], sections: [] },
  { id: "how-it-works", number: 2, navTitle: "How it works", title: "How it works", question: "What does the planner do?", keyMessage: "", bridge: "", audience: ["IT"], sections: [] },
  { id: "decision", number: 3, navTitle: "The decision", title: "The decision", question: "What do we ask you to decide?", keyMessage: "", bridge: "", audience: ["Sponsor"], sections: [] },
]
EOF
cat > report/src/content/chapters/challenge.ts <<'EOF'
export const challenge = { keyMessage: "Planners re-plan by hand.", sections: { context: { status: "draft", blocks: [{ block: "prose", items: ["Planners plan 140 routes a day. A late order costs 40 minutes."] }] } } }
EOF
cat > report/comments/open/c-0001.json <<'EOF'
{ "id": "c-0001", "status": "open", "author": "Reviewer", "route": "/chapter/challenge", "chapterId": "challenge", "sectionId": "context",
  "anchor": { "kind": "element", "block": "text-1", "path": "p-1" }, "snapshot": "Planners plan 140 routes a day. A late order costs 40 minutes.",
  "sourceFiles": [{ "file": "src/content/chapters/challenge.ts", "line": 1 }], "text": "Say that this is per planner, not for the whole team.", "replies": [] }
EOF
git add -A
git commit -q -m "Report with one open comment"
