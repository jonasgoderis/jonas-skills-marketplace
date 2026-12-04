---
max_turns: 8
allowed_tools: [Read, Glob, Grep, Bash, Skill]
---

We picked Azure Database for PostgreSQL over Cosmos DB for the order store. Postgres won because the order data is relational and the team knows SQL; Cosmos would cost about three times more at our volume. Write the decision record for it in docs/adr.
