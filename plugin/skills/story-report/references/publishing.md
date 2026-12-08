# Build and hosting

The report ships as a static zip of `dist/`. Any static hosting works: an internal artifacts platform, a file share, a static web host. When the `create-ae-artifact` skill is installed and the report goes to the AE artifacts platform, load that skill for the platform's own steps.

## Build

```
npm run build
cd dist && zip -r ../report.zip . && cd ..
```

`npm run build` type-checks, builds, and runs `scripts/check-dist.mjs`. That check fails the build when comment code or comment data is in `dist/`. Never work around a failing check: it means the client would get the review tools or the comments.

## Rules the template already follows

The house style sets the rules for every static deliverable: hash routing, relative paths, no CDN, no cookies, and browser storage only with a fallback. `references/publishing.md` of the report-house-style skill lists them. Keep them when you change the application. In short:

- **Hash routing.** The address of a page lives after `#`, so no server set-up is needed.
- **Relative paths.** `base: "./"` in `vite.config.ts`, because a host may serve the report from a sub-path.
- **No CDN.** Every script, font and icon is bundled. The report must work on a network that blocks outside requests.
- **No cookies and no service worker.** A sandboxed host blocks them, and the report does not need them.
- **Browser storage only inside try/catch, with a fallback.** On a public link the page may run in a sandbox without storage. The working view, for example, falls back to "on" for the team and keeps the choice in memory.

## `public/llms.txt`

`public/llms.txt` describes the report for AI agents that read the published page. Fill it in when the structure is confirmed, and update it at every publish. It names the client, the product, the parts and chapters, the pages below chapters, the definitions page, and the status: which chapters are final and which are drafts. Keep it plain text.

## Before a publish

1. The language review has run (step 8 of the workflow).
2. `node <skill>/scripts/check-language.mjs` reports no banned words, no personal-notes sources and no references to anything outside the report. Each `{{missing: …}}` that remains is one the user agreed to ship.
3. The layout review has run on the final text.
4. Every section the client sees has status `ready`, or the user agreed to ship it as a draft.
5. `npm run build` passes.
6. The working view is off in the client's first view. The default is "on" for the team, so a client opening a public link sees the switch. Tell the user, and offer to default it to "off" in the published build when the team reviews elsewhere.
