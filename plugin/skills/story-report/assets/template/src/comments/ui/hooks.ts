import { useEffect, useRef, useState } from "react"

/** Run a function on every frame of the browser while `active` is true. It keeps floating parts next to their element. */
export function useFrame(callback: () => void, active = true) {
  const saved = useRef(callback)
  saved.current = callback
  useEffect(() => {
    if (!active) return
    let id = requestAnimationFrame(function loop() {
      saved.current()
      id = requestAnimationFrame(loop)
    })
    return () => cancelAnimationFrame(id)
  }, [active])
}

/**
 * The places in the application where the commenting tools show a part of themselves, for example the foot of the side panel.
 * A place is an element with the attribute `data-dev-slot`. The side panel can close and open, so the places are looked up again when the page changes.
 */
export function useSlots(): Map<string, HTMLElement> {
  const [slots, setSlots] = useState<Map<string, HTMLElement>>(new Map())
  useEffect(() => {
    let waiting = 0
    const read = () => {
      waiting = 0
      const found = new Map<string, HTMLElement>()
      document.querySelectorAll<HTMLElement>("[data-dev-slot]").forEach((el) => found.set(el.dataset.devSlot!, el))
      setSlots((old) => (old.size === found.size && [...found].every(([key, el]) => old.get(key) === el) ? old : found))
    }
    const later = () => {
      if (!waiting) waiting = requestAnimationFrame(read)
    }
    read()
    const observer = new MutationObserver(later)
    observer.observe(document.body, { childList: true, subtree: true })
    return () => {
      observer.disconnect()
      cancelAnimationFrame(waiting)
    }
  }, [])
  return slots
}

/** A number that grows each time the content of the open page changes. Parts that looked up elements use it to look again. */
export function usePageVersion(routeKey: string): number {
  const [version, setVersion] = useState(0)
  useEffect(() => {
    let waiting = 0
    const bump = () => {
      if (!waiting)
        waiting = window.setTimeout(() => {
          waiting = 0
          setVersion((v) => v + 1)
        }, 150)
    }
    bump()
    const main = document.getElementById("main")
    if (!main) return
    const observer = new MutationObserver(bump)
    observer.observe(main, { childList: true, subtree: true })
    // An information box opens in a portal at the end of the body, outside "main". Its content can hold commented elements.
    observer.observe(document.body, { childList: true })
    return () => {
      observer.disconnect()
      window.clearTimeout(waiting)
    }
  }, [routeKey])
  return version
}

/** True when an element takes up space on the screen. A hidden copy of a block, for example the phone version of a table, does not. */
export const isVisible = (element: Element) => element.getClientRects().length > 0

/** True when the reader is typing in a field. Keys then belong to the field. */
export function isTyping(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null
  return !!el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable)
}
