// The shape of src/content/flows/flows.json, written by scripts/drawio-to-flow.mjs.

export type Point = { x: number; y: number }

export type Step = { key: string; num: number; sub: string; track: "main" | "qa"; text: string }

export type Tone = "model" | "code" | "note" | "info" | "risk" | "ok" | "warm" | "plain"

type Base = {
  id: string
  x: number
  y: number
  w: number
  h: number
  parent?: string
  steps?: Step[]
  /** True for a loose note that the team wrote for itself, such as an open question. Only the working view shows it. */
  internal?: boolean
}

export type FlowNode =
  | (Base & { type: "icon"; icon: string | null; image?: string; label: string[] })
  | (Base & {
      type: "box"
      tone: Tone
      title: string
      /** The lines that every reader sees. */
      body: string[]
      center: boolean
      dashed: boolean
      /** All lines of the box, with the lines for the team. Only a box that has such lines has it. The working view shows it. */
      workingBody?: string[]
    })
  | (Base & { type: "diamond"; title: string })
  | (Base & { type: "group"; title: string; body: string[] })
  | (Base & { type: "text"; title: string; body: string[] })
  | (Base & C4Shape)
  | (Base & { type: "boundary"; scope: "internal" | "external"; title: string; role: string })
  | (Base & ProcessShape)
  | (Base & { type: "lane"; title: string; note: string; main: boolean })

/**
 * A shape of a process drawing.
 * "step" is one step of the process. "decision" is a question with several ways out.
 * "parallel" means that all ways out run together. "inclusive" means that one or more ways out run.
 * "terminal" is the start or the end of the process. "stop" ends a branch.
 * "feature" is a small label next to a step of a to-be drawing. It names a feature of the product that supports the step.
 */
export type ProcessShape = {
  type: "process"
  kind: "step" | "decision" | "parallel" | "inclusive" | "terminal" | "stop" | "feature"
  /** The number of the step in the drawing, for example "B2". */
  code?: string
  title: string
  /** What the drawing says about the step, next to its name. */
  detail: string[]
  /** Who does the step. */
  role?: string
  /** True for a step that only happens in some cases. The drawing shows it with a dashed border. */
  optional?: boolean
  /** The ids of the pain points of this step. A step without a pain point has no list. */
  pains?: string[]
  /**
   * Who does the step in a to-be drawing. "engine" is a step that the product does.
   * "assisted" is a decision of a person who uses the output of the product. "manual" is work outside the product.
   */
  mode?: "engine" | "assisted" | "manual"
  /** The features of the product that support this step. `later` is true for a feature that is not in the first release. */
  features?: { name: string; later: boolean }[]
  /** The ids of the pain points of today that this step addresses, in a to-be drawing. */
  solves?: string[]
  /** For the kind "feature": true when the feature comes after the first release. */
  later?: boolean
}

/**
 * A shape of a C4 model diagram: a person, a software system or a container.
 * The scope says how it relates to the system that the diagram is about:
 * "focus" is that system itself, "internal" is a person or system of the organisation, "external" lies outside it.
 */
export type C4Shape = {
  type: "c4"
  kind: "person" | "system" | "container"
  scope: "focus" | "internal" | "external"
  title: string
  /** The C4 type as the drawing names it, for example "Person" or "Software system". */
  role: string
  technology?: string
  description: string
  /** A remark that the drawing adds to the type, for example "out of date". */
  note?: string
}

export type FlowEdge = {
  id: string
  source: string
  target: string
  points: Point[]
  label: string[]
  labelPos: number
  /** The place of the label, when the conversion script chose it. Without it, the label lies on the line at `labelPos`. */
  labelAt?: Point
  tone: "orange" | "blue" | "purple" | "green" | "grey"
  dashed: boolean
  arrowStart: boolean
  arrowEnd: boolean
  steps: Step[]
}

export type FrameItem = {
  key: string
  sub: string
  track: "main" | "qa"
  text: string
  edge?: string
  source?: string
  target?: string
  node?: string
}

export type Frame = { num: number; label: string; track: "main" | "qa"; items: FrameItem[] }

/**
 * A note of the drawing. The viewer shows the notes in a side panel, not on the canvas.
 * `internal` is true for a note that the team wrote for itself. Only the working view shows it.
 */
export type FlowNote = {
  id: string
  /** The bold first line of the note in the drawing. Empty for a note that is plain text. */
  title: string
  /** The lines that the reader sees. A line that starts with "• " or "1. " is an item of a list. */
  body: string[]
  /** All lines of the note, with the lines for the team. Only a note that has such lines has it. The working view shows it. */
  workingBody?: string[]
  internal: boolean
  /** The id of the shape that the note is about, when the drawing joins the two with a line. */
  about?: string
}

/**
 * One entry of the legend of a drawing. The viewer shows the legend in a side panel, not on the canvas.
 * `mark` is the small sample next to the text: a line or a box in the colour of the drawing, or a sign such as "🧠".
 * `internal` is true for an entry that only the working view shows.
 */
export type LegendEntry = {
  mark?:
    | { kind: "line"; tone: FlowEdge["tone"]; dashed?: boolean }
    | { kind: "box"; tone: Tone; dashed?: boolean }
    | { kind: "symbol"; text: string }
  text: string
  internal?: boolean
}

export type Flow = {
  id: string
  name: string
  title: string
  /** The line under the title that every reader sees. */
  subtitle: string
  /** The full line of the drawing, with its draft stamp. Only a diagram whose line has such a stamp has it. The working view shows it. */
  workingSubtitle?: string
  nodes: FlowNode[]
  edges: FlowEdge[]
  timeline: Frame[]
  /** The notes of the drawing, in reading order. A drawing without notes has no list. */
  notes?: FlowNote[]
  /** The legend of the drawing. A drawing without a legend has no list. A C4 or process diagram gets its legend from the viewer. */
  legend?: LegendEntry[]
  /** The parts of the diagram that the reader can zoom to. Without it, the large named frames of the drawing are the parts. */
  areas?: { name: string; x: number; y: number; w: number; h: number }[]
  /** The line that the viewer shows before the first step. It says what Play follows. */
  hint?: string
}

export type FlowFile = { source: string; sources?: string[]; generated: string; icons: string[]; flows: Flow[] }

/** What the info panel tells about one component of a diagram. */
export type Description = {
  summary: string
  does?: string[]
  tech?: string
  security?: string[]
}
