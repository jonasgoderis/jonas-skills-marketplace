import type { FlowEdge, Tone } from "./types"

// Edge colours of the draw.io legends, mapped to the theme tokens.
export const EDGE_COLOR: Record<FlowEdge["tone"], string> = {
  orange: "var(--primary)",
  blue: "var(--status-waiting)",
  purple: "var(--human)",
  green: "var(--status-done)",
  grey: "var(--edge)",
}

// Box fills of the draw.io notes and steps, mapped to the theme tokens.
export const TONE_STYLE: Record<Tone, { bg: string; border: string }> = {
  model: { bg: "color-mix(in oklab, var(--human) 10%, var(--card))", border: "var(--human)" },
  code: { bg: "var(--card)", border: "var(--border)" },
  note: { bg: "var(--accent)", border: "color-mix(in oklab, var(--primary) 60%, var(--border))" },
  info: { bg: "color-mix(in oklab, var(--status-waiting) 14%, var(--card))", border: "var(--status-waiting)" },
  risk: { bg: "color-mix(in oklab, var(--destructive) 12%, var(--card))", border: "var(--destructive)" },
  ok: { bg: "color-mix(in oklab, var(--status-done) 16%, var(--card))", border: "var(--status-done)" },
  warm: { bg: "color-mix(in oklab, var(--item-4) 14%, var(--card))", border: "var(--item-4)" },
  plain: { bg: "var(--card)", border: "var(--border)" },
}

export const TONE_LABEL: Partial<Record<Tone, string>> = {
  model: "🧠 model",
  code: "</> code",
  risk: "safety / risk",
}
