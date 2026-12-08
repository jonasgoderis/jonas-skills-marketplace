# Build and publish

A deliverable in the house style is a static web page. It needs no server, so it opens locally, from a file share, or from a static hosting platform such as the AE artifacts platform.

## Build

| Deliverable | Command | Result |
| --- | --- | --- |
| Single page | `npm run build` | `dist/index.html`, one self-contained file with the code, the styles, the fonts and the images inside it. Send it, open it locally, or upload it as it is. |
| Small app | `npm run build`, then `cd dist && zip -r ../<name>.zip . && cd ..` | A zip with `index.html` at its root. |
| Story report | see the story-report skill | A zip, after an extra check for comment code. |

`npm run build` type-checks first, so a typo in a content file stops the build instead of breaking the page.

A single page is about 700 KB, because the two fonts are inside it. That is fine for a mail or a file share. Open the built file once by double-clicking it, to see that it works without a server.

A small app does not open from a double-click, because a browser does not load its scripts from a local file. Run `npm run preview` to look at the build locally.

## The AE artifacts platform

The platform takes a single HTML file or a zip with `index.html` at its root. Both outputs above fit. When the `create-ae-artifact` skill is installed and the deliverable goes to that platform, load that skill for the platform's own steps: the slug, the title, the thumbnail and the publish itself.

For a small app, fill in `public/llms.txt` before a publish. It describes the app for AI agents that read the published page: the client, the kind of deliverable, the views, and the status. A single page has no separate files, so it has no `llms.txt`.

## Rules the templates already follow

Keep them when you change a deliverable, because a static host or a sandbox breaks without them.

- **Hash routing.** The address of a view lives after `#`, so no server set-up is needed.
- **Relative paths.** `base: "./"` in `vite.config.ts`, because a host may serve the deliverable from a sub-path.
- **No CDN.** Every script, font and icon is bundled. The deliverable must work on a network that blocks outside requests.
- **No cookies and no service worker.** A sandboxed host blocks them, and the deliverable does not need them.
- **Browser storage only inside try/catch, with a fallback.** On a public link the page may run in a sandbox without storage.
- **Team notes never reach the reader.** A page or an app turns the working view on in development only (`enabled={import.meta.env.DEV}`), so `working-note` blocks and placeholder notes never show in the build.

## Before a publish

1. `node <skill>/scripts/check-language.mjs` reports no banned words, no personal-notes sources and no references to anything outside the deliverable. Every `{{missing: …}}` that remains is one the user agreed to ship.
2. The layout check has run on the final text, and you looked at every screenshot.
3. `npm run build` passes.
4. No placeholder of the template is left, such as `[Client]` or `[The title of the app]`. Read the content file once more from top to bottom to be sure.
