import { FileCheck2, Inbox, Route, Sparkles } from "lucide-react"
import type { CoverStory } from "@/components/hero/types"

/*
 * The animated story on the cover.
 * These steps are placeholders. Replace them with the story of the project.
 * A story has 3 to 6 steps. Each step names the part of the scene that acts in it.
 * The parts are "person", "system", "document" and "flow" (the line between them).
 */
export const coverStory: CoverStory = {
  title: "The product in four steps (placeholder)",
  actors: { person: "The team", system: "The product", document: "The result" },
  steps: [
    { label: "Receive", caption: "Placeholder: a person brings a request to the product.", icon: Inbox, acts: "person" },
    { label: "Understand", caption: "Placeholder: the request and its context travel to the product.", icon: Route, acts: "flow" },
    { label: "Decide", caption: "Placeholder: the product works out what to do with the request.", icon: Sparkles, acts: "system" },
    { label: "Deliver", caption: "Placeholder: the product delivers a result that the person can use.", icon: FileCheck2, acts: "document" },
  ],
}
