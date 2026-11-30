import type { CSSProperties } from "react"
import { Layers, User } from "lucide-react"
import type { CoverStory } from "./types"

/*
 * The scene contract.
 *
 * A scene is a React component that draws the picture of the cover story.
 * The engine (`HeroStory.tsx`) places it in a stage. The stage has two attributes:
 * - `data-step` is the index of the current step, from 0.
 * - `data-acts` is the part that acts in the current step: "person", "system", "document" or "flow".
 *
 * A scene must follow these rules:
 * 1. It draws one SVG with the class `hs-scene`. The SVG scales with the width of the card.
 * 2. It marks each actor with `data-part="person"`, `data-part="system"`, `data-part="document"` or `data-part="flow"`.
 *    "flow" is the line between the other parts.
 * 3. It marks inner elements with these attributes. The CSS block "Hero story" in `src/index.css` animates them.
 *    - `data-accent`: drawn in `var(--primary)`. It is hidden, and it fades in while its part acts.
 *    - `data-halo`: a quiet field behind a part. It fades in while its part acts.
 *    - `data-grow`: it grows from its left edge when its part starts to act. Use it for lines of text.
 *      The custom property `--hs-delay` on the element sets when it starts, for example "120ms".
 *    - `data-travel`: it moves to the right along the flow while its part acts.
 *      The distance is the custom property `--hs-travel` on the element, in SVG units with "px".
 *      `--hs-delay` sets when it starts, so several dots can follow each other.
 * 4. A part that starts to act makes a short, soft pulse. The flow has no pulse. Its `data-travel` elements move instead.
 * 5. Only the acting part uses the accent colour. Everything else uses `var(--foreground)`, `var(--card)`,
 *    `var(--secondary)`, `var(--border)` and `var(--muted-foreground)`. No colour is written as a hex value.
 * 6. Every movement uses transform and opacity only, so the loop costs little.
 * 7. The names of the actors are HTML, not SVG text, so they stay readable when the scene is small.
 *    A name element has `data-label="person"` (or "system", "document"). It is quiet, and it is fully dark while its part acts.
 *
 * A scene for one project may add its own rules keyed on `data-step`, for example a page that arrives in step 2.
 * Put those rules at the end of the CSS block. The generic scene below needs none.
 */

/** Fills and strokes from the theme. The style property accepts `var()` in every browser. */
const INK: CSSProperties = { fill: "var(--foreground)" }
const ACCENT: CSSProperties = { fill: "var(--primary)" }
const FIELD: CSSProperties = { fill: "var(--secondary)" }

/*
 * The scene, in a box of 520 by 150 units, from y 6 to y 156.
 * The person stands at the left, the system in the middle, and the result at the right.
 * The flow runs from the person, through the system, to the result.
 * The names stand in a row under the drawing. The row has room for two lines, so a long name is never cut off.
 */
export function Scene({ actors }: { actors: CoverStory["actors"] }) {
  return (
    <div>
      <svg viewBox="0 6 520 150" className="hs-scene block h-auto w-full">
        {/* The flow. It is drawn first, so the system covers it and the moving dots pass behind the system. */}
        <g data-part="flow">
          <line x1={124} y1={86} x2={392} y2={86} style={{ stroke: "var(--foreground)" }} strokeOpacity={0.22} strokeWidth={2} strokeDasharray="0.5 8" strokeLinecap="round" />
          <line data-accent x1={124} y1={86} x2={392} y2={86} style={{ stroke: "var(--primary)" }} strokeOpacity={0.45} strokeWidth={2} strokeLinecap="round" />
          {[0, 1, 2].map((n) => (
            <circle key={n} data-travel cx={124} cy={86} r={5} style={{ ...ACCENT, "--hs-travel": "262px", "--hs-delay": `${n * 600}ms` } as CSSProperties} />
          ))}
        </g>

        {/* The person. */}
        <g data-part="person">
          <circle data-halo cx={86} cy={86} r={50} style={FIELD} />
          <circle cx={86} cy={86} r={32} style={INK} />
          <circle data-accent cx={86} cy={86} r={32} style={ACCENT} />
          <User x={69} y={69} width={34} height={34} strokeWidth={1.6} style={{ color: "var(--card)" }} />
        </g>

        {/* The system. */}
        <g data-part="system">
          <rect data-halo x={200} y={26} width={120} height={120} rx={34} style={FIELD} />
          <rect x={218} y={44} width={84} height={84} rx={22} style={INK} />
          <rect data-accent x={218} y={44} width={84} height={84} rx={22} style={ACCENT} />
          <Layers x={243} y={69} width={34} height={34} strokeWidth={1.5} style={{ color: "var(--card)" }} />
        </g>

        {/* The result: one page with a title and lines of text. A check appears at its corner while it acts. */}
        <g data-part="document">
          <rect data-halo x={384} y={26} width={100} height={120} rx={28} style={FIELD} />
          <rect x={400} y={42} width={68} height={88} rx={9} style={{ fill: "var(--card)", stroke: "var(--border)" }} strokeWidth={1.5} />
          <rect data-accent x={400} y={42} width={68} height={88} rx={9} style={{ fill: "none", stroke: "var(--primary)" }} strokeWidth={2} />
          <rect x={411} y={54} width={26} height={7} rx={3.5} style={INK} opacity={0.55} />
          <rect data-accent x={411} y={54} width={26} height={7} rx={3.5} style={ACCENT} />
          {[40, 46, 34, 42, 28].map((width, i) => (
            <rect key={i} data-grow x={411} y={71 + i * 10} width={width} height={4} rx={2} style={{ ...INK, "--hs-delay": `${i * 120}ms` } as CSSProperties} opacity={0.18} />
          ))}
          <g data-accent>
            <circle cx={466} cy={45} r={11} style={ACCENT} />
            <path d="M460.6 45.3l3.6 3.6 6.4-6.8" fill="none" style={{ stroke: "var(--card)" }} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </g>
      </svg>

      {/* The names under the three actors. In a narrow card a name takes two lines, so it never runs past the edge of the scene. */}
      <div className="relative h-12">
        <ActorLabel part="person" left="16.5%">{actors.person}</ActorLabel>
        <ActorLabel part="system" left="50%">{actors.system}</ActorLabel>
        <ActorLabel part="document" left="83.5%">{actors.document}</ActorLabel>
      </div>
    </div>
  )
}

function ActorLabel({ part, left, children }: { part: "person" | "system" | "document"; left: string; children: string }) {
  return (
    <span
      data-label={part}
      style={{ left }}
      className="text-foreground absolute top-0 w-[5.5rem] -translate-x-1/2 text-center text-xs leading-tight font-semibold @[28rem]/hs:w-28"
    >
      {children}
    </span>
  )
}
