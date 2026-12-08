#!/usr/bin/env node
/*
 * The mechanical part of the language review of a deliverable in the house style: a page, a small app or a story report.
 *
 *   node <skill>/scripts/check-language.mjs [project folder]
 *
 * It reads the text in src/content/ and reports:
 * - banned words from report.config.json ("project.bannedWords"),
 * - data that is still missing ({{missing: ...}}), so nothing ships with a placeholder by accident,
 * - paragraphs made of many short sentences, which read like a bullet list,
 * - bold that looks decorative: more than two bold parts in one text, or a bold part that is most of its text,
 * - sources that look like personal notes, which are never a source,
 * - sentences that open with "Why", where the reason belongs inside the sentence that makes the choice,
 * - phrases that give a request of the client as the reason ("because the client asks"). The client reads the report.
 * - references to anything outside the report in the text the client reads: "according to the source", Confluence, notes,
 *   drawings, interviews, outside links. The report is the only deliverable the client sees. The sources belong in the
 *   working view: the `sources` field and `working-note` blocks are skipped. So are the entries of "project.allowedReferences".
 *
 * It only points at places. The language reviewer decides and rewrites.
 * - traces of how the team decided ("this was decided on", "as agreed"). They record an internal choice that the client did not see.
 *
 * Exit code 1 when a banned word, a personal-notes source or an outside reference is found, because those must never reach the client.
 */
import fs from "node:fs"
import path from "node:path"

const root = path.resolve(process.argv[2] ?? ".")
const contentDir = path.join(root, "src", "content")
if (!fs.existsSync(contentDir)) {
  console.error(`check-language: ${contentDir} does not exist. Run this in the folder of the deliverable.`)
  process.exit(1)
}

let config = {}
try {
  config = JSON.parse(fs.readFileSync(path.join(root, "report.config.json"), "utf8"))
} catch {
  console.warn("check-language: no readable report.config.json, so no banned words are checked.")
}
const banned = (config.project?.bannedWords ?? []).filter((w) => typeof w === "string" && w.trim())
// The outside references the user allowed, for example a clickable prototype. Only the user adds to this list.
const allowed = (config.project?.allowedReferences ?? []).filter((w) => typeof w === "string" && w.trim()).map((w) => w.toLowerCase())

