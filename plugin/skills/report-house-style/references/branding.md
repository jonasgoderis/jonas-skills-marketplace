# Branding

All colours and both fonts live in one file: `src/styles/theme.css`. The logo lives in `src/assets/brand/logo.svg`. Nothing else in a deliverable holds a colour value. This holds for a single page, a small app and a story report alike, so the three look like one family. In a story report the sequence diagrams, the cover scene and the diagram viewer read the same theme tokens.

The template starts with neutral values. Replace them with the brand of the project.

## Where the brand comes from

1. When the project rules name a brand, or a brand skill is installed for it, load that skill and take the values from it. For an AE deliverable, load `ae-brand-guidelines:ae-brand-core`.
2. When the client's brand is required instead, ask the user for the colours, the fonts and the logo file.
3. Otherwise keep the neutral values. They are calm and readable.

## What to set in `theme.css`

| Token | What it is |
| --- | --- |
| `--font-heading` | The font of the two highest heading levels (h1 and h2), and of display text: the key message, quotes, key figures, the bridge sentence and the chapter cards. |
| `--font-body` | The font of everything else. |
| `--background`, `--foreground`, `--card`, `--secondary`, `--muted-foreground`, `--border` | The neutral base. |
| `--primary` | The accent colour: buttons, the active step, the accent part of the cover scene. |
| `--accent` | A light tint of the accent, for an accent callout and the busy bar of a sequence diagram. |
| `--brand-strong` | The accent for text and thin lines. It needs a contrast of at least 4.5:1 on `--background` and `--card`. |
| `--brand-soft`, `--brand-deep`, `--brand-cool` | Brand tints that the shadcn tokens do not cover. |
| `--cover-arc` | Story report only: the fill of the large circle on the cover, a gradient or `url("../assets/brand/<image>")`. |

Use plain hex or rgb values for the light theme. The sequence diagrams compute shades from them.

## Rules that hold for every brand

- **The heading font is for h1, h2 and display text only.** Display text is the few large elements the reader should remember: the key message, quotes, key figures, the bridge sentence and the chapter cards on the cover. Smaller headings (h3 and below), labels, tables and body text use the body font. A serif on every level makes a page restless.
- **The accent is an accent, not a background.** It marks what matters: a button, the active step, a number. A large area in the accent colour pushes everything else back.
- **Colours live in one theme file.** After `npx shadcn@latest add <name>`, remove any `:root` or `.dark` colour block that the command wrote into `src/index.css`. Otherwise it overrides the theme without anyone noticing.
- **Licensed fonts are not bundled.** Name them first in the font stack, and keep a bundled open font after them as the fallback (the template bundles Source Serif 4 and Nunito Sans).

After a brand change, run the layout check again. Contrast and line lengths change with the font.

## One brand for several deliverables

When a project has a story report and smaller deliverables, they should share one brand. Copy `src/styles/theme.css` and `src/assets/brand/` from the first deliverable into the next one, instead of choosing the values again. Small differences in a colour or a font are what makes two documents look unrelated.
