import type { ChapterText } from "../blocks"

/*
 * The text of chapter 1. This is an example of every common block. Replace it with the text of the project.
 * Sources: list them in `story.ts`, on the section. Never name personal notes as a source.
 */
export const challenge: ChapterText = {
  keyMessage: "[The one sentence the reader must remember from this chapter.]",
  sections: {
    context: {
      status: "draft",
      blocks: [
        {
          block: "prose",
          items: [
            "[Who the client is, in one or two plain sentences.]",
            "[Why the question matters now, in two or three plain sentences that build on each other.] **[The one point the reader must not miss.]**",
          ],
        },
        { block: "quote", quote: "[A short quote that shows the problem in the words of the client.]", role: "[Role], user interview" },
        {
          block: "table",
          columns: ["Option", "What it means", "Why it matters"],
          rows: [
            ["[First]", "[Explanation]", "[Reason]"],
            ["[Second]", "[Explanation]", "{{missing: the figure the client still has to send}}"],
          ],
          caption: "[One line on where this table comes from.]",
        },
      ],
    },
    today: {
      status: "draft",
      blocks: [
        {
          block: "figures",
          generated: true,
          figures: [
            { value: "1,200", label: "[What the number means]", source: "[Source]" },
            { value: "3 weeks", label: "[What the number means]", source: "[Source]" },
            { value: "40%", label: "[What the number means]", source: "[Source]" },
          ],
        },
        { block: "working-note", title: "[What is still missing]", body: ["[Why it is missing, and who must provide it.]"] },
      ],
    },
  },
}
