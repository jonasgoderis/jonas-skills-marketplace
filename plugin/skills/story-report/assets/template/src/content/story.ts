import type { Chapter, Part, Section, Source, SubPage } from "./types"

/*
 * The information architecture of the report.
 *
 * This file is the single place that defines the story: the parts, the chapters, the pages below a chapter,
 * the sections, and the sources of every section. The pages and the navigation are generated from it.
 * The text of a section lives in `chapters/<chapter id>.ts`. A section without text shows its `purpose` as a placeholder.
 *
 * Everything below is a starter skeleton. Replace it with the story of the project.
 */

/**
 * Makes a page below a chapter for one flow or one process, with three standard sections:
 * what it does, its architecture (an interactive draw.io diagram) and its sequence (a Mermaid diagram).
 * A page can add its own sections with `extraSections`.
 */
export function diagramPage(page: {
  id: string
  navTitle: string
  title: string
  question: string
  /** The documentation page that describes this flow. */
  doc?: string
  /** The draw.io file that holds the diagrams of this flow. */
  drawing?: string
  /** The names of the tabs in that draw.io file that show this flow. */
  tabs: string[]
  /** What happens to the real case in this flow. Leave it out when there is nothing concrete to say. */
  thread?: string
  /** Extra sections of this page only. Each one stands right after the standard section named in `after`. */
  extraSections?: { after: "what" | "architecture" | "sequence"; section: Section }[]
}): SubPage {
  const doc: Source[] = page.doc ? [{ where: "confluence", name: page.doc }] : []
  const drawings: Source[] = page.drawing ? page.tabs.map((tab) => ({ where: "drawio", name: `${page.drawing}, tab "${tab}"` })) : []
  const standard: Section[] = [
    {
      id: "what",
      title: "What this flow does",
      kind: "narrative",
      purpose: "When the flow starts, what it does and what it delivers, in a few sentences.",
      status: "empty",
      sources: [...doc, ...drawings],
    },
    {
      id: "architecture",
      title: "The architecture",
      kind: "interactive",
      purpose: "The components of the flow and how they connect. The reader can play the flow step by step.",
      status: "empty",
      sources: drawings,
    },
    {
      id: "sequence",
      title: "The sequence",
      kind: "sequence",
      purpose: "Who calls whom, in which order.",
      status: "empty",
      sources: doc,
    },
  ]
  const sections = standard.flatMap((section) => [
    section,
    ...(page.extraSections ?? []).filter((extra) => extra.after === section.id).map((extra) => extra.section),
  ])
  return { id: page.id, navTitle: page.navTitle, title: page.title, question: page.question, thread: page.thread, diagrams: page.tabs, sections }
}

export const parts: Part[] = [
  { id: "why", title: "Why", summary: "[Why the client wants to change: the problem and what we learned.]", chapterIds: ["challenge"] },
  { id: "what", title: "What", summary: "[What will change, and what the product is.]", chapterIds: ["solution"] },
  { id: "how", title: "How", summary: "[How the product works and how it fits with what the client has.]", chapterIds: ["how-it-works"] },
  { id: "next", title: "Next", summary: "[How we build it, and the decision we ask for.]", chapterIds: ["decision"] },
]

export const chapters: Chapter[] = [
  {
    id: "challenge",
    number: 1,
    navTitle: "The challenge",
    title: "The challenge",
    question: "[The question of the client that this chapter answers]",
    keyMessage: "",
    bridge: "[The sentence that leads to chapter 2]",
    audience: ["[Role]"],
    sections: [
      {
        id: "context",
        title: "The context",
        kind: "narrative",
        purpose: "Who the client is, and why this question matters now.",
        status: "empty",
        sources: [],
      },
      {
        id: "today",
        title: "How it works today",
        kind: "figures",
        purpose: "The size of the problem in a few numbers.",
        status: "empty",
        sources: [],
      },
    ],
  },
  {
    id: "solution",
    number: 2,
    navTitle: "The solution",
    title: "The solution",
    question: "[The question of the client that this chapter answers]",
    keyMessage: "",
    bridge: "[The sentence that leads to chapter 3]",
    audience: ["[Role]"],
    sections: [
      {
        id: "scope",
        title: "What is in scope",
        kind: "table",
        purpose: "What the product does, and what it does not do.",
        status: "empty",
        sources: [],
      },
      {
        id: "prototype",
        title: "See it work",
        kind: "link",
        purpose: "A link to the clickable prototype. The report links to it and does not embed it.",
        status: "empty",
        sources: [],
      },
    ],
  },
  {
    id: "how-it-works",
    number: 3,
    navTitle: "How it works",
    title: "How it works",
    question: "[The question of the client that this chapter answers]",
    keyMessage: "",
    bridge: "[The sentence that leads to chapter 4]",
    audience: ["[Role]"],
    pagesLabel: "Flow",
    sections: [
      {
        id: "overview",
        title: "The flows at a glance",
        kind: "narrative",
        purpose: "The flows of the product in one view, with a link to the page of each flow.",
        status: "empty",
        sources: [],
      },
    ],
    pages: [
      diagramPage({
        id: "example-flow",
        navTitle: "Example flow",
        title: "[Name of the flow]",
        question: "[What happens in this flow?]",
        tabs: [],
      }),
    ],
  },
  {
    id: "decision",
    number: 4,
    navTitle: "The decision",
    title: "The decision",
    question: "[What do we ask the client to decide?]",
    keyMessage: "",
    bridge: "",
    audience: ["[Role]"],
    sections: [
      {
        id: "options",
        title: "The options",
        kind: "decision",
        purpose: "The options, the recommendation, and why.",
        status: "empty",
        sources: [],
      },
      {
        id: "next-steps",
        title: "The next steps",
        kind: "narrative",
        purpose: "What happens after the decision, and what the build needs from the client.",
        status: "empty",
        sources: [],
      },
    ],
  },
]

export const pageOf = (chapterId: string, pageId: string) => chapters.find((c) => c.id === chapterId)?.pages?.find((p) => p.id === pageId)
export const chapterById = (id: string) => chapters.find((c) => c.id === id)
export const partOfChapter = (id: string) => parts.find((p) => p.chapterIds.includes(id))
