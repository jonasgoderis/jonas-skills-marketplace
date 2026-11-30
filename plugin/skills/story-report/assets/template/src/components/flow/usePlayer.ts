import { useCallback, useEffect, useRef, useState } from "react"

// Steps through frames 0..count-1. Index -1 is the overview (nothing highlighted).
export function usePlayer(count: number, stepMs = 2600) {
  const [index, setIndex] = useState(-1)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const timer = useRef<number | undefined>(undefined)

  const reset = useCallback(() => {
    setPlaying(false)
    setIndex(-1)
  }, [])

  useEffect(() => {
    if (!playing) return
    timer.current = window.setTimeout(() => {
      setIndex((i) => {
        if (i >= count - 1) {
          setPlaying(false)
          return i
        }
        return i + 1
      })
    }, index === -1 ? 300 : stepMs / speed)
    return () => window.clearTimeout(timer.current)
  }, [playing, index, count, speed, stepMs])

  const toggle = useCallback(() => {
    if (count === 0) return
    setPlaying((p) => {
      if (!p && index >= count - 1) setIndex(-1) // play again from the start
      return !p
    })
  }, [count, index])

  const next = useCallback(() => setIndex((i) => Math.min(count - 1, i + 1)), [count])
  const prev = useCallback(() => setIndex((i) => Math.max(-1, i - 1)), [])
  const goTo = useCallback((i: number) => {
    setPlaying(false)
    setIndex(i)
  }, [])

  return { index, playing, speed, setSpeed, toggle, next, prev, goTo, reset }
}
