import { useEffect, useMemo, useRef, useState } from "react"
import { ChevronRight } from "lucide-react"
import { cn } from "cn"
import { Button } from "@/components/ui/button"
import { newCommentFrom } from "../anchor"
import { useCommentUi } from "./context"
import { Floating } from "./Floating"
import { placeOf } from "./names"
import { lastClick, Outline } from "./Picker"
import { Textarea } from "./Textarea"

/**
 * The box for a new comment. It opens after a click on an element.
 * The row of names lets the reader choose a larger part, for example the whole table and not one cell.
 */
export function Composer() {
  const { draft, setDraft, run } = useCommentUi()
  const [level, setLevel] = useState(0)
  const [text, setText] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const field = useRef<HTMLTextAreaElement>(null)
  // The place of the click, counted from the upper left corner of each target. It is fixed at the moment of the click.
  const offsets = useMemo(
    () =>
      (draft ?? []).map((item) => {
        const rect = item.element.getBoundingClientRect()
        return { dx: lastClick.x - rect.left, dy: lastClick.y - rect.top }
      }),
    [draft],
  )

  // A new click starts with the smallest part again, and keeps the text that was typed.
  useEffect(() => {
    setLevel(0)
    setError(null)
    // The box becomes visible on the next frame. A field that is not visible yet cannot take the focus.
    const timer = window.setTimeout(() => field.current?.focus(), 60)
    return () => window.clearTimeout(timer)
  }, [draft])

  if (!draft) return null
  const target = draft[Math.min(level, draft.length - 1)]
  const place = placeOf(target)

  const close = () => {
    setDraft(null)
    setText("")
  }
  const save = async () => {
    if (!text.trim() || busy) return
    setBusy(true)
    const problem = await run((store) => store.add(newCommentFrom(target, text.trim())))
    setBusy(false)
    if (problem) setError(problem)
    else close()
  }

  return (
    <>
      <Outline element={target.element} />
      <Floating anchor={() => target.element} offset={offsets[Math.min(level, draft.length - 1)] ?? null}>
        <div className="space-y-4 p-5">
          <div>
            <p className="text-base font-bold">
              {target.label} <span className="text-muted-foreground font-normal">in {place.section ?? place.page}</span>
            </p>
            {target.snapshot && <p className="text-muted-foreground mt-1 line-clamp-2 text-sm">“{target.snapshot}”</p>}
          </div>

          {draft.length > 1 && (
            <div>
              <p className="text-muted-foreground mb-1.5 text-xs font-semibold tracking-wide uppercase">Comment on</p>
              <div className="flex flex-wrap items-center gap-1">
                {draft.map((item, index) => (
                  <span key={index} className="flex items-center gap-1">
                    {index > 0 && <ChevronRight className="text-muted-foreground size-3.5" aria-hidden />}
                    <button
                      type="button"
                      onClick={() => {
                        setLevel(index)
                        field.current?.focus()
                      }}
                      aria-pressed={index === level}
                      className={cn("rounded-md border px-2 py-1 text-xs", index === level ? "bg-foreground text-background border-foreground font-semibold" : "hover:bg-secondary")}
                    >
                      {item.label}
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}

          <Textarea
            ref={field}
            value={text}
            placeholder="What should change here?"
            onChange={(event) => setText(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) void save()
              if (event.key === "Escape") {
                event.stopPropagation()
                close()
              }
            }}
          />
          {error && <p className="text-destructive text-sm">{error}</p>}
          <div className="flex items-center justify-between gap-3">
            <p className="text-muted-foreground text-xs">Ctrl or ⌘ + Enter saves. Esc cancels.</p>
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" onClick={close}>
                Cancel
              </Button>
              <Button size="sm" onClick={() => void save()} disabled={!text.trim() || busy}>
                Save
              </Button>
            </div>
          </div>
        </div>
      </Floating>
    </>
  )
}
