import type { Flow, FlowFile } from "@/components/flow"
import data from "./flows.json"

// The diagrams of the report. `npm run sync:flows` writes flows.json from the draw.io files.
// The settings of that script are in the key "diagrams" of report.config.json.
const file = data as unknown as FlowFile

/** A diagram, found by the name of its tab in draw.io. */
export function flowByName(name: string): Flow {
  const flow = file.flows.find((f) => f.name === name)
  if (!flow) throw new Error(`The diagram "${name}" is not in flows.json. Add its tab to "diagrams.sources" in report.config.json and run "npm run sync:flows".`)
  return flow
}

export { describe } from "./descriptions"
