#!/usr/bin/env node
/*
 * The mechanical part of the language review of a story report.
 *
 *   node <skill>/scripts/check-language.mjs [project folder]
 *
 * It reads the text in src/content/ and reports:
 * - banned words from report.config.json ("project.bannedWords"),
 * - data that is still missing ({{missing: ...}}), so nothing ships with a placeholder by accident,
 * - paragraphs made of many short sentences, which read like a bullet list,
 * - bold that looks decorative: more than two bold parts in one text, or a bold part that is most of its text,
 * - sources that look like personal notes, which are never a source.
 *
 * It only points at places. The language reviewer decides and rewrites.
 * Exit code 1 when a banned word or a personal-notes source is found, because those must never reach the client.
 */
import fs from "node:fs"
import path from "node:path"

const root = path.resolve(process.argv[2] ?? ".")
const contentDir = path.join(root, "src", "content")
if (!fs.existsSync(contentDir)) {
  console.error(`check-language: ${contentDir} does not exist. Run this in the folder of a story report.`)
  process.exit(1)
}

let config = {}
try {
  config = JSON.parse(fs.readFileSync(path.join(root, "report.config.json"), "utf8"))
} catch {
  console.warn("check-language: no readable report.config.json, so no banned words are checked.")
}
const banned = (config.project?.bannedWords ?? []).filter((w) => typeof w === "string" && w.trim())

function filesUnder(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) return filesUnder(full)
    return /\.(ts|tsx)$/.test(entry.name) ? [full] : []
  })
}

// The string literals of a file, with their line. Comments are skipped: they are for the team, not for the reader.
function strings(source) {
  const found = []
  const pattern = /\/\/[^\n]*|\/\*[\s\S]*?\*\/|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g
  for (const match of source.matchAll(pattern)) {
    const text = match[1] ?? match[2]
    if (text === undefined) continue
    const line = source.slice(0, match.index).split("\n").length
    found.push({ text: text.replace(/\\"/g, '"').replace(/\\n/g, "\n"), line })
  }
  return found
}

const escape = (word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
const sentencesOf = (text) =>
  text
    .replace(/\*\*/g, "")
    .split(/(?<=[.!?])\s+(?=[A-Z0-9"“])/)
    .map((s) => s.trim())
    .filter(Boolean)
const words = (text) => text.split(/\s+/).filter(Boolean).length

const findings = { banned: [], missing: [], choppy: [], bold: [], notes: [] }
const rel = (file) => path.relative(root, file)

for (const file of filesUnder(contentDir)) {
  if (file.includes(`${path.sep}flows${path.sep}flows.json`)) continue
  const source = fs.readFileSync(file, "utf8")
  for (const { text, line } of strings(source)) {
    const where = `${rel(file)}:${line}`
    for (const word of banned) {
      if (new RegExp(`(^|[^\\p{L}])${escape(word)}($|[^\\p{L}])`, "iu").test(text)) findings.banned.push(`${where}  "${word}" in: ${text.slice(0, 90)}`)
    }
    for (const m of text.matchAll(/\{\{\s*missing:\s*(.+?)\s*\}\}/g)) findings.missing.push(`${where}  ${m[1]}`)

    const sentences = sentencesOf(text)
    if (sentences.length >= 4) {
      const average = sentences.reduce((n, s) => n + words(s), 0) / sentences.length
      if (average < 9) findings.choppy.push(`${where}  ${sentences.length} sentences of ${average.toFixed(1)} words on average: ${text.slice(0, 90)}`)
    }

    const bolds = [...text.matchAll(/\*\*(.+?)\*\*/g)].map((m) => m[1])
    if (bolds.length > 2) findings.bold.push(`${where}  ${bolds.length} bold parts in one text: ${text.slice(0, 90)}`)
    else if (bolds.length > 0 && words(bolds.join(" ")) / Math.max(1, words(text.replace(/\*\*/g, ""))) > 0.6 && words(text) > 8) {
      findings.bold.push(`${where}  most of the text is bold: ${text.slice(0, 90)}`)
    }
  }
  // A source that names personal notes. Sources live in objects like { where: "file", name: "..." }.
  for (const m of source.matchAll(/name:\s*"([^"]*)"/g)) {
    if (/\b(my notes|personal notes|vault|obsidian|journal|daily notes?)\b/i.test(m[1])) {
      findings.notes.push(`${rel(file)}:${source.slice(0, m.index).split("\n").length}  ${m[1]}`)
    }
  }
}

const sections = [
  ["banned", "Banned words (must be fixed)"],
  ["notes", "Sources that look like personal notes (must be fixed)"],
  ["missing", "Data still missing (visible placeholders)"],
  ["choppy", "Paragraphs of many short sentences (rewrite as connected prose)"],
  ["bold", "Bold that may be decorative (bold only the key messages)"],
]
for (const [key, title] of sections) {
  console.log(`\n${title}: ${findings[key].length}`)
  for (const item of findings[key]) console.log(`  ${item}`)
}
process.exit(findings.banned.length + findings.notes.length > 0 ? 1 : 0)
