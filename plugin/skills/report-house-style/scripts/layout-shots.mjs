#!/usr/bin/env node
/*
 * Layout screenshots of a deliverable in the house style (a page, a small app or a story report), for the layout review.
 *
 * It opens every page of the running report at four viewports, with the working view on and off,
 * takes a full-page screenshot of each, and runs a few mechanical checks in the page.
 * The reviewer still looks at every screenshot: the checks only point at likely problems.
 *
 * Run it from the project folder, while `npm run dev` (or `npm run preview`) runs:
 *
 *   node <skill>/scripts/layout-shots.mjs [--url http://localhost:5173/] [--out _layout-shots]
 *                                         [--routes "#/,#/chapter/challenge"] [--viewports 1440x900,390x800]
 *                                         [--chrome /path/to/chrome]
 *
 * Without --routes it finds the pages itself. In a story report: the cover, every chapter and page below a chapter, and the definitions.
 * In a page or a small app: the start page and every view that a link on it leads to ("#/...").
 * It needs the npm package "playwright" in the project (the template has it) and a Chromium for it
 * (`npx playwright install chromium` once). `--chrome` uses a Chromium that is already on the computer instead.
 *
 * Output: one PNG per page, viewport and view, and `report.json` with the findings. It prints a short summary.
 */
import fs from "node:fs"
import path from "node:path"
import { createRequire } from "node:module"

