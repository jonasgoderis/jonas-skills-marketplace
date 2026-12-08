#!/usr/bin/env node
/*
 * The script lives in the report-house-style skill, because every deliverable in the house style uses it.
 * This file only forwards to it, so "node <story-report skill>/scripts/check-language.mjs" keeps working. The arguments pass through.
 */
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"

const here = path.dirname(fileURLToPath(import.meta.url))
const script = [
  process.env.REPORT_HOUSE_STYLE,
  process.env.CLAUDE_PLUGIN_ROOT && path.join(process.env.CLAUDE_PLUGIN_ROOT, "skills", "report-house-style"),
  path.resolve(here, "..", "..", "report-house-style"),
]
  .filter(Boolean)
  .map((dir) => path.join(dir, "scripts", "check-language.mjs"))
  .find((file) => fs.existsSync(file))
if (!script) {
  console.error("check-language: the report-house-style skill was not found. Install the full claude-skills plugin, or set REPORT_HOUSE_STYLE.")
  process.exit(1)
}
await import(pathToFileURL(script).href)
