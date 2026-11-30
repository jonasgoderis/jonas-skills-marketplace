import type { Section, SectionStatus } from "../types"
import type { ChapterText, SectionText } from "../blocks"
import { challenge } from "./challenge"

/*
 * The text registry. Every chapter with text has one file in this folder, named after the id of the chapter.
 * The structure of the story stays in `src/content/story.ts`. The key below is the id of the chapter.
 */
export const content: Record<string, ChapterText> = {
  challenge,
}

/** The text of a section. Give the id of the page when the section belongs to a page below the chapter. */
export const sectionText = (chapterId: string, sectionId: string, pageId?: string): SectionText | undefined =>
  pageId ? content[chapterId]?.pages?.[pageId]?.sections[sectionId] : content[chapterId]?.sections[sectionId]

/** The status of a section: from its text when it has text, otherwise from the structure. */
export const statusOf = (chapterId: string, section: Section, pageId?: string): SectionStatus =>
  sectionText(chapterId, section.id, pageId)?.status ?? section.status

export const keyMessageOf = (chapterId: string, fallback: string, pageId?: string): string =>
  (pageId ? content[chapterId]?.pages?.[pageId]?.keyMessage : content[chapterId]?.keyMessage) ?? fallback
