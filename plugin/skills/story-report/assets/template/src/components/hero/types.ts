import type { LucideIcon } from "lucide-react"

/*
 * The data of the animated story on the cover.
 * The project fills it in `src/content/cover-steps.ts`. The engine in `HeroStory.tsx` plays it.
 */

/**
 * The part of the scene that acts in a step.
 * "person" is the reader's user, "system" is the product, "document" is the result, and "flow" is the line between them.
 */
export type CoverPart = "person" | "system" | "document" | "flow"

/** One step of the story. */
export interface CoverStep {
  /** A short name of one or two words, for example "Receive". */
  label: string
  /** One or two sentences that say what happens in this step. */
  caption: string
  /** The icon of the step in the still form. */
  icon: LucideIcon
  /** The part of the scene that acts in this step. Only this part is shown in the accent colour. */
  acts: CoverPart
}

/** The whole story. It has 3 to 6 steps. */
export interface CoverStory {
  /** The title of the story. Screen readers hear it before the steps, for example "The product in four steps". */
  title: string
  /** The names under the three actors of the scene. Keep each name short: it has about two lines of 11 characters. */
  actors: { person: string; system: string; document: string }
  steps: CoverStep[]
}
