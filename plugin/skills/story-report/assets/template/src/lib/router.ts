import { useEffect, useState } from "react"

/*
 * A small hash router. The hosting platform serves static files only,
 * so the address of a page lives after the "#" and no server set-up is needed.
 * The word "page" is reserved in the address, so no section may have the id "page".
 * A sub-part of a section (a group, a diagram, a decision record) can follow the section in the address.
 * Its id comes from `src/lib/subparts.tsx`, which never gives a sub-part the id "page".
 *
 *   #/                         the cover
 *   #/chapter/<id>             a chapter
 *   #/chapter/<id>/<section>   a chapter, scrolled to a section
 *   #/chapter/<id>/<section>/<sub-part>    a chapter, scrolled to a sub-part of a section
 *   #/chapter/<id>/page/<page>             a page below a chapter, for example one flow
 *   #/chapter/<id>/page/<page>/<section>   that page, scrolled to a section
 *   #/chapter/<id>/page/<page>/<section>/<sub-part>   that page, scrolled to a sub-part of a section
 *   #/content-map              the content map (working view)
 *   #/definitions              the definitions of the words that come back often
 *   #/definitions/<term>       the definitions, scrolled to one term
 */
export type Route =
  | { page: "cover" }
  | { page: "chapter"; chapterId: string; pageId?: string; sectionId?: string; subpartId?: string }
  | { page: "content-map" }
  | { page: "definitions"; termId?: string }

function parse(hash: string): Route {
  const parts = hash.replace(/^#\/?/, "").split("/").filter(Boolean)
  if (parts[0] === "chapter" && parts[1]) {
    if (parts[2] === "page" && parts[3])
      return { page: "chapter", chapterId: parts[1], pageId: parts[3], sectionId: parts[4], subpartId: parts[4] ? parts[5] : undefined }
    return { page: "chapter", chapterId: parts[1], sectionId: parts[2], subpartId: parts[2] ? parts[3] : undefined }
  }
  if (parts[0] === "content-map") return { page: "content-map" }
  if (parts[0] === "definitions") return { page: "definitions", termId: parts[1] }
  return { page: "cover" }
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parse(window.location.hash))
  useEffect(() => {
    const onChange = () => setRoute(parse(window.location.hash))
    window.addEventListener("hashchange", onChange)
    return () => window.removeEventListener("hashchange", onChange)
  }, [])
  return route
}

/** The end of the address of a chapter or a page: the section, and the sub-part in it. A sub-part needs a section. */
const place = (sectionId?: string, subpartId?: string) => (sectionId ? `/${sectionId}${subpartId ? `/${subpartId}` : ""}` : "")

export const href = {
  cover: () => "#/",
  chapter: (chapterId: string, sectionId?: string, subpartId?: string) => `#/chapter/${chapterId}${place(sectionId, subpartId)}`,
  subPage: (chapterId: string, pageId: string, sectionId?: string, subpartId?: string) =>
    `#/chapter/${chapterId}/page/${pageId}${place(sectionId, subpartId)}`,
  contentMap: () => "#/content-map",
  definitions: (termId?: string) => `#/definitions${termId ? `/${termId}` : ""}`,
}

export function navigate(to: string) {
  window.location.hash = to
}
