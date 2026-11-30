#!/usr/bin/env node
/*
 * The Claude side of the comment loop.
 *
 * This script reads and updates the comment files in `comments/open/`.
 * It does not need the development server, so it also works in a session that only has the folder.
 * It never creates a comment, and it never writes to `comments/archive/`.
 * Only the reviewer confirms a comment, in the page. The development server then moves the file to the archive.
 *
 * Run it as `npm run comments`, or with a command: `npm run comments -- plan`.
 * The record is described in `src/comments/types.ts`. The workflow is in `CLAUDE.md`, section "Comment loop".
 */
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const openDir = path.join(root, "comments", "open")

const HELP = `Comments on the report: the commands for Claude.

  npm run comments                      List the comments that need work, grouped by source file.
  npm run comments -- list --all        List every comment in comments/open/, with every status.
  npm run comments -- list --json       The same list as JSON.
  npm run comments -- plan              Propose work groups for parallel subagents. No two groups share a file.
  npm run comments -- show <id>         Show one comment in full, with its replies and its note.
  npm run comments -- claim <id...> --by <name>
                                        Mark comments as "in work". The reviewer cannot edit a claimed comment.
  npm run comments -- resolve <id> --note "<what was done>" [--files a,b]
                                        Set the status "resolved" with a note. The reviewer confirms or reopens it in the page.
  npm run comments -- ask <id> --note "<question for the reviewer>"
                                        Set the status "needs-input". Use it when a comment is unclear or has no source.
  npm run comments -- release <id...>   Remove a claim. The status does not change.

This script never creates, confirms, archives or deletes a comment.`

/** A message for the person at the keyboard, and a failed exit code. */
function fail(message) {
  console.error(message)
  process.exit(1)
}

/** Split the arguments into words and options. An option that is not a known flag takes the next word as its value. */
function parseArgs(args) {
  const flags = new Set(["json", "all", "help"])
  const words = []
  const options = {}
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]
    if (!arg.startsWith("--")) {
      words.push(arg)
      continue
    }
    const name = arg.slice(2)
    if (flags.has(name)) options[name] = true
    else if (i + 1 < args.length) options[name] = args[++i]
    else fail(`The option --${name} needs a value.`)
  }
  return { words, options }
}

/** Read every comment file. A file that cannot be read is reported and skipped. */
function readAll() {
  if (!fs.existsSync(openDir)) return []
  const records = []
  for (const name of fs.readdirSync(openDir).sort()) {
    if (!name.endsWith(".json")) continue
    try {
      const record = JSON.parse(fs.readFileSync(path.join(openDir, name), "utf8"))
      if (!record || typeof record !== "object" || typeof record.id !== "string") throw new Error("it has no id")
      records.push(record)
    } catch (error) {
      console.error(`Skipped comments/open/${name}: ${error.message}`)
    }
  }
  return records
}

/** Read one comment by its id. The id is checked first, so it can never point outside the folder. */
function readOne(id) {
  if (!/^[A-Za-z0-9_-]+$/.test(id)) fail(`"${id}" is not a comment id. An id looks like c-0042.`)
  const file = path.join(openDir, `${id}.json`)
  if (!fs.existsSync(file)) {
    fail(`There is no comment ${id} in comments/open/. It may be confirmed already, or the id is wrong.`)
  }
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"))
  } catch (error) {
    fail(`The file comments/open/${id}.json cannot be read: ${error.message}`)
  }
}

/** Write one comment. The text goes to a temporary file first, and a rename puts it in place in one step. */
function writeOne(record) {
  record.updatedAt = new Date().toISOString()
  const file = path.join(openDir, `${record.id}.json`)
  const temporary = `${file}.${process.pid}.tmp`
  fs.writeFileSync(temporary, JSON.stringify(record, null, 2) + "\n")
  try {
    fs.renameSync(temporary, file)
  } catch {
    // Some shells may not replace a file, for example the shell of a Cowork session on the computer of the reviewer.
    // The comment is then written straight into its file. The temporary file is removed when the shell allows it.
    fs.writeFileSync(file, fs.readFileSync(temporary))
    try {
      fs.unlinkSync(temporary)
    } catch {
      // A temporary file that stays is harmless: its name does not end in ".json", so nothing reads it.
    }
  }
}

