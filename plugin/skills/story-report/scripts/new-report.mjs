#!/usr/bin/env node
/*
 * Copy the starter template of the story-report skill into a new project folder.
 *
 *   node <skill>/scripts/new-report.mjs <target folder> [--name <package name>]
 *
 * The target folder must not hold a report already (a package.json or a src/ folder).
 * An existing CLAUDE.md in the target is kept: the rules of the template are written to CLAUDE.report.md instead,
 * so they can be merged by hand into the project's own rules.
 * The script does not run npm. It prints the next steps.
 */
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const here = path.dirname(fileURLToPath(import.meta.url))
const template = path.resolve(here, "..", "assets", "template")

const args = process.argv.slice(2)
const nameAt = args.indexOf("--name")
const name = nameAt >= 0 ? args[nameAt + 1] : undefined
const target = args.find((arg, i) => !arg.startsWith("--") && (nameAt < 0 || i !== nameAt + 1))

if (!target) {
  console.error("Usage: node new-report.mjs <target folder> [--name <package name>]")
  process.exit(1)
}
const dest = path.resolve(target)
for (const taken of ["package.json", "src"]) {
  if (fs.existsSync(path.join(dest, taken))) {
    console.error(`new-report: ${path.join(dest, taken)} exists. Pick an empty folder, or work on the existing report.`)
    process.exit(1)
  }
}

const keptRules = fs.existsSync(path.join(dest, "CLAUDE.md"))
const skip = new Set(["node_modules", "dist"])
function copy(from, to) {
  fs.mkdirSync(to, { recursive: true })
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    if (skip.has(entry.name) || entry.name === ".DS_Store") continue
    const source = path.join(from, entry.name)
    let destination = path.join(to, entry.name)
    if (entry.isDirectory()) {
      copy(source, destination)
      continue
    }
    if (from === template && entry.name === "CLAUDE.md" && keptRules) destination = path.join(to, "CLAUDE.report.md")
    fs.copyFileSync(source, destination)
  }
}
copy(template, dest)

// The package name: given, or made from the folder name.
const packageName = (name ?? path.basename(dest))
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, "-")
  .replace(/^-|-$/g, "") || "story-report"
for (const file of ["package.json", "package-lock.json"]) {
  const full = path.join(dest, file)
  if (!fs.existsSync(full)) continue
  const data = JSON.parse(fs.readFileSync(full, "utf8"))
  data.name = packageName
  if (data.packages?.[""]) data.packages[""].name = packageName
  fs.writeFileSync(full, JSON.stringify(data, null, 2) + "\n")
}

console.log(`new-report: the template is in ${dest} (package "${packageName}").`)
if (keptRules) console.log("new-report: the folder had a CLAUDE.md. It is unchanged. Merge CLAUDE.report.md into it, then delete CLAUDE.report.md.")
console.log("Next steps:")
console.log(`  cd "${dest}"`)
console.log("  npm install")
console.log("  npx playwright install chromium   # once per computer, for the layout screenshots")
console.log("  npm run dev")
