import { useEffect, useLayoutEffect, useState, type RefObject } from "react"

/*
 * The sub-parts of a section, for the list "On this page".
 *
 * A sub-part is a named part of a section: a group with a sub-heading, a diagram with its own title, or a decision record.
 * A block marks itself as a sub-part with the data attributes of `subpart()`. An <h3> directly inside the block `Prose` is a sub-part too.
 * The list finds the sub-parts by reading the page after it is drawn, and again whenever the page changes.
 * So a diagram that is loaded later, or a block that shows only in some cases, needs no extra work.
 * The marks of the comment mode are separate attributes. A sub-part mark does not change them.
 */

type Attrs = Record<string, string>

/** The elements that count as a sub-part. */
const SELECTOR = "[data-subpart], [data-prose] > h3"

/** The word "page" is reserved in the address of a page. A sub-part never gets it as its id. */
const RESERVED = new Set(["page"])

/** A short id for the address, made from a title. For example "Level 1: the system context" gives "level-1-the-system-context". */
export function slugify(title: string): string {
  const slug = title
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
  // A long id is cut at a hyphen, so it stays readable in the address.
  const short = slug.length > 48 ? slug.slice(0, 48).replace(/-[^-]*$/, "") : slug
  return short || "part"
}

/**
 * The marks of a sub-part. Spread them on the outer element of the block.
 * `title` is the full title. `short` replaces it in the list when the title is long.
 * `id` replaces the id made from the title, for a short and stable address.
 * `frame` says that the block is a diagram with a title bar.
 * A section with one diagram and nothing else that is named gets no sub-part in the list, because it would repeat the section.
 */
export function subpart(title: string, options: { short?: string; id?: string; frame?: boolean } = {}): Attrs {
  const attrs: Attrs = { "data-subpart": options.short ?? title }
  if (options.short) attrs["data-subpart-full"] = title
  if (options.id) attrs["data-subpart-id"] = options.id
  if (options.frame) attrs["data-subpart-frame"] = ""
  return attrs
}

/** The marks of the block `Prose`. They let its <h3> headings count as sub-parts. */
export const PROSE: Attrs = { "data-prose": "" }

export interface Subpart {
  id: string
  /** The text in the list. */
  title: string
  /** The full title, for the tooltip of the list item. */
  full: string
  element: HTMLElement
}

/**
 * The sub-parts of one section, in page order.
 * A sub-part inside another sub-part is left out, for example a diagram inside a group. The group already leads to it.
 * A sub-part that is not shown (for example a block for phones only) is left out too.
 * Two sub-parts with the same id get a number, so every id is unique within its section.
 */
export function subpartsOf(section: HTMLElement): Subpart[] {
  const found: (Subpart & { frame: boolean })[] = []
  const used = new Set<string>()
  for (const element of Array.from(section.querySelectorAll<HTMLElement>(SELECTOR))) {
    const outer = element.parentElement?.closest<HTMLElement>(SELECTOR)
    if (outer && section.contains(outer)) continue
    if (element.getClientRects().length === 0) continue
    const title = (element.dataset.subpart ?? element.textContent ?? "").replace(/\s+/g, " ").trim()
    if (!title) continue
    const base = element.dataset.subpartId || slugify(title)
    let id = RESERVED.has(base) ? `${base}-1` : base
    for (let n = 2; used.has(id); n++) id = `${base}-${n}`
    used.add(id)
    found.push({ id, title, full: element.dataset.subpartFull ?? title, element, frame: element.hasAttribute("data-subpart-frame") })
  }
  // One diagram alone would only repeat the title of its section.
  if (found.length === 1 && found[0].frame) return []
  return found.map(({ frame: _frame, ...rest }) => rest)
}

/** The element of one sub-part, by its id in the address. It uses the same rules as the list, so the ids always match. */
export function findSubpart(section: HTMLElement, id: string): HTMLElement | null {
  return subpartsOf(section).find((part) => part.id === id)?.element ?? null
}

/** The sub-parts of every section of a page. The key is the id of the section. */
export type SubpartMap = Record<string, Subpart[]>

const signature = (map: SubpartMap) =>
  Object.entries(map)
    .map(([section, parts]) => `${section}:${parts.map((part) => `${part.id}=${part.title}`).join("|")}`)
    .join("\n")

/**
 * The sub-parts of the sections inside `root`, kept up to date while the page changes.
 * It reads the page only while `enabled` is true, so a narrow screen without the list does no work.
 * The result changes only when an id or a title changes, so a diagram that redraws itself does not redraw the list.
 * The elements are always the current ones, also when a block was drawn again with the same title.
 */
export function useSubparts(root: RefObject<HTMLElement | null>, sectionIds: string[], enabled: boolean): SubpartMap {
  const [map, setMap] = useState<SubpartMap>({})
  const key = sectionIds.join(" ")

  // A layout effect reads the page before the browser paints it, so the list does not appear a moment later.
  useLayoutEffect(() => {
    const page = root.current
    if (!enabled || !page) {
      setMap({})
      return
    }
    let last = ""
    let timer = 0
    const scan = () => {
      timer = 0
      const next: SubpartMap = {}
      for (const id of key.split(" ")) {
        const section = id ? page.querySelector<HTMLElement>(`#${CSS.escape(id)}`) : null
        if (section) next[id] = subpartsOf(section)
      }
      const sig = signature(next)
      // The same ids and titles: keep the state, but take the current elements.
      if (sig === last) {
        setMap((current) => (sameElements(current, next) ? current : next))
        return
      }
      last = sig
      setMap(next)
    }
    scan()
    // A diagram that plays changes the page often. The list reads the page at most a few times per second.
    const later = () => {
      if (!timer) timer = window.setTimeout(scan, 150)
    }
    const observer = new MutationObserver(later)
    observer.observe(page, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-subpart", "data-subpart-id"] })
    return () => {
      observer.disconnect()
      window.clearTimeout(timer)
    }
  }, [root, key, enabled])

  return map
}

function sameElements(a: SubpartMap, b: SubpartMap) {
  return Object.keys(b).every((section) => b[section].every((part, index) => a[section]?.[index]?.element === part.element))
}

/** True while the media query matches. It follows a change of the window size. */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => typeof window !== "undefined" && window.matchMedia(query).matches)
  useEffect(() => {
    const list = window.matchMedia(query)
    const onChange = () => setMatches(list.matches)
    onChange()
    list.addEventListener("change", onChange)
    return () => list.removeEventListener("change", onChange)
  }, [query])
  return matches
}

/**
 * The width from which the list "On this page" shows: 90rem, 1440 pixels, a common laptop width.
 * Keep it the same as the class `min-[90rem]:block` of the list.
 */
export const PAGE_LIST_QUERY = "(min-width: 90rem)"
