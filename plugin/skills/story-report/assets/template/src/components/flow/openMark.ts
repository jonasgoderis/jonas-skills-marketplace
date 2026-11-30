import { markOpens } from "@/comments/marks"

/** The key of the panel of a node, in the comments. The panel gets the same key with `markOverlay`. */
export const nodePanelKey = (flowId: string, nodeId: string) => `diagram-${flowId}-node-${nodeId}`
/** The key of the notes panel of a diagram. */
export const notesPanelKey = (flowId: string) => `diagram-${flowId}-notes`
/** The key of the legend panel of a diagram. */
export const legendPanelKey = (flowId: string) => `diagram-${flowId}-legend`

/**
 * The mark of a node that opens a panel when it is clicked. "Show in the report" clicks the marked element.
 * The mark sits on the root element inside the node. A click on it bubbles to the node wrapper of React Flow,
 * and that wrapper opens the panel. A node that cannot be clicked opens nothing, so it gets no mark.
 */
export function opensPanel(data: { clickable: boolean; flowId: string }, nodeId: string) {
  return data.clickable ? markOpens(nodePanelKey(data.flowId, nodeId)) : {}
}