const args = Object.fromEntries(
  process.argv.slice(2).reduce((pairs, arg, i, all) => (arg.startsWith("--") ? [...pairs, [arg.slice(2), all[i + 1]]] : pairs), []),
)
const base = (args.url ?? "http://localhost:5173/").replace(/#.*$/, "")
const out = path.resolve(args.out ?? "_layout-shots")
const viewports = (args.viewports ?? "1440x900,1920x1080,1280x800,390x800").split(",").map((v) => {
  const [width, height] = v.split("x").map(Number)
  return { width, height }
})
const WORKING_VIEW_KEY = "report.working-view"

let chromium
try {
  chromium = createRequire(path.join(process.cwd(), "package.json"))("playwright").chromium
} catch {
  console.error('layout-shots: the package "playwright" is not installed in this project. Run "npm install -D playwright".')
  process.exit(1)
}

const slug = (route) => route.replace(/^#\/?/, "").replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") || "cover"

/** A story report: its pages, read from the content map. Empty when the deliverable has no content map. */
async function storyPages(browser) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  await page.addInitScript((key) => localStorage.setItem(key, "1"), WORKING_VIEW_KEY)
  await page.goto(base + "#/content-map", { waitUntil: "networkidle" })
  const found = await page.$$eval("a[href^='#/chapter/']", (links) => links.map((a) => a.getAttribute("href")))
  await page.close()
  // A link to a section scrolls inside a page. Only the page itself is needed.
  const pages = new Set(
    found.map((href) => {
      const parts = href.replace(/^#\//, "").split("/")
      return parts[2] === "page" ? `#/${parts.slice(0, 4).join("/")}` : `#/${parts.slice(0, 2).join("/")}`
    }),
  )
  return pages.size ? ["#/", ...pages, "#/definitions"] : []
}

/** A page or a small app: the start page and every view that a link on it leads to. A single page has only "#/". */
async function linkedViews(browser) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  await page.goto(base + "#/", { waitUntil: "networkidle" })
  const found = await page.$$eval("a[href^='#/']", (links) => links.map((a) => a.getAttribute("href")))
  await page.close()
  // One screenshot per view. A link to a place inside a view (a third part in the address) adds nothing.
  const views = new Set(found.map((href) => `#/${href.replace(/^#\//, "").split("/").slice(0, 2).filter(Boolean).join("/")}`))
  views.delete("#/")
  return ["#/", ...views]
}

/** The pages to take: the story pages when the deliverable is a story report, otherwise the linked views. */
async function discover(browser) {
  const story = await storyPages(browser)
  return story.length ? story : linkedViews(browser)
}

/** Mechanical checks inside the page. Each finding names the element and what is wrong. */
function checks() {
  const findings = []
  const describe = (el) => {
    const text = (el.innerText || el.getAttribute("aria-label") || "").trim().replace(/\s+/g, " ").slice(0, 60)
    return `<${el.tagName.toLowerCase()}${el.className && typeof el.className === "string" ? ` class="${el.className.split(" ").slice(0, 3).join(" ")}…"` : ""}> "${text}"`
  }
  const visible = (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden"

  // 1. The page scrolls sideways.
  if (document.documentElement.scrollWidth > window.innerWidth + 1) {
    findings.push({ check: "page-overflow", detail: `the page is ${document.documentElement.scrollWidth}px wide in a ${window.innerWidth}px window` })
  }

  // 2. Text that touches the border of its box: less than 8px between a text line and a side that has a visible border.
  // Small labels such as badges and chips (less than 32px high) are left out: their tight padding is a design choice.
  const SIDES = ["Top", "Right", "Bottom", "Left"]
  const borderSides = (el) => {
    const style = getComputedStyle(el)
    return SIDES.filter((side) => parseFloat(style[`border${side}Width`]) > 0 && style[`border${side}Style`] !== "none")
  }
  const boxes = [...document.querySelectorAll("main *")].filter((el) => visible(el) && borderSides(el).length > 0)
  for (const box of boxes) {
    const outer = box.getBoundingClientRect()
    if (outer.width < 40 || outer.height < 32) continue
    const sides = borderSides(box)
    const walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT)
    let tight = null
    while (walker.nextNode()) {
      const node = walker.currentNode
      if (!node.textContent.trim() || !visible(node.parentElement)) continue
      // A text inside a deeper bordered box is checked against that box, not this one.
      if (boxes.some((b) => b !== box && box.contains(b) && b.contains(node))) continue
      const range = document.createRange()
      range.selectNodeContents(node)
      for (const r of range.getClientRects()) {
        // Hidden text for screen readers, and text scrolled out of a scrolling box, are not on screen.
        if (r.width <= 1 || r.height <= 1) continue
        if (r.right > outer.right + 1 || r.left < outer.left - 1 || r.bottom > outer.bottom + 1 || r.top < outer.top - 1) continue
        const gaps = { Top: r.top - outer.top, Right: outer.right - r.right, Bottom: outer.bottom - r.bottom, Left: r.left - outer.left }
        const gap = Math.min(...sides.map((side) => gaps[side]))
        if (gap < 8 && (tight === null || gap < tight)) tight = gap
      }
    }
    if (tight !== null) findings.push({ check: "text-touches-border", detail: `${Math.round(tight)}px between text and border: ${describe(box)}` })
  }

  // 3. Lines that are too long to read: more than about 90 characters per line in running text.
  for (const p of document.querySelectorAll("main p, main li")) {
    if (!visible(p)) continue
    const style = getComputedStyle(p)
    const lineHeight = parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.5
    const lines = Math.round(p.getBoundingClientRect().height / lineHeight)
    if (lines < 2) continue
    const perLine = p.innerText.length / lines
    if (perLine > 90) findings.push({ check: "long-lines", detail: `about ${Math.round(perLine)} characters per line: ${describe(p)}` })
  }

  // 4. Tables that are cut off without a way to scroll.
  for (const table of document.querySelectorAll("main table")) {
    if (!visible(table)) continue
    let parent = table.parentElement
    while (parent && parent !== document.body && getComputedStyle(parent).overflowX === "visible") parent = parent.parentElement
    const frame = parent ?? document.body
    const scrolls = ["auto", "scroll"].includes(getComputedStyle(frame).overflowX)
    if (table.getBoundingClientRect().width > frame.getBoundingClientRect().width + 1 && !scrolls) {
      findings.push({ check: "table-cut-off", detail: describe(table) })
    }
  }

  // 5. Blocks that stand too close together: less than 16px between two neighbouring blocks of a section.
  // A section stacks its blocks in an element with a "space-y-" class (the shared block Stack).
  for (const stack of document.querySelectorAll("main section [class*='space-y-']")) {
    const children = [...stack.children].filter(visible)
    for (let i = 1; i < children.length; i++) {
      const gap = children[i].getBoundingClientRect().top - children[i - 1].getBoundingClientRect().bottom
      if (gap >= 0 && gap < 16) findings.push({ check: "blocks-too-close", detail: `${Math.round(gap)}px above ${describe(children[i])}` })
    }
  }

  return findings
}

let browser
try {
  browser = await chromium.launch(args.chrome ? { executablePath: args.chrome } : {})
} catch (error) {
  console.error(String(error).split("\n")[0])
  console.error('layout-shots: no browser for Playwright. Run "npx playwright install chromium", or pass --chrome <path to a Chromium>.')
  process.exit(1)
}
const routes = args.routes ? args.routes.split(",").map((r) => r.trim()) : await discover(browser)
fs.mkdirSync(out, { recursive: true })

const report = []
for (const viewport of viewports) {
  for (const working of [true, false]) {
    const context = await browser.newContext({ viewport })
    await context.addInitScript(([key, value]) => {
      try {
        localStorage.setItem(key, value)
      } catch {
        // No storage: the default view is used.
      }
    }, [WORKING_VIEW_KEY, working ? "1" : "0"])
    const page = await context.newPage()
    for (const route of routes) {
      await page.goto(base + route, { waitUntil: "networkidle" })
      // Let diagrams draw and the cover animation settle on a step.
      await page.waitForTimeout(800)
      const file = `${slug(route)}_${viewport.width}x${viewport.height}_${working ? "working" : "client"}.png`
      await page.screenshot({ path: path.join(out, file), fullPage: true })
      const findings = await page.evaluate(checks)
      report.push({ route, viewport: `${viewport.width}x${viewport.height}`, view: working ? "working" : "client", file, findings })
    }
    await context.close()
  }
}
await browser.close()

fs.writeFileSync(path.join(out, "report.json"), JSON.stringify(report, null, 2))
const total = report.reduce((n, r) => n + r.findings.length, 0)
console.log(`layout-shots: ${report.length} screenshots in ${out}`)
console.log(`layout-shots: ${total} findings. Details per screenshot in report.json.`)
const byCheck = {}
for (const r of report) for (const f of r.findings) byCheck[f.check] = (byCheck[f.check] ?? 0) + 1
for (const [check, count] of Object.entries(byCheck)) console.log(`  ${check}: ${count}`)
