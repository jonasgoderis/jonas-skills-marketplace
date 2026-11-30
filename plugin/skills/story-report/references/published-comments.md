# Optional later phase: comments on the published report

The comment mode works in development only. Comments are files written by a development server on the reviewer's computer. This phase adds comments on the published report, for colleagues who do not run the development server. Start it only when the user asks for it.

## What it needs

- **A second back end behind the same storage interface.** `src/comments/store.ts` already has one interface (`list`, `add`, `update`, `archive`). The new back end stores the comments in the data store of the hosting platform (for example, shared JSON lists) instead of in files.
- **A platform manifest.** For the AE artifacts platform this is an `artifact.json` in the bundle. It declares the list of comments, its schema (the record in `src/comments/types.ts`) and its rules: who may add a comment, and who may change one. Load the `create-ae-artifact` skill for the exact format and for `check_plan`.
- **One approval by the owner.** The owner of the artifact approves the use of the data store once.
- **Two builds.** The client must never see the comment mode. Build once with comments for the team, and once without for the client. `COMMENTS_ENABLED` in `src/comments/marks.tsx` becomes a build flag, and `check-dist.mjs` runs on the client build only.
- **The Claude side.** Claude reads and updates the entries with the platform's tools, with the rights of the user. `scripts/comments.mjs` needs a second source next to the folder.
- **A publish per fix round.** A fix changes the source, so every round ends with a new publish of the team build. The comments stay in the data store across versions.

## Why it is a separate phase

- The data store usually works only for signed-in colleagues, not on a public link. A public link shows no comments.
- The comments hold the names of the colleagues who wrote them. That is personal data. The platform will ask for a plan check, and the client's DPO or the company's privacy office must be consulted before it ships.
- Each round costs a publish. For a single reviewer on their own computer, the file back end is faster.

Suggest a design review to the user before building this phase.
