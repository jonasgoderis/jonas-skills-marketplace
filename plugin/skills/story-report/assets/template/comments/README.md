# Comments on the report

This folder holds the review comments of the report. The comment loop is described in `CLAUDE.md`.

- `open/` has one JSON file per comment that still needs work or a check. Its status is `open`, `resolved` or `needs-input`.
- `archive/` has the confirmed comments. The report never reads this folder.

Who writes here:

- The development server (`npm run dev`) writes a file when the reviewer adds, answers, reopens or confirms a comment in the page. A confirm moves the file to `archive/`.
- Claude updates the files in `open/` when it fixes comments. It uses `npm run comments` for this (see `CLAUDE.md`, section "Comment loop").
- Claude never writes to `archive/`, never creates a comment and never deletes one.

The fields are described in `src/comments/types.ts`.

Nothing in this folder is part of the build for the client.
