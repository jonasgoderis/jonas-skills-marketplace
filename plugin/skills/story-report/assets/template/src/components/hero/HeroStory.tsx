import { useState, useSyncExternalStore, type AnimationEvent, type CSSProperties } from "react"
import { cn } from "cn"
import { markBlock } from "@/comments/marks"
import { coverStory } from "@/content/cover-steps"
import { Scene } from "./Scene"

/*
 * The short story of the product on the cover, as a loop of steps.
 * The steps come from `src/content/cover-steps.ts`. A story has 3 to 6 steps.
 *
 * This file is the engine. It plays the steps and does not draw anything itself.
 * The drawing is the scene in `Scene.tsx`. Its comment states the contract between the scene and the engine.
 * The stage around the scene has two attributes: `data-step` (the index of the step) and `data-acts` (the part that acts).
 * The CSS block "Hero story" in `src/index.css` moves the parts of the scene from these two attributes.
 *
 * The progress bar of the active step sets the pace. When its animation ends, the next step starts.
 * A pointer over the block, or the keyboard focus in it, pauses the pace. The movement of the current step still ends.
 * With reduced motion, the block shows all the steps next to each other, without movement.
 */

const STEPS = coverStory.steps

/** The text for a screen reader and for the comment snapshot. It states every step. */
const TEXT_ALTERNATIVE =
  `${coverStory.title}. ` + STEPS.map((step, i) => `${i + 1}. ${step.label}: ${step.caption}`).join(" ")

/** Time per step, in milliseconds. The CSS block reads the same value from `--hs-step-ms` for the progress bar. */
const STEP_MS = 4600

const reducedQuery = "(prefers-reduced-motion: reduce)"
function subscribeReduced(callback: () => void) {
  const media = window.matchMedia(reducedQuery)
  media.addEventListener("change", callback)
  return () => media.removeEventListener("change", callback)
}

/** True when the reader asks the system for less motion. */
function useReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReduced,
    () => window.matchMedia(reducedQuery).matches,
    () => false,
  )
}

export function HeroStory({ className }: { className?: string }) {
  const reduced = useReducedMotion()
  return reduced ? <HeroStoryStill className={className} /> : <HeroStoryLoop className={className} />
}

/**
 * The still form: all the steps in one row.
 * On a wide page the row takes the whole width of the hero, under the text.
 * In a narrow block the steps stand under each other. The block measures its own width, so the row never gets too tight.
 */
function HeroStoryStill({ className }: { className?: string }) {
  return (
    <figure
      {...markBlock("hero-story", TEXT_ALTERNATIVE)}
      className={cn("@container/hss bg-card rounded-2xl border p-5 shadow-sm sm:p-6", className, "max-w-none @[62rem]:col-span-2")}
      style={{ "--hs-count": STEPS.length } as CSSProperties}
    >
      <figcaption className="sr-only">{TEXT_ALTERNATIVE}</figcaption>
      <ol aria-hidden className="grid gap-5 @[48rem]/hss:grid-cols-[repeat(var(--hs-count),minmax(0,1fr))] @[48rem]/hss:gap-6">
        {STEPS.map((step, i) => (
          <li key={step.label} className="flex gap-4 @[48rem]/hss:flex-col @[48rem]/hss:gap-3">
            <span className="bg-secondary text-foreground flex size-11 shrink-0 items-center justify-center rounded-full">
              <step.icon className="size-5" strokeWidth={1.75} />
            </span>
            <span>
              <span className="text-brand-strong block text-xs font-semibold tracking-wide uppercase">
                {i + 1} · {step.label}
              </span>
              <span className="mt-1 block text-[0.9375rem] leading-snug">{step.caption}</span>
            </span>
          </li>
        ))}
      </ol>
    </figure>
  )
}

/** The moving form: the scene, the caption of the step, and one marker per step. */
function HeroStoryLoop({ className }: { className?: string }) {
  const [index, setIndex] = useState(0)
  const current = STEPS[index]

  // The progress bar of the active step ends, so the next step starts. After the last step, the first step comes again.
  const onProgressEnd = (event: AnimationEvent<HTMLSpanElement>) => {
    if (event.target !== event.currentTarget) return
    setIndex((i) => (i + 1) % STEPS.length)
  }

  return (
    <figure
      {...markBlock("hero-story", TEXT_ALTERNATIVE)}
      className={cn(
        "hs @container/hs bg-card relative rounded-2xl border p-5 shadow-[0_1px_2px_color-mix(in_oklab,var(--foreground)_6%,transparent),0_12px_32px_-12px_color-mix(in_oklab,var(--foreground)_20%,transparent)] sm:p-6",
        className,
      )}
      style={{ "--hs-step-ms": `${STEP_MS}ms` } as CSSProperties}
    >
      <figcaption className="sr-only">{TEXT_ALTERNATIVE}</figcaption>

      {/* The stage. The scene reads the step and the acting part from its two data attributes. */}
      <div aria-hidden data-step={index} data-acts={current.acts} className="hs-stage bg-background relative overflow-hidden rounded-xl">
        <Scene actors={coverStory.actors} />
      </div>

      {/* The step and its caption. The box has room for two lines, so a long caption does not move the markers. */}
      <div aria-hidden key={index} className="hs-caption mt-5 min-h-[4.75rem]">
        <p className="flex items-baseline justify-between gap-4 text-xs font-semibold tracking-wide uppercase">
          <span className="text-brand-strong">
            Step {index + 1} of {STEPS.length} · {current.label}
          </span>
          {/* A small word that shows when the loop waits for the reader. */}
          <span className="hs-paused text-muted-foreground">Paused</span>
        </p>
        <p className="mt-1.5 text-[1.0625rem] leading-snug">{current.caption}</p>
      </div>

      {/* The step markers. A click shows that step. */}
      <div className="mt-3 flex items-center gap-2">
        {STEPS.map((step, i) => (
          <button
            key={step.label}
            type="button"
            onClick={() => setIndex(i)}
            aria-label={`Show step ${i + 1}: ${step.label}`}
            aria-current={i === index ? "step" : undefined}
            title={step.label}
            className="group focus-visible:ring-ring/50 flex-1 cursor-pointer rounded-full py-2 outline-none focus-visible:ring-[3px]"
          >
            <span className="bg-secondary group-hover:bg-border relative block h-1 overflow-hidden rounded-full transition-colors">
              {i < index && <span className="bg-brand-deep/45 absolute inset-0" />}
              {i === index && <span key={index} onAnimationEnd={onProgressEnd} className="hs-progress bg-primary absolute inset-0 origin-left" />}
            </span>
          </button>
        ))}
      </div>
    </figure>
  )
}
