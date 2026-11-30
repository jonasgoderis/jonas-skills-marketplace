# Brief: review the layout

You review the layout of a story report after a content change, and you fix what is wrong. The lead tells you which pages changed. Review those pages, and the cover when the report facts changed.

## Take the screenshots

With `npm run dev` running in the project folder:

```
node <skill>/scripts/layout-shots.mjs --url http://localhost:5173/ --routes "<changed routes, comma separated>"
```

Leave out `--routes` to take every page. The script takes full-page screenshots at 1440x900, 1920x1080, 1280x800 and 390x800, each with the working view on and off. It writes them to `_layout-shots/`, together with `report.json`, which lists likely problems. If Playwright has no browser, run `npx playwright install chromium`, or pass `--chrome <path>`.

## Look at every screenshot

The list in `report.json` is a starting point. It misses problems. Open every screenshot of the changed pages, all viewports and both views, not a sample. A problem at one viewport is usually invisible at the others. Check:

- **Padding inside every block.** Text never touches a border or the edge of a card, a table cell or a callout.
- **Space between blocks.** The same rhythm in every section. No two blocks glued together, and no block floating far from the one it belongs to.
- **Tables.** Columns are readable. On a phone, a wide table scrolls sideways instead of squeezing its words into one-word lines. A first column does not wrap into a tall stack.
- **Line length.** Running text keeps to about 75 characters per line. A wide screen must not stretch it.
- **Both views.** With the working view off, nothing for the team shows: no status, no sources, no working notes. With it on, the team information does not break the layout.
- **The phone.** Nothing runs off the screen. The page never scrolls sideways.
- **Fonts.** The heading font is on h1, h2 and display text only (the key message, quotes, key figures, the bridge, the chapter cards). Smaller headings, labels, tables and body text use the body font.

## Fix

- **A layout fix goes into the shared block** in `src/components/content/`, so every chapter gets it. Do not fix one chapter with a local style.
- Do not change the text. If a text is too long for its place, report it to the lead.
- After a fix, take the screenshots again for the pages that the shared block appears on, and look again.

## Report back

- Per problem: the page, the viewport, the view, what was wrong, and what you changed (file and block).
- Problems you did not fix, and why.
- The paths of the final screenshots, and how many of them you opened. That number should equal the number taken for the changed pages.
