import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react"
import { cn } from "cn"
import { Maximize2, Minimize2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { markBlock } from "@/comments/marks"
import { subpart } from "@/lib/subparts"
import { sequenceTheme } from "./theme"

/*
 * A sequence diagram. It shows which component calls which, in order.
 *
 * The diagram is written as Mermaid text. Mermaid is a library that draws a diagram from text.
 * The library is large, so it is loaded only when a sequence diagram is on the page.
 * It runs in the browser. It needs no network.
 */

interface Drawn {
  svg: string
  /** The width of the drawing at its natural size, in pixels. */
  width: number
}

/** The space between the text of a note and the edge of its box, in pixels. */
const NOTE_MARGIN = 12

/** Mermaid is set up once. Every sequence diagram of the report then has the same look. */
let setUp: Promise<typeof import("mermaid").default> | null = null
function loadMermaid() {
  setUp ??= import("mermaid").then(({ default: mermaid }) => {
    // The theme is read from the page once, when the first diagram is drawn.
    const theme = sequenceTheme()
    mermaid.initialize({
      startOnLoad: false,
      // "strict" means that the text of a diagram can never hold a script or a link that runs code.
      securityLevel: "strict",
      theme: "base",
      // Mermaid measures every text with this font. It must be the font that the page shows, or a box gets the wrong width.
      fontFamily: theme.font,
      themeVariables: theme.variables,
      themeCSS: theme.css,
      sequence: {
        // The drawing keeps its natural size. The frame around it decides how large it is shown.
        useMaxWidth: false,
        diagramMarginX: 24,
        diagramMarginY: 16,
        actorMargin: 20,
        width: 130,
        height: 54,
        boxMargin: 10,
        boxTextMargin: 6,
        noteMargin: NOTE_MARGIN,
        messageMargin: 38,
        mirrorActors: true,
        noteAlign: "left",
        actorFontSize: 14,
        actorFontWeight: 600,
        messageFontSize: 15,
        noteFontSize: 14,
        // The texts are broken by hand with <br/>. Automatic wrapping gives uneven lines.
        wrap: false,
      },
    })
    return mermaid
  })
  return setUp
}

/**
 * A rough height of the drawing, from its text, in pixels.
 * The frame keeps this height while the drawing is made, so the page below it does not jump when the drawing arrives.
 */
function estimateHeight(text: string): number {
  let height = 190
  for (const line of text.split("\n")) {
    const extra = (line.match(/<br\/>/g) ?? []).length * 21
    if (/-\)|->>|-->>/.test(line)) height += 54 + extra
    else if (/^\s*Note /.test(line)) height += 46 + extra
    else if (/^\s*(loop|alt|opt|else|par|and)\b/.test(line)) height += 44
  }
  return height
}

/**
 * Mermaid puts the text of a step that a component does by itself on top of the line of that component, so the line cuts through the words.
 * This moves such a text to the right of the line. The drawing gets wider when the text would otherwise run out of it.
 */
function moveSelfTexts(svg: SVGSVGElement) {
  let texts: SVGTextElement[] = []
  let right = 0
  for (const el of Array.from(svg.children)) {
    if (el.matches("text.messageText")) {
      texts.push(el as SVGTextElement)
      continue
    }
    // A step of a component with itself is drawn as a small loop, which is a path. A normal arrow is a line.
    const start = el.matches("path.messageLine0, path.messageLine1") ? /^M\s*([\d.]+)/.exec(el.getAttribute("d") ?? "") : null
    if (start) {
      const x = Number(start[1]) + 26
      for (const text of texts) {
        text.setAttribute("x", String(x))
        text.setAttribute("text-anchor", "start")
        text.style.textAnchor = "start"
        for (const span of Array.from(text.querySelectorAll("tspan"))) if (span.hasAttribute("x")) span.setAttribute("x", String(x))
        right = Math.max(right, x + text.getComputedTextLength() + 16)
      }
    }
    if (!el.matches("text.sequenceNumber")) texts = []
  }
  const box = svg.viewBox.baseVal
  if (right > box.x + box.width) svg.setAttribute("viewBox", `${box.x} ${box.y} ${right - box.x} ${box.height}`)
}

/**
 * Mermaid gives a note over two components the width of the space between those two components, whatever the length of its text.
 * When the two components stand next to each other, a long line of the note then runs past the right edge of its box.
 * This makes such a box wider, by the same amount on both sides, so the text keeps the note margin on both sides.
 * The drawing gets wider when a box would otherwise run out of it.
 */
function fitNotes(svg: SVGSVGElement, margin: number) {
  const box = svg.viewBox.baseVal
  let left = box.x
  let right = box.x + box.width
  for (const rect of Array.from(svg.querySelectorAll<SVGRectElement>("rect.note"))) {
    // Mermaid draws every line of a note as a text of its own.
    const texts = Array.from(rect.parentElement?.querySelectorAll<SVGTextElement>("text.noteText") ?? [])
    if (!texts.length) continue
    const x = rect.x.baseVal.value
    const width = rect.width.baseVal.value
    const need = Math.max(...texts.map((text) => text.getBBox().width)) + 2 * margin
    if (need <= width) continue
    const shift = (need - width) / 2
    rect.setAttribute("x", String(x - shift))
    rect.setAttribute("width", String(need))
    for (const el of texts.flatMap((text) => [text, ...Array.from(text.querySelectorAll("tspan"))]))
      if (el.hasAttribute("x")) el.setAttribute("x", String(Number(el.getAttribute("x")) - shift))
    left = Math.min(left, x - shift - 8)
    right = Math.max(right, x - shift + need + 8)
  }
  if (left < box.x || right > box.x + box.width) svg.setAttribute("viewBox", `${left} ${box.y} ${right - left} ${box.height}`)
}

