# Rules for this deliverable

This folder is a deliverable in the house style of the `report-house-style` skill: a single page or a small app. Load that skill before you change it.

- The content is data, in `src/content/page.ts` or `src/content/app.ts`. Text never goes inside a component.
- Every page and every view opens with one key message. Bold marks only what the reader must see.
- The text the reader sees never refers to sources, notes, drawings, interviews or outside links. Sources go in the `sources` fields.
- All colours and both fonts live in `src/styles/theme.css`. A component uses theme tokens, never a colour value.
- A layout fix goes into the shared component in `src/components/`, not into the content.
- After a change, run the language check and the layout check of the skill, and look at every screenshot.
- The project settings (language, banned words, allowed references) are in `report.config.json`.