const isDiagram = (record) => typeof record.anchor?.kind === "string" && record.anchor.kind.startsWith("diagram")
const sourceFilesOf = (record) => (Array.isArray(record.sourceFiles) ? record.sourceFiles.filter((s) => s && typeof s.file === "string") : [])
const needsWork = (record) => record.status === "open" && !record.claimedBy

/** One line of text, cut to a length. */
function short(text, max) {
  const flat = String(text ?? "").replace(/\s+/g, " ").trim()
  return flat.length > max ? flat.slice(0, max - 1) + "…" : flat
}

/** Where the element is, in words. */
function where(record) {
  const parts = []
  if (record.chapterId) parts.push(`chapter "${record.chapterId}"`)
  if (record.pageId) parts.push(`page "${record.pageId}"`)
  if (record.sectionId) parts.push(`section "${record.sectionId}"`)
  if (parts.length === 0) parts.push(`route ${record.route ?? "?"}`)
  const anchor = record.anchor ?? {}
  const detail = [anchor.overlay && `information box "${anchor.overlay}"`, anchor.kind, anchor.fixed, anchor.block, anchor.path, anchor.tab && `tab "${anchor.tab}"`, anchor.nodeId && `node ${anchor.nodeId}`, anchor.edgeId && `line ${anchor.edgeId}`]
    .filter(Boolean)
    .join(" · ")
  return `${parts.join(", ")} (${detail || "no anchor"})`
}

/** The lines that describe one comment in a list. */
function describe(record, indent = "  ") {
  const lines = []
  const claim = record.claimedBy ? ` · claimed by ${record.claimedBy}` : ""
  lines.push(`${indent}${record.id} · ${record.status}${claim}`)
  lines.push(`${indent}  Where:    ${where(record)}`)
  lines.push(`${indent}  Element:  "${short(record.snapshot, 140)}"`)
  lines.push(`${indent}  Comment:  ${short(record.text, 400)}`)
  const replies = Array.isArray(record.replies) ? record.replies : []
  if (replies.length > 0) lines.push(`${indent}  Replies:  ${replies.length}. The last one: ${short(replies.at(-1).text, 200)}`)
  const files = sourceFilesOf(record)
  if (files.length === 0) lines.push(`${indent}  Files:    none found. Locate the element by its route and its text.`)
  for (const [index, source] of files.entries()) {
    const line = source.line ? `:${source.line}` : ""
    const note = source.note ? ` (${source.note})` : ""
    lines.push(`${indent}  ${index === 0 ? "Files:   " : "         "} ${source.file}${line}${note}`)
  }
  return lines
}

/**
 * Split comments into work groups. Two comments that name the same source file land in the same group.
 * So two subagents never edit the same file. A comment without a source file goes into the group "to locate".
 */
function groupsOf(records) {
  const parent = new Map()
  const find = (key) => {
    while (parent.get(key) !== key) {
      parent.set(key, parent.get(parent.get(key)))
      key = parent.get(key)
    }
    return key
  }
  const join = (a, b) => parent.set(find(a), find(b))

  const located = records.filter((record) => sourceFilesOf(record).length > 0)
  const toLocate = records.filter((record) => sourceFilesOf(record).length === 0)
  for (const record of located) {
    const own = `comment:${record.id}`
    parent.set(own, own)
    for (const source of sourceFilesOf(record)) {
      const file = `file:${source.file}`
      if (!parent.has(file)) parent.set(file, file)
      join(own, file)
    }
  }

  const byRoot = new Map()
  for (const record of located) {
    const key = find(`comment:${record.id}`)
    if (!byRoot.has(key)) byRoot.set(key, [])
    byRoot.get(key).push(record)
  }

  const groups = []
  for (const members of byRoot.values()) {
    const files = [...new Set(members.flatMap((record) => sourceFilesOf(record).map((s) => s.file)))].sort()
    const diagram = members.some(isDiagram)
    groups.push({ kind: diagram ? "diagram" : "files", files, comments: members })
  }
  groups.sort((a, b) => a.files[0].localeCompare(b.files[0]))
  if (toLocate.length > 0) groups.push({ kind: "to-locate", files: [], comments: toLocate })
  return groups
}