/**
 * `title` is shown above the diagram.
 * `text` is the Mermaid text. It must start with "sequenceDiagram". It needs no colour settings, because the theme is set here.
 * `intro` is one short line under the title.
 * `listId` is the id of the diagram in the address, for the list "On this page". Without it the id is made from the title.
 */
export function SequenceDiagram({ title, text, intro, listId }: { title: string; text: string; intro?: string; listId?: string }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "")
  const root = useRef<HTMLDivElement>(null)
  const [drawn, setDrawn] = useState<Drawn | null>(null)
  const [failed, setFailed] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const drawing = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)
  // True when the drawing is wider than its frame, so the reader must scroll it sideways.
  const [cut, setCut] = useState(false)

  useEffect(() => {
    let stopped = false
    setFailed(false)
    void (async () => {
      try {
        const mermaid = await loadMermaid()
        // Mermaid measures the texts. The fonts of the page must be ready, or the boxes get the wrong size.
        await document.fonts?.ready
        const { svg } = await mermaid.render(`sequence-${id}`, text)
        if (stopped) return
        const width = Number(/viewBox="[-\d.]+ [-\d.]+ ([\d.]+) [\d.]+"/.exec(svg)?.[1] ?? 0)
        setDrawn({ svg, width })
      } catch {
        if (!stopped) setFailed(true)
      }
    })()
    return () => {
      stopped = true
    }
  }, [id, text])

  // The texts of the steps that a component does by itself move away from its line, and every note gets room for its text.
  // This runs before the browser paints.
  useLayoutEffect(() => {
    const svg = drawing.current?.querySelector("svg")
    if (!svg) return
    moveSelfTexts(svg)
    fitNotes(svg, NOTE_MARGIN)
  }, [drawn])

  // On a narrow screen the drawing is wider than its frame. A line under the drawing then says how to see the rest.
  useEffect(() => {
    const el = scroller.current
    if (!el) return
    const check = () => setCut(el.scrollWidth > el.clientWidth + 4)
    check()
    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(check)
    observer.observe(el)
    return () => observer.disconnect()
  }, [drawn, expanded])

  // In the full view the frame has the focus, so the Esc key closes it.
  useEffect(() => {
    if (expanded) root.current?.focus()
  }, [expanded])

  const onKeyDown = (event: KeyboardEvent) => {
    if (!expanded) return
    if (event.key === "Escape") setExpanded(false)
    // In the full view the arrow keys scroll the diagram. They must not open another chapter.
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") event.stopPropagation()
  }

  return (
    <div
      ref={root}
      {...markBlock("sequence-diagram", title)}
      {...subpart(title, { id: listId, frame: true })}
      tabIndex={expanded ? 0 : -1}
      role="group"
      aria-label={`Sequence diagram: ${title}`}
      onKeyDown={onKeyDown}
      className={cn("bg-card flex flex-col overflow-hidden outline-none", expanded ? "fixed inset-0 z-50" : "rounded-xl border")}
    >
      {/* The bar above the diagram: its name and the button for the full view. */}
      <div className="flex flex-wrap items-start gap-x-6 gap-y-3 border-b px-5 py-4 sm:px-6">
        <div className="min-w-0 flex-1 basis-80">
          <p className="text-lg leading-snug font-bold">{title}</p>
          {intro && <p className="text-muted-foreground mt-1 text-sm leading-relaxed text-pretty">{intro}</p>}
        </div>
        <Button variant="outline" size="sm" onClick={() => setExpanded((v) => !v)} aria-pressed={expanded} className="shrink-0">
          {expanded ? <Minimize2 /> : <Maximize2 />} {expanded ? "Close full view" : "Full view"}
        </Button>
      </div>

      {/*
       * The drawing. Inside the page it takes the width of the frame, but it never gets smaller than is readable.
       * On a small screen the reader scrolls it sideways. In the full view it has its natural size.
       */}
      <div ref={scroller} className={cn("overflow-auto", expanded ? "flex-1 p-6 sm:p-10" : "p-4 sm:p-6")}>
        {drawn ? (
          <div
            ref={drawing}
            role="img"
            aria-label={`${title}. A sequence diagram.`}
            className="mx-auto [&_svg]:block [&_svg]:h-auto [&_svg]:w-full"
            // Inside the page the drawing is never shown below 74% of its size, because smaller text is hard to read.
            // At that size the widest diagram still fits a laptop window of 1280 pixels. A narrower window scrolls the drawing sideways.
            style={expanded ? { width: Math.max(drawn.width, 720) } : { minWidth: Math.round(drawn.width * 0.74), maxWidth: drawn.width }}
            // The text comes from this project, and Mermaid cleans it in its strict mode.
            dangerouslySetInnerHTML={{ __html: drawn.svg }}
          />
        ) : (
          // The frame keeps about the height of the drawing while it is made, so the page does not jump.
          <div role="status" className="flex items-center justify-center" style={{ minHeight: failed ? "12rem" : estimateHeight(text) }}>
            <p className="text-muted-foreground text-center text-sm">
              {failed ? "The diagram could not be drawn. Load the page again to try once more." : "The diagram is being drawn."}
            </p>
          </div>
        )}
      </div>
      {cut && !expanded && (
        <p className="text-muted-foreground border-t px-5 py-3 text-sm sm:px-6">Scroll the diagram sideways to see the rest, or open the full view.</p>
      )}

    </div>
  )
}
