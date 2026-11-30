import type { Description } from "@/components/flow"

/*
 * What the information panel of a diagram tells about each component.
 * A description matches a component by its label.
 * The first entry whose `match` text is part of the label wins.
 * So put a specific entry before a general one that would also match.
 * The match ignores upper and lower case.
 *
 * A component without an entry shows only its name and its connections.
 * Only write statements that agree with the diagram.
 *
 * Example entry:
 *   {
 *     match: ["Order API"],
 *     summary: "The backend. It is the only part that writes to the database.",
 *     does: ["It checks the rights of the user.", "It starts the next step of a flow."],
 *     tech: "A container app with internal ingress.",
 *     security: ["It is the only writer of the order state."],
 *   },
 */
type Entry = Description & { match: string[] }

const DESCRIPTIONS: Entry[] = []

/** The description of a component, found by its label. */
export function describe(label: string): Description | undefined {
  const l = label.toLowerCase()
  return DESCRIPTIONS.find((d) => d.match.some((m) => l.includes(m.toLowerCase())))
}