/** The title of a group and, where needed, a hint for the subagent that takes it. */
function groupHeader(group, number) {
  if (group.kind === "to-locate") {
    return [`Group ${number}: to locate (${group.comments.length})`, "  No source file was found. Find the element by its route and its text first.", "  Then check that its file is not in another group before you edit it."]
  }
  const lines = [`Group ${number}: ${group.files[0]}${group.files.length > 1 ? ` and ${group.files.length - 1} more` : ""} (${group.comments.length})`]
  if (group.files.length > 1) lines.push(`  Files of this group: ${group.files.join(", ")}`)
  if (group.kind === "diagram") {
    lines.push("  The text of a diagram comes from the draw.io drawing. Do not change the drawing without the word of the reviewer: ask instead.")
    lines.push('  After a change in the drawing, run "npm run sync:flows". Texts of the information panel are in src/content/flows/descriptions.ts.')
  }
  return lines
}

function countLine(records) {
  const count = (test) => records.filter(test).length
  return [
    `Need work: ${count(needsWork)}`,
    `claimed: ${count((r) => r.status === "open" && r.claimedBy)}`,
    `needs input from the reviewer: ${count((r) => r.status === "needs-input")}`,
    `resolved, waiting for the reviewer: ${count((r) => r.status === "resolved")}`,
  ].join(" · ")
}

function commandList(options) {
  const records = readAll()
  const shown = options.all ? records : records.filter(needsWork)
  if (options.json) {
    console.log(JSON.stringify({ counts: countLine(records), groups: groupsOf(shown) }, null, 2))
    return
  }
  console.log(countLine(records))
  if (shown.length === 0) {
    console.log(options.all ? "\nThere are no comments in comments/open/." : "\nNo comment needs work now.")
    return
  }
  console.log(options.all ? "\nAll comments, grouped by source file:" : "\nComments that need work, grouped by source file:")
  for (const [index, group] of groupsOf(shown).entries()) {
    console.log("")
    for (const line of groupHeader(group, index + 1)) console.log(line)
    for (const record of group.comments) {
      console.log("")
      for (const line of describe(record)) console.log(line)
    }
  }
}

function commandPlan(options) {
  const records = readAll()
  const groups = groupsOf(records.filter(needsWork))
  if (options.json) {
    console.log(JSON.stringify(groups.map((g) => ({ kind: g.kind, files: g.files, ids: g.comments.map((c) => c.id) })), null, 2))
    return
  }
  console.log(countLine(records))
  if (groups.length === 0) {
    console.log("\nNo comment needs work now, so there is no plan.")
    return
  }
  // A file of a claimed comment is in use by the session that claimed it.
  const inUse = new Map()
  for (const record of records.filter((r) => r.status === "open" && r.claimedBy)) {
    for (const source of sourceFilesOf(record)) inUse.set(source.file, `${record.id}, claimed by ${record.claimedBy}`)
  }
  console.log(`\nProposed plan: ${groups.length} work group${groups.length === 1 ? "" : "s"}. Give each group to one subagent. No two groups share a source file.`)
  for (const [index, group] of groups.entries()) {
    console.log("")
    for (const line of groupHeader(group, index + 1)) console.log(line)
    for (const file of group.files) {
      if (inUse.has(file)) console.log(`  Wait with this group: ${file} is in use for comment ${inUse.get(file)}.`)
    }
    const ids = group.comments.map((c) => c.id).join(" ")
    console.log(`  Comments: ${ids}`)
    console.log(`  Claim:    npm run comments -- claim ${ids} --by "Claude"`)
  }
  console.log("\nAfter the fixes, another subagent reviews the layout. Then resolve each comment with a note.")
}

