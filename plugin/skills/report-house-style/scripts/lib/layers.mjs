/*
 * Copy template layers into a new project folder, one on top of the other.
 *
 * The house style is the first layer (assets/base/). A deliverable template is the next one: assets/page/ or assets/app/
 * of this skill, or the template of the story-report skill. A file in a later layer replaces the same file in an
 * earlier one. That is how a layer swaps a small seam of the base, for example `src/styles/extra.css`.
 *
 * Two files are not replaced but combined:
 * - package.json: "scripts", "dependencies" and "devDependencies" are merged, so a layer lists only what it adds.
 *   Other fields come from the last layer that has them.
 * - CLAUDE.md: when the target folder already had one, it is kept, and the template rules go to `rulesName` instead.
 *
 * The package name is set in package.json and package-lock.json.
 */
import fs from "node:fs"
import path from "node:path"

const SKIP = new Set(["node_modules", "dist", ".DS_Store"])
const MERGED = ["scripts", "dependencies", "devDependencies"]

/** Every file of a folder, as paths relative to it. */
function filesOf(root, dir = root) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (SKIP.has(entry.name)) return []
    const full = path.join(dir, entry.name)
    return entry.isDirectory() ? filesOf(root, full) : [path.relative(root, full)]
  })
}

/** A short npm package name made from a text, for example a folder name. */
export function packageNameOf(text, fallback) {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || fallback
  )
}

/**
 * @param {object} options
 * @param {string[]} options.layers  folders, the base first
 * @param {string} options.dest      the target folder
 * @param {string} options.name      the package name
 * @param {string} options.rulesName where the template CLAUDE.md goes when the target already has one
 * @returns {{ keptRules: boolean }}
 */
export function copyLayers({ layers, dest, name, rulesName }) {
  for (const layer of layers) {
    if (!fs.existsSync(layer)) throw new Error(`The template layer ${layer} does not exist.`)
  }
  const keptRules = fs.existsSync(path.join(dest, "CLAUDE.md"))
  let pkg = null

  for (const layer of layers) {
    for (const file of filesOf(layer)) {
      const source = path.join(layer, file)
      if (file === "package.json") {
        const next = JSON.parse(fs.readFileSync(source, "utf8"))
        pkg = pkg ? { ...pkg, ...next, ...Object.fromEntries(MERGED.map((key) => [key, { ...pkg[key], ...next[key] }])) } : next
        continue
      }
      const target = path.join(dest, file === "CLAUDE.md" && keptRules ? rulesName : file)
      fs.mkdirSync(path.dirname(target), { recursive: true })
      fs.copyFileSync(source, target)
    }
  }

  if (pkg) {
    for (const key of MERGED) if (pkg[key] && !Object.keys(pkg[key]).length) delete pkg[key]
    pkg.name = name
    fs.writeFileSync(path.join(dest, "package.json"), JSON.stringify(pkg, null, 2) + "\n")
  }
  const lock = path.join(dest, "package-lock.json")
  if (fs.existsSync(lock)) {
    const data = JSON.parse(fs.readFileSync(lock, "utf8"))
    data.name = name
    if (data.packages?.[""]) data.packages[""].name = name
    fs.writeFileSync(lock, JSON.stringify(data, null, 2) + "\n")
  }
  return { keptRules }
}

/** True when the folder already holds a project: a package.json or a src/ folder. */
export function holdsProject(dest) {
  return ["package.json", "src"].find((taken) => fs.existsSync(path.join(dest, taken)))
}
