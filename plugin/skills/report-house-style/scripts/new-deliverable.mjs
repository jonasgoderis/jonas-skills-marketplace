#!/usr/bin/env node
/*
 * Start a new deliverable in the house style.
 *
 *   node <skill>/scripts/new-deliverable.mjs page <target folder> [--name <package name>]
 *   node <skill>/scripts/new-deliverable.mjs app  <target folder> [--name <package name>]
 *
 * "page" is a single page that builds to one self-contained HTML file (a one-pager, a memo, an update, a comparison).
 * "app" is a small web app with an overview and a few views, for example lists with filters. It builds to dist/ for a zip.
 *
 * Both lay a template over the base of the house style (assets/base/): the theme, the fonts and the shared blocks.
 * The target folder must not hold a project already (a package.json or a src/ folder).
 * An existing CLAUDE.md in the target is kept. The script does not run npm. It prints the next steps.
 */
import path from "node:path"
import { fileURLToPath } from "node:url"
import { copyLayers, holdsProject, packageNameOf } from "./lib/layers.mjs"

const here = path.dirname(fileURLToPath(import.meta.url))
const assets = path.resolve(here, "..", "assets")

const args = process.argv.slice(2)
const nameAt = args.indexOf("--name")
const name = nameAt >= 0 ? args[nameAt + 1] : undefined
const [kind, target] = args.filter((arg, i) => !arg.startsWith("--") && (nameAt < 0 || i !== nameAt + 1))

if (!["page", "app"].includes(kind) || !target) {
  console.error("Usage: node new-deliverable.mjs page|app <target folder> [--name <package name>]")
  process.exit(1)
}
const dest = path.resolve(target)
const taken = holdsProject(dest)
if (taken) {
  console.error(`new-deliverable: ${path.join(dest, taken)} exists. Pick an empty folder, or work on the existing deliverable.`)
  process.exit(1)
}

const packageName = packageNameOf(name ?? path.basename(dest), kind)
copyLayers({ layers: [path.join(assets, "base"), path.join(assets, kind)], dest, name: packageName, rulesName: "CLAUDE.deliverable.md" })

console.log(`new-deliverable: a new ${kind} is in ${dest} (package "${packageName}").`)
console.log(`The content goes in src/content/${kind}.ts.`)
console.log("Next steps:")
console.log(`  cd "${dest}"`)
console.log("  npm install")
console.log("  npx playwright install chromium   # once per computer, for the layout screenshots")
console.log("  npm run dev")
