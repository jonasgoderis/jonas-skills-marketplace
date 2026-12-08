import { FlowDiagram } from "@/components/flow"
import { SequenceDiagram } from "@/components/sequence"
import type { ExtraBlock } from "@/content/extra-blocks"
import { describe, flowByName } from "@/content/flows"
import { Wide } from "./index"

/* The renderer of the story-report blocks in `src/content/extra-blocks.ts`. The shared renderer `blocks.tsx` calls it. */
export function ExtraBlockView({ block }: { block: ExtraBlock }) {
  switch (block.block) {
    case "diagram":
      return (
        <Wide>
          <FlowDiagram flow={flowByName(block.tab)} describe={describe} {...block.options} />
        </Wide>
      )
    case "sequence":
      return (
        <Wide>
          <SequenceDiagram title={block.title} intro={block.intro} text={block.text} />
        </Wide>
      )
  }
}
