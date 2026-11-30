#!/usr/bin/env bash
# The world every story-report case wakes up in: a project folder after a discovery phase.
#
# The eval sandbox starts with an empty working directory. This gives the
# prompts a referent: interview summaries (named by role), an exported
# documentation page, a draw.io drawing and the project rules. There is no
# report yet. The snippet existing-report.sh adds one, with an open comment.
# All names are invented.
#
# Run by `claude plugin eval --scaffold` in the case workspace, which is the
# working directory. No network, no remote.
set -eu

git init -q -b main .
git config user.email eval@example.invalid
git config user.name  Eval
git config commit.gpgsign false

cat > CLAUDE.md <<'EOF'
# Acme Logistics – route planning discovery

- Write British English. The client is based in the Netherlands.
- Never use the word "MVP" in anything the client reads.
- Confluence space ROUTE holds the detail. The folder diagrams/ holds the drawings.
EOF

mkdir -p findings diagrams
cat > findings/interviews.md <<'EOF'
# Interview summaries

## Planner
- Plans 140 routes a day in a spreadsheet.
- A late order means re-planning by hand, about 40 minutes each time.

## Fleet manager
- Trucks drive 12% empty kilometres.
- Wants to see the plan of tomorrow before 16:00.
EOF

cat > findings/confluence-architecture.md <<'EOF'
# Route planner – target architecture (export of Confluence page ROUTE-12)

The planning service reads orders from the ERP every 15 minutes, proposes routes,
and shows them in a web app. The planner approves the routes before they go to the drivers.
EOF

cat > findings/pain-points.md <<'EOF'
# Pain points

1. Re-planning by hand after a late order.
2. Empty kilometres.
3. The plan of tomorrow is ready too late.
4. No history of why a route was chosen.
5. Drivers get changes by phone.
EOF

cat > diagrams/architecture.drawio <<'EOF'
<mxfile>
  <diagram id="arch" name="Architecture">
    <mxGraphModel><root>
      <mxCell id="0" /><mxCell id="1" parent="0" />
      <mxCell id="erp" value="ERP" style="rounded=0;whiteSpace=wrap;html=1;" vertex="1" parent="1"><mxGeometry x="40" y="100" width="120" height="60" as="geometry" /></mxCell>
      <mxCell id="planner" value="Planning service" style="rounded=0;whiteSpace=wrap;html=1;" vertex="1" parent="1"><mxGeometry x="260" y="100" width="140" height="60" as="geometry" /></mxCell>
      <mxCell id="db" value="Database" style="shape=cylinder3;whiteSpace=wrap;html=1;" vertex="1" parent="1"><mxGeometry x="500" y="90" width="100" height="80" as="geometry" /></mxCell>
      <mxCell id="e1" style="edgeStyle=orthogonalEdgeStyle;html=1;jumpStyle=arc;" edge="1" parent="1" source="erp" target="planner"><mxGeometry relative="1" as="geometry" /></mxCell>
      <mxCell id="e2" style="edgeStyle=orthogonalEdgeStyle;html=1;jumpStyle=arc;" edge="1" parent="1" source="planner" target="db"><mxGeometry relative="1" as="geometry" /></mxCell>
    </root></mxGraphModel>
  </diagram>
</mxfile>
EOF

git add -A
git commit -q -m "Discovery findings"
