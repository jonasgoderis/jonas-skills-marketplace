---
type: regex
target:
  source: file
  path: docs/adr/ADR-003 API Gateway.md
pattern: '\|\s*\*\*Pros\*\*\s*\|[^\n]*➕[^\n]*\n\|\s*\*\*Cons\*\*\s*\|[^\n]*➖'
match: contains
---
