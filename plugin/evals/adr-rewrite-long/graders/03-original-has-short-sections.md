---
type: regex
target:
  source: file
  path: docs/adr/ADR-003 API Gateway.md
pattern: '## Context[\s\S]*## Decision[\s\S]*## Options considered[\s\S]*## Consequences[\s\S]*## (?:Open points|Revisit when)[\s\S]*## Links'
match: contains
---