function commandShow(words) {
  if (words.length !== 1) fail("Give one comment id, for example: npm run comments -- show c-0042")
  const record = readOne(words[0])
  for (const line of describe(record, "")) console.log(line)
  console.log(`  Route:    #${record.route ?? ""}`)
  console.log(`  Made:     ${record.createdAt ?? "?"} by ${record.author ?? "?"}. Last change: ${record.updatedAt ?? "?"}`)
  console.log(`\n  Full text of the element:\n    ${String(record.snapshot ?? "").replace(/\n/g, "\n    ")}`)
  console.log(`\n  Full comment:\n    ${String(record.text ?? "").replace(/\n/g, "\n    ")}`)
  const replies = Array.isArray(record.replies) ? record.replies : []
  if (replies.length > 0) {
    console.log("\n  Replies, oldest first:")
    for (const reply of replies) console.log(`    ${reply.at ?? "?"} · ${reply.author ?? "?"}: ${reply.text ?? ""}`)
  }
  if (record.resolution) {
    const resolution = typeof record.resolution === "string" ? { note: record.resolution } : record.resolution
    console.log(`\n  ${record.status === "needs-input" ? "Question for the reviewer" : "Note of the fix"} (${resolution.by ?? "?"}, ${resolution.at ?? "?"}):`)
    console.log(`    ${resolution.note ?? ""}`)
    if (Array.isArray(resolution.files) && resolution.files.length > 0) console.log(`    Files: ${resolution.files.join(", ")}`)
  }
}

function commandClaim(words, options) {
  if (words.length === 0) fail('Give at least one comment id, for example: npm run comments -- claim c-0042 --by "Claude"')
  const by = typeof options.by === "string" ? options.by.trim() : ""
  if (!by) fail('Say who claims, with --by. For example: --by "Claude, group 2"')
  const records = words.map(readOne)
  // Check everything first, so the command claims all of the comments or none of them.
  for (const record of records) {
    if (record.status !== "open") fail(`Nothing was claimed. Comment ${record.id} has the status "${record.status}". Only an open comment can be claimed.`)
    if (record.claimedBy) fail(`Nothing was claimed. Comment ${record.id} is already claimed by ${record.claimedBy}.`)
  }
  const at = new Date().toISOString()
  for (const record of records) {
    record.claimedBy = by
    record.claimedAt = at
    writeOne(record)
  }
  console.log(`Claimed by ${by}: ${records.map((r) => r.id).join(", ")}`)
}

function commandRelease(words) {
  if (words.length === 0) fail("Give at least one comment id, for example: npm run comments -- release c-0042")
  for (const record of words.map(readOne)) {
    if (!record.claimedBy) {
      console.log(`Comment ${record.id} has no claim. Nothing changed.`)
      continue
    }
    record.claimedBy = null
    record.claimedAt = null
    writeOne(record)
    console.log(`Released: ${record.id}. Its status is still "${record.status}".`)
  }
}

/** Shared by `resolve` and `ask`: both write a note, set a status and remove the claim. */
function closeWork(words, options, status) {
  const command = status === "resolved" ? "resolve" : "ask"
  if (words.length !== 1) fail(`Give one comment id, for example: npm run comments -- ${command} c-0042 --note "..."`)
  const note = typeof options.note === "string" ? options.note.trim() : ""
  if (!note) {
    fail(status === "resolved" ? 'A resolved comment needs a note that says what changed. Add --note "...".' : 'Add the question for the reviewer with --note "...".')
  }
  const record = readOne(words[0])
  if (record.status !== "open") {
    fail(`Nothing changed. Comment ${record.id} has the status "${record.status}". Only an open comment can be set to "${status}".`)
  }
  const files = typeof options.files === "string" ? options.files.split(",").map((f) => f.trim()).filter(Boolean) : []
  record.status = status
  record.resolution = {
    note,
    files,
    at: new Date().toISOString(),
    by: typeof options.by === "string" && options.by.trim() ? options.by.trim() : record.claimedBy || "Claude",
  }
  record.claimedBy = null
  record.claimedAt = null
  writeOne(record)
  console.log(
    status === "resolved"
      ? `Resolved: ${record.id}. The reviewer now confirms or reopens it in the page.`
      : `Question saved: ${record.id} now waits for an answer of the reviewer. Their reply sets it back to "open".`,
  )
}

const { words, options } = parseArgs(process.argv.slice(2))
const command = words.shift() ?? "list"
if (options.help || command === "help") {
  console.log(HELP)
} else if (command === "list") commandList(options)
else if (command === "plan") commandPlan(options)
else if (command === "show") commandShow(words)
else if (command === "claim") commandClaim(words, options)
else if (command === "release") commandRelease(words)
else if (command === "resolve") closeWork(words, options, "resolved")
else if (command === "ask") closeWork(words, options, "needs-input")
else fail(`"${command}" is not a command.\n\n${HELP}`)
