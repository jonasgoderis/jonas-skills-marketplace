/*
 * The look of a sequence diagram. This is the one place for it: a diagram text needs no colour settings of its own.
 *
 * The colours and the font come from the theme of the report (`src/styles/theme.css`), read when a diagram is drawn.
 * So a new brand changes the diagrams too. Mermaid measures every text with this font, so it must be the font of the page.
 * The theme tokens must be plain colours (hex or rgb), because Mermaid computes shades from them.
 */

/** One token of the theme, with a fallback for a token that is missing. */
function token(name: string, fallback: string): string {
  if (typeof document === "undefined") return fallback
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback
}

export function sequenceTheme() {
  const font = token("--font-body", "ui-sans-serif, system-ui, sans-serif")
  const text = token("--foreground", "#1f2328")
  const muted = token("--muted-foreground", "#5c6066")
  const line = token("--edge", "#7d8087")
  const border = token("--border", "#d9d8d0")
  const soft = token("--secondary", "#ecebe4")
  const card = token("--card", "#ffffff")
  const page = token("--background", "#f7f7f4")
  // The accent marks only the bar that shows a busy component.
  const accentSoft = token("--accent", "#dfe5fb")
  const accentStrong = token("--brand-strong", "#2b4bc0")

  const variables = {
    fontFamily: font,
    fontSize: "16px",
    background: card,
    primaryColor: soft,
    primaryTextColor: text,
    primaryBorderColor: border,
    secondaryColor: card,
    tertiaryColor: card,
    lineColor: line,
    textColor: text,
    // The boxes of the components at the top and the bottom.
    actorBkg: soft,
    actorBorder: border,
    actorTextColor: text,
    actorLineColor: border,
    // The arrows and their texts.
    signalColor: text,
    signalTextColor: text,
    // The frames of "loop", "alt" and "opt".
    labelBoxBkgColor: soft,
    labelBoxBorderColor: border,
    labelTextColor: text,
    loopTextColor: muted,
    // The notes.
    noteBkgColor: page,
    noteBorderColor: border,
    noteTextColor: text,
    // The bar on a lifeline while a component is busy.
    activationBkgColor: accentSoft,
    activationBorderColor: accentStrong,
    // The number in the circle at the start of an arrow.
    sequenceNumberColor: "#ffffff",
  }

  /** Extra style rules that the theme variables do not cover. */
  const css = `
  .actor { stroke-width: 1px; }
  text.actor > tspan { font-weight: 600; }
  /* A text on an arrow gets a thin edge in the colour of the background, so a line behind it does not cut through the letters. */
  .messageText { paint-order: stroke; stroke: ${card}; stroke-width: 5px; stroke-linejoin: round; }
  .labelText, .labelText > tspan { font-weight: 700; font-size: 12px; letter-spacing: 0.04em; }
  .loopText, .loopText > tspan { font-size: 13.5px; font-weight: 600; }
  .loopLine { stroke: ${line}; stroke-dasharray: 4 4; }
  .sequenceNumber { font-size: 12px; font-weight: 700; }
`
  return { font, variables, css }
}