// The client's name, so "because Acme asks" is found as well as "because the client asks".
// A story report keeps it in src/content/report.ts, a page in page.ts and an app in app.ts.
let clientName = ""
for (const file of ["report.ts", "page.ts", "app.ts"]) {
  try {
    const m = fs.readFileSync(path.join(contentDir, file), "utf8").match(/^\s*client:\s*"([^"\[\]]+)"/m)
    if (m) clientName = m[1].trim()
  } catch {}
  if (clientName) break
}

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
    found.push({ text: text.replace(/\\"/g, '"').replace(/\\n/g, "\n"), line, index: match.index })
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

const findings = { banned: [], missing: [], choppy: [], bold: [], notes: [], why: [], request: [], reference: [], decided: [] }

// Lines that tell how or when the team came to a decision, instead of the decision and its reason.
const decidedTrace = [
  /\b(this|it|that|which)\s+(was|has been|had been|were)\s+(already\s+)?(decided|agreed|chosen|settled|confirmed|approved)\b/i,
  /\b(decided|agreed)\s+(on|in|at|during)\b/i,
  /\bas\s+(decided|agreed|discussed)\b/i,
  /\b(decision|choice)\s+(was|has been)\s+(made|taken|confirmed)\b/i,
  /\bwe\s+(already\s+)?(decided|agreed)\b/i,
]

// Words and phrases that point the reader to something outside the report.
const outside = [
  /\baccording to\b/i,
  /\b(the|our|these|this|a)\s+sources?\b/i,
  /\b(the|our|project|technical)\s+documentation\b/i,
  /\b(as\s+)?(documented|described|recorded|noted)\s+(in|on)\b/i,
  /\bconfluence\b/i,
  /\bwiki\b/i,
  /\bsharepoint\b/i,
  /\bjira\b/i,
  /\b(vault|obsidian)\b/i,
  /\b(my|our|the team's|personal|working|meeting)\s+notes\b/i,
  /\bdraw\.?io\b/i,
  /\.drawio\b/i,
  /\b(the|an?|our|these)\s+interviews?\b/i,
  /\binterviewees?\b/i,
  /\btranscripts?\b/i,
  /\bsee\s+(the\s+)?(page|document|file|folder|ticket|spreadsheet)\b/i,
  /https?:\/\/\S+/i,
]

// The parts of a file that only the working view shows: the sources of a section or a definition, and working notes.
// Strings inside them may name the sources. Brackets inside strings are skipped while counting.
function workingRanges(source) {
  const ranges = []
  const close = (start) => {
    let depth = 0
    for (let i = start; i < source.length; i++) {
      const ch = source[i]
      if (ch === '"' || ch === "`") {
        for (i++; i < source.length && source[i] !== ch; i++) if (source[i] === "\\") i++
        continue
      }
      if (ch === "{" || ch === "[") depth++
      else if (ch === "}" || ch === "]") if (--depth === 0) return i
    }
    return source.length
  }
  for (const m of source.matchAll(/\bsources?\s*:\s*[[{]/g)) {
    const start = m.index + m[0].length - 1
    ranges.push([start, close(start)])
  }
  for (const m of source.matchAll(/block:\s*"working-note"/g)) {
    const start = source.lastIndexOf("{", m.index)
    ranges.push([start, close(start)])
  }
  return ranges
}

const who = ["the client", "the customer", "you", ...(clientName ? [escape(clientName)] : [])].join("|")
const requestAsReason = [
  new RegExp(`\\b(because|as|since)\\s+(${who})\\s+(asks?|asked|wants?|wanted|requests?|requested|prefers?|preferred|said)\\b`, "i"),
  new RegExp(`\\b(at|on)\\s+(the client's|the customer's|your${clientName ? `|${escape(clientName)}'s` : ""})\\s+request\\b`, "i"),
  new RegExp(`\\b(as\\s+)?(requested|asked)\\s+by\\s+(${who})\\b`, "i"),
]
const rel = (file) => path.relative(root, file)

for (const file of filesUnder(contentDir)) {
  if (file.includes(`${path.sep}flows${path.sep}flows.json`)) continue
  const source = fs.readFileSync(file, "utf8")
  const working = workingRanges(source)
  for (const { text, line, index } of strings(source)) {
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

    // Placeholders of the template ("[...]") are not text yet. An id or a one-word title, such as the part "Why", is not a sentence.
    if (!text.trim().startsWith("[") && words(text) > 2) {
      if (sentencesOf(text).some((s) => /^why\b/i.test(s))) findings.why.push(`${where}  ${text.slice(0, 90)}`)
      if (!working.some(([a, b]) => index > a && index < b)) {
        for (const pattern of outside) {
          const hit = text.match(pattern)
          if (hit && !allowed.some((a) => hit[0].toLowerCase().includes(a) || a.includes(hit[0].toLowerCase()))) {
            findings.reference.push(`${where}  "${hit[0]}" in: ${text.slice(0, 90)}`)
            break
          }
        }
      }
      for (const pattern of decidedTrace) {
        const hit = text.match(pattern)
        if (hit && !working.some(([a, b]) => index > a && index < b)) {
          findings.decided.push(`${where}  "${hit[0]}" in: ${text.slice(0, 90)}`)
          break
        }
      }
      for (const pattern of requestAsReason) {
        const hit = text.match(pattern)
        if (hit) findings.request.push(`${where}  "${hit[0]}" in: ${text.slice(0, 90)}`)
      }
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
  ["reference", "References to something outside the report in the text the client reads (must be fixed, unless project.allowedReferences lists it)"],
  ["missing", "Data still missing (visible placeholders)"],
  ["choppy", "Paragraphs of many short sentences (rewrite as connected prose)"],
  ["bold", "Bold that may be decorative (bold only the key messages)"],
  ["why", "Sentences that open with \"Why\" (put the reason inside the sentence that makes the choice)"],
  ["decided", "Traces of how the team decided (state the decision and its reason, not when or how it was made)"],
  ["request", "A request of the client given as the reason (the client reads the report: give the real reason)"],
]
for (const [key, title] of sections) {
  console.log(`\n${title}: ${findings[key].length}`)
  for (const item of findings[key]) console.log(`  ${item}`)
}
process.exit(findings.banned.length + findings.notes.length + findings.reference.length > 0 ? 1 : 0)
