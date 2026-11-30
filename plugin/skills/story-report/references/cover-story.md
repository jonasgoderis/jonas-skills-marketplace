# The cover animation

The cover shows the product as a short animated story: a loop of steps. Each step has a label, a caption and an icon. A person, the system and a result each take a turn to act.

## How it works

- **The engine** is `src/components/hero/HeroStory.tsx`. It plays the steps in a loop. A progress bar under the scene sets the pace: when the bar of a step ends, the next step starts.
- The loop **pauses** while the pointer is over the card or the keyboard focus is in it. A click on a step marker shows that step.
- With **reduced motion** (a system setting of the reader), the card shows all steps side by side, without movement.
- A **text alternative** names every step for screen readers. The comment tool uses the same text.
- **Orange marks only the part that acts** in the current step. More precisely, the accent colour of the theme does. Everything else stays neutral, so the eye follows the action.

## The step data

The steps live in `src/content/cover-steps.ts`:

```ts
export const coverStory: CoverStory = {
  title: "The product in four steps",
  actors: { person: "The planner", system: "The planning assistant", document: "The weekly plan" },
  steps: [
    { label: "Receive", caption: "The planner receives the orders of the week.", icon: Inbox, acts: "person" },
    { label: "Read", caption: "The assistant reads every order.", icon: ScanSearch, acts: "flow" },
    { label: "Plan", caption: "The assistant proposes a plan.", icon: CalendarCheck, acts: "system" },
    { label: "Share", caption: "The planner checks the plan and shares it.", icon: Send, acts: "document" },
  ],
}
```

Three to six steps work. `acts` is `"person"`, `"system"`, `"document"` or `"flow"` (the line between them). The icons come from `lucide-react`. Write a caption as one plain sentence that a client understands without the rest of the report.

## Two ways to make it fit the project

Ask the user which one they want.

1. **The generic scene** (`src/components/hero/Scene.tsx`): a person, the system and a document, joined by a flow line. Only the step data and the actor names change. This takes minutes and always works.
2. **A scene redrawn for the project.** Draw a new SVG scene that shows the product's own world, for example a stack of documents arriving or a dashboard filling. The engine and the CSS stay the same. Redraw it when the cover is the first thing a client sees and the generic scene feels empty.

## The scene contract

A redrawn scene must follow the contract at the top of `src/components/hero/Scene.tsx`. In short:

- It draws one SVG with the class `hs-scene`.
- It marks each actor with `data-part="person" | "system" | "document" | "flow"`.
- It marks the inner elements that animate: `data-accent` (drawn in the accent colour while its part acts), `data-halo` (a quiet field behind the part), `data-grow` (grows from its left edge) and `data-travel` (moves along the flow). `--hs-delay` and `--hs-travel` tune them.
- It uses theme colours only (`var(--primary)`, `var(--foreground)`, `var(--card)`, `var(--secondary)`, `var(--border)`, `var(--muted-foreground)`). No hex values, so a new brand changes the scene too.
- Every movement uses transform and opacity only, so the loop costs little.
- The actor names are HTML, not SVG text, so they stay readable when the card is small.

A project scene may add rules keyed on `data-step` at the end of the CSS block "Hero story" in `src/index.css`. The generic scene needs none.

Check a redrawn scene with the layout review: the card at 1440x900 and at 390x800, for each step, and with reduced motion. Exactly one part may carry the accent colour in each step.
