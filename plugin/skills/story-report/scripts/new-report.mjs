#!/usr/bin/env node
/*
 * Copy the starter template of the story-report skill into a new project folder.
 *
 *   node <skill>/scripts/new-report.mjs <target folder> [--name <package name>]
 *
 * The template has two layers. The house style comes first: the theme, the fonts and the shared content blocks,
 * from the report-house-style skill (assets/base/). The story-report template (assets/template/) is laid on top.
 * Both skills ship in the same plugin. The script finds the house style next to this skill's folder,
 * or in the folder that the environment variable REPORT_HOUSE_STYLE names.
 *
 * The target folder must not hold a report already (a package.json or a src/ folder).
 * An existing CLAUDE.md in the target is kept: the rules of the template are written to CLAUDE.report.md instead,
 * so they can be merged by hand into the project's own rules.
 * The script does not run npm. It prints the next steps.
 */
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"

const here = path.dirname(fileURLToPath(import.meta.url))
const template = path.resolve(here, "..", "assets", "template")

const candidates = [
  process.env.REPORT_HOUSE_STYLE,
  process.env.CLAUDE_PLUGIN_ROOT && path.join(process.env.CLAUDE_PLUGIN_ROOT, "skills", "report-house-style"),
  path.resolve(here, "..", "..", "report-house-style"),
].filter(Boolean)
const houseStyle = candidates.find((dir) => fs.existsSync(path.join(dir, "assets", "base")))
if (!houseStyle) {
  console.error("new-report: the report-house-style skill was not found. The story report is built on its base layer.")
  console.error("Install the full claude-skills plugin, or set REPORT_HOUSE_STYLE to the folder of that skill. Looked in:")
  for (const dir of candidates) console.error(`  ${dir}`)
  process.exit(1)
}
const { copyLayers, holdsProject, packageNameOf } = await import(pathToFileURL(path.join(houseStyle, "scripts", "lib", "layers.mjs")).href)

const args = process.argv.slice(2)
const nameAt = args.indexOf("--name")
const name = nameAt >= 0 ? args[nameAt + 1] : undefined
const target = args.find((arg, i) => !arg.startsWith("--") && (nameAt < 0 || i !== nameAt + 1))

if (!target) {
  console.error("Usage: node new-report.mjs <target folder> [--name <package name>]")
  process.exit(1)
}
const dest = path.resolve(target)
const taken = holdsProject(dest)
if (taken) {
  console.error(`new-report: ${path.join(dest, taken)} exists. Pick an empty folder, or work on the existing report.`)
  process.exit(1)
}

const packageName = packageNameOf(name ?? path.basename(dest), "story-report")
const { keptRules } = copyLayers({
  layers: [path.join(houseStyle, "assets", "base"), template],
  dest,
  name: packageName,
  rulesName: "CLAUDE.report.md",
})

console.log(`new-report: the template is in ${dest} (package "${packageName}").`)
if (keptRules) console.log("new-report: the folder had a CLAUDE.md. It is unchanged. Merge CLAUDE.report.md into it, then delete CLAUDE.report.md.")
console.log("Next steps:")
console.log(`  cd "${dest}"`)
console.log("  npm install")
console.log("  npx playwright install chromium   # once per computer, for the layout screenshots")
console.log("  npm run dev")
