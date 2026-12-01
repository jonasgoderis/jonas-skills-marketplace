import fs from "node:fs"
import path from "node:path"
import type { IncomingMessage, ServerResponse } from "node:http"
import type { Plugin } from "vite"

/*
 * The comment server. It runs only with `npm run dev` (apply: "serve"), never in the build.
 *
 * It keeps one JSON file per comment in `comments/open/`.
 * A confirmed comment moves to `comments/archive/`, which is never listed.
 * Claude edits the files in `comments/open/` by hand in a fixing session.
 * So every read comes from disk, and a watcher tells the open page when a file changed.
 *
 * The record is described in `src/comments/types.ts`. Keep both files in step.
 */

const BASE = "/__comments"
const HEADER = "x-comments"
const STATUSES = ["open", "resolved", "needs-input", "confirmed"]
const ANCHOR_KINDS = [
  "page",
  "chapter-title",
  "key-message",
  "thread",
  "section",
  "section-title",
  "block",
  "element",
  "diagram",
  "diagram-node",
  "diagram-edge",
]
const SNAPSHOT_MAX = 500
const TEXT_MAX = 4000
const BODY_MAX = 64 * 1024

type Json = Record<string, unknown>

/** An error that the page may see, with its HTTP status. */
class Refused extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
  }
}

const isText = (value: unknown, max = TEXT_MAX): value is string =>
  typeof value === "string" && value.trim().length > 0 && value.length <= max
const optionalId = (value: unknown, name: string): string | null => {
  if (value === undefined || value === null || value === "") return null
  if (typeof value !== "string" || !/^[\w-]{1,80}$/.test(value)) throw new Refused(400, `"${name}" is not a valid id.`)
  return value
}

/** Check an anchor and keep only the fields that the record knows. */
function cleanAnchor(value: unknown): Json {
  if (!value || typeof value !== "object") throw new Refused(400, `"anchor" is missing.`)
  const anchor = value as Json
  if (typeof anchor.kind !== "string" || !ANCHOR_KINDS.includes(anchor.kind)) throw new Refused(400, `"anchor.kind" is not known.`)
  const clean: Json = { kind: anchor.kind }
  for (const key of ["block", "path", "tab", "nodeId", "edgeId", "fixed", "overlay"]) {
    const field = anchor[key]
    if (field === undefined || field === null) continue
    if (typeof field !== "string" || field.length > 300) throw new Refused(400, `"anchor.${key}" must be a short text.`)
    clean[key] = field
  }
  return clean
}

/** The structure file of the story: parts, chapters, sections, titles, questions, thread lines and bridges. */
const STRUCTURE = "src/content/story.ts"

export function comments(): Plugin {
  let root = process.cwd()

  /** The settings of the project. A missing or broken file gives no settings. */
  function readConfig(): Json {
    try {
      return JSON.parse(fs.readFileSync(path.join(root, "report.config.json"), "utf8")) as Json
    } catch {
      return {}
    }
  }

  /** The name of the person who reviews the report. It is the author of a comment written in the page. */
  function reviewer(): string {
    const name = (readConfig().comments as Json | undefined)?.reviewer
    return typeof name === "string" && name.trim() ? name.trim() : "Reviewer"
  }
  const dirs = () => ({ open: path.join(root, "comments", "open"), archive: path.join(root, "comments", "archive") })

  const fileOf = (dir: string, id: string) => path.join(dir, `${id}.json`)
  const validId = (id: string) => /^c-\d{4,}$/.test(id)

  /** Write a file in one step: first a temporary file, then a rename. A reader never sees half a file. */
  function writeAtomic(file: string, record: Json) {
    fs.mkdirSync(path.dirname(file), { recursive: true })
    const temporary = path.join(path.dirname(file), `.${path.basename(file)}.${process.pid}.tmp`)
    fs.writeFileSync(temporary, JSON.stringify(record, null, 2) + "\n")
    fs.renameSync(temporary, file)
  }

  /**
   * Read one comment file and give every field a safe value.
   * Claude edits these files by hand, so a field may be missing or may have a simpler form.
   */
  function read(file: string): Json | null {
    let raw: Json
    try {
      raw = JSON.parse(fs.readFileSync(file, "utf8")) as Json
    } catch {
      return null
    }
    if (!raw || typeof raw !== "object") return null
    const id = path.basename(file, ".json")
    const text = (value: unknown, fallback = "") => (typeof value === "string" ? value : fallback)
    const nullable = (value: unknown) => (typeof value === "string" && value ? value : null)
    const stat = fs.statSync(file)

    // A resolution may be written by hand as plain text. It then becomes a note without files.
    let resolution: Json | null = null
    if (typeof raw.resolution === "string" && raw.resolution.trim()) {
      resolution = { note: raw.resolution, files: [], at: stat.mtime.toISOString(), by: "Claude" }
    } else if (raw.resolution && typeof raw.resolution === "object") {
      const given = raw.resolution as Json
      resolution = {
        note: text(given.note),
        files: Array.isArray(given.files) ? given.files.filter((f) => typeof f === "string") : [],
        at: text(given.at, stat.mtime.toISOString()),
        by: text(given.by, "Claude"),
      }
    }

    return {
      id,
      createdAt: text(raw.createdAt, stat.birthtime.toISOString()),
      updatedAt: text(raw.updatedAt, stat.mtime.toISOString()),
      author: text(raw.author, reviewer()),
      status: STATUSES.includes(raw.status as string) ? raw.status : "open",
      route: text(raw.route, "/"),
      chapterId: nullable(raw.chapterId),
      pageId: nullable(raw.pageId),
      sectionId: nullable(raw.sectionId),
      anchor: raw.anchor && typeof raw.anchor === "object" ? raw.anchor : { kind: "page" },
      snapshot: text(raw.snapshot),
      sourceFiles: Array.isArray(raw.sourceFiles) ? raw.sourceFiles : [],
      text: text(raw.text),
      replies: Array.isArray(raw.replies) ? raw.replies : [],
      claimedBy: nullable(raw.claimedBy),
      claimedAt: nullable(raw.claimedAt),
      resolution,
    }
  }

  function idsIn(dir: string): string[] {
    if (!fs.existsSync(dir)) return []
    return fs
      .readdirSync(dir)
      .filter((name) => name.endsWith(".json") && validId(name.slice(0, -5)))
      .map((name) => name.slice(0, -5))
  }

  /** All comments that the page may show. The archive is never read here. */
  function list(): Json[] {
    const { open } = dirs()
    return idsIn(open)
      .sort()
      .map((id) => read(fileOf(open, id)))
      .filter((record): record is Json => record !== null && record.status !== "confirmed")
  }

  /** The next free id. It also looks at the archive, so an id is never used twice. */
  function nextId(): string {
    const { open, archive } = dirs()
    const numbers = [...idsIn(open), ...idsIn(archive)].map((id) => Number(id.slice(2)))
    return `c-${String(Math.max(0, ...numbers) + 1).padStart(4, "0")}`
  }

  function load(id: string): Json {
    if (!validId(id)) throw new Refused(400, "This is not a valid comment id.")
    const record = read(fileOf(dirs().open, id))
    if (!record) throw new Refused(404, `Comment ${id} does not exist.`)
    return record
  }

  function save(record: Json): Json {
    record.updatedAt = new Date().toISOString()
    writeAtomic(fileOf(dirs().open, record.id as string), record)
    return record
  }

  // ---- The source file lookup -------------------------------------------------------------

  /** Every text file under a folder, as paths from the project folder. */
  function filesUnder(folder: string): string[] {
    const absolute = path.join(root, folder)
    if (!fs.existsSync(absolute)) return []
    const found: string[] = []
    for (const entry of fs.readdirSync(absolute, { withFileTypes: true })) {
      const relative = path.posix.join(folder, entry.name)
      if (entry.isDirectory()) found.push(...filesUnder(relative))
      else if (/\.(tsx?|md)$/.test(entry.name)) found.push(relative)
    }
    return found
  }

  /**
   * Find the source files that most likely hold the commented element.
   *
   * The snapshot is the text as the reader sees it. In the source the same text is broken over lines.
   * So both are reduced to single spaces, and the search uses short runs of words from the snapshot.
   * The file with the most runs found wins. Files of the section's own folder count a little more.
   */
  function sourceFiles(record: Json): Json[] {
    const anchor = record.anchor as Json
    const chapterId = record.chapterId as string | null
    const pageId = record.pageId as string | null
    const result: Json[] = []

    // The text of a diagram comes from a drawing, not from a source file of the report.
    // A panel of a diagram (an information box with the key "diagram-<diagram id>-…") shows the text of the drawing too.
    const panelOf = typeof anchor.overlay === "string" ? /^diagram-(.+?)-(?:node-.+|notes|legend)$/.exec(anchor.overlay) : null
    const isDiagram = (typeof anchor.kind === "string" && anchor.kind.startsWith("diagram")) || panelOf !== null
    if (isDiagram) {
      const tab = typeof anchor.tab === "string" ? anchor.tab : (panelOf?.[1] ?? "")
      let drawing = ""
      // The comment stores the id of the diagram. The script lists the tabs by their name in draw.io, so the name is looked up first.
      let tabName = tab
      try {
        const data = JSON.parse(fs.readFileSync(path.join(root, "src/content/flows/flows.json"), "utf8")) as { flows?: { id?: string; name?: string }[] }
        tabName = data.flows?.find((flow) => flow.id === tab)?.name ?? tab
      } catch {
        // Without the diagram data the id is used as it is.
      }
      // The draw.io files and their tabs are listed in report.config.json, under "diagrams".
      const diagrams = readConfig().diagrams as { folder?: string; sources?: { file: string; tabs: (string | { pattern: string; flags?: string })[] }[] } | undefined
      const source = diagrams?.sources?.find((s) =>
        s.tabs.some((t) => (typeof t === "string" ? t === tabName : new RegExp(t.pattern, t.flags).test(tabName))),
      )
      if (source) drawing = path.posix.join(diagrams?.folder ?? "diagrams", source.file)
      if (drawing) result.push({ file: drawing, note: `draw.io file, tab "${tabName}". The text of the diagram comes from this drawing.` })
      result.push({ file: "src/content/flows/flows.json", note: `made from the drawing with "npm run sync:flows"${tab ? `, tab "${tab}"` : ""}` })
      result.push({ file: "src/content/flows/descriptions.ts", note: "the texts of the information panel" })
    }

    // The text of a chapter, and of the pages below it, is in one file per chapter.
    const chapterFile = chapterId ? `src/content/chapters/${chapterId}.ts` : ""
    const words = String(record.snapshot ?? "")
      .replace(/\s+/g, " ")
      .trim()
      .split(" ")
      .filter(Boolean)
    // Runs of four words. A step of two keeps the number of searches small.
    const runs: string[] = []
    for (let i = 0; i + 4 <= words.length && runs.length < 40; i += 2) runs.push(words.slice(i, i + 4).join(" ").toLowerCase())
    if (runs.length === 0 && words.length > 0) runs.push(words.join(" ").toLowerCase())

    const scored: { file: string; line: number; score: number }[] = []
    // The text of a diagram lives in the diagram files only. A match elsewhere is a word that happens to be the same.
    for (const file of filesUnder(isDiagram ? "src/content/flows" : "src/content")) {
      const source = fs.readFileSync(path.join(root, file), "utf8")
      // Reduce the source to single spaces, and remember at which line each character started.
      let flat = ""
      const lineAt: number[] = []
      let line = 1
      let lastWasSpace = true
      for (const character of source) {
        if (character === "\n") line++
        if (/\s/.test(character)) {
          if (!lastWasSpace) {
            flat += " "
            lineAt.push(line)
          }
          lastWasSpace = true
        } else {
          flat += character.toLowerCase()
          lineAt.push(line)
          lastWasSpace = false
        }
      }
      let hits = 0
      let firstLine = 0
      for (const run of runs) {
        const at = flat.indexOf(run)
        if (at < 0) continue
        hits++
        if (!firstLine) firstLine = lineAt[at]
      }
      if (hits === 0) continue
      const inSection = chapterFile !== "" && file === chapterFile
      scored.push({ file, line: firstLine, score: hits / runs.length + (inSection ? 0.25 : 0) })
    }
    scored.sort((a, b) => b.score - a.score)
    // A title, a question, a thread line and a bridge sentence live in the structure file.
    // A match in another file is then a code comment that repeats the words, so only the structure file is listed.
    const inStructure =
      ["chapter-title", "section-title", "thread"].includes(anchor.kind as string) || ["page-question", "bridge", "section-sources"].includes(anchor.fixed as string)
    const structureHit = scored.find((hit) => hit.file === STRUCTURE)
    // A weak match is a file that only shares a few words with the element. It is left out, because it would send the fix to the wrong file.
    const best = scored[0]?.score ?? 0
    const strong = inStructure && structureHit ? [structureHit] : scored.filter((hit) => hit.score >= best * 0.6)
    for (const hit of strong.slice(0, 3)) result.push({ file: hit.file, line: hit.line, note: "text match" })

    // Without a text match, the text file of the chapter is the best place to start. The text of a diagram is not in that file.
    if (scored.length === 0 && !isDiagram && anchor.fixed !== "section-sources" && chapterFile && fs.existsSync(path.join(root, chapterFile))) {
      result.push({ file: chapterFile, note: "text file of this chapter; no text match" })
    }
    // The titles, the questions and the thread lines live in the structure file.
    // The sources of a section live there too.
    if (["chapter-title", "section-title", "thread", "page", "section"].includes(anchor.kind as string) || anchor.fixed === "section-sources") {
      if (!result.some((entry) => entry.file === STRUCTURE)) {
        result.push({ file: STRUCTURE, note: "the structure: titles, questions, thread lines and sources" })
      }
    }
    return result
  }

  // ---- The actions ------------------------------------------------------------------------

  function add(body: Json): Json {
    if (!isText(body.text)) throw new Refused(400, `"text" is missing or too long.`)
    if (typeof body.route !== "string" || !body.route.startsWith("/") || body.route.length > 300) throw new Refused(400, `"route" must start with "/".`)
    if (typeof body.snapshot !== "string") throw new Refused(400, `"snapshot" is missing.`)
    const now = new Date().toISOString()
    const record: Json = {
      id: nextId(),
      createdAt: now,
      updatedAt: now,
      author: isText(body.author, 80) ? body.author.trim() : reviewer(),
      status: "open",
      route: body.route,
      chapterId: optionalId(body.chapterId, "chapterId"),
      pageId: optionalId(body.pageId, "pageId"),
      sectionId: optionalId(body.sectionId, "sectionId"),
      anchor: cleanAnchor(body.anchor),
      snapshot: body.snapshot.replace(/\s+/g, " ").trim().slice(0, SNAPSHOT_MAX),
      sourceFiles: [],
      text: body.text.trim(),
      replies: [],
      claimedBy: null,
      claimedAt: null,
      resolution: null,
    }
    record.sourceFiles = sourceFiles(record)
    writeAtomic(fileOf(dirs().open, record.id as string), record)
    return record
  }

  function update(id: string, body: Json): Json | null {
    const record = load(id)
    const now = new Date().toISOString()
    const author = isText(body.author, 80) ? body.author.trim() : reviewer()
    const by = isText(body.by, 80) ? body.by.trim() : "Claude"
    const replies = record.replies as Json[]
    const claimed = () => {
      if (record.claimedBy) throw new Refused(409, `${record.claimedBy} is working on this comment. Try again when it is done.`)
    }

    switch (body.action) {
      case "edit":
        claimed()
        if (record.status !== "open") throw new Refused(409, "Only an open comment can be changed.")
        if (!isText(body.text)) throw new Refused(400, `"text" is missing or too long.`)
        record.text = body.text.trim()
        return save(record)

      case "reply":
        if (!isText(body.text)) throw new Refused(400, `"text" is missing or too long.`)
        replies.push({ author, at: now, text: body.text.trim() })
        // An answer to a question of Claude makes the comment ready for a fix again.
        if (record.status === "needs-input" && author !== "Claude") {
          if (record.resolution) replies.splice(replies.length - 1, 0, questionAsReply(record.resolution as Json))
          record.status = "open"
          record.resolution = null
        }
        return save(record)

      case "reopen":
        claimed()
        if (record.status !== "resolved") throw new Refused(409, "Only a resolved comment can be reopened.")
        if (!isText(body.text)) throw new Refused(400, "Say in one line what is still wrong.")
        // The note of the fix stays in the history, so the next fix can build on it.
        if (record.resolution) replies.push(questionAsReply(record.resolution as Json))
        replies.push({ author, at: now, text: body.text.trim() })
        record.status = "open"
        record.resolution = null
        return save(record)

      case "resolve":
      case "needs-input":
        if (!isText(body.note)) throw new Refused(400, `"note" is missing or too long.`)
        if (record.status !== "open") throw new Refused(409, "Only an open comment can get this status.")
        record.status = body.action === "resolve" ? "resolved" : "needs-input"
        record.resolution = {
          note: body.note.trim(),
          files: Array.isArray(body.files) ? body.files.filter((file) => typeof file === "string") : [],
          at: now,
          by,
        }
        record.claimedBy = null
        record.claimedAt = null
        return save(record)

      case "confirm": {
        claimed()
        if (record.status !== "resolved") throw new Refused(409, "Only a resolved comment can be confirmed.")
        record.status = "confirmed"
        record.updatedAt = now
        const { open, archive } = dirs()
        // First write the archive copy, then remove the open file. A crash in between loses nothing.
        writeAtomic(fileOf(archive, id), record)
        fs.rmSync(fileOf(open, id))
        return null
      }

      default:
        throw new Refused(400, `"action" must be edit, reply, reopen, resolve, needs-input or confirm.`)
    }
  }

  /** Turn a note of Claude into a message in the history. */
  function questionAsReply(resolution: Json): Json {
    return { author: resolution.by ?? "Claude", at: resolution.at ?? new Date().toISOString(), text: resolution.note ?? "" }
  }

  function remove(id: string) {
    const record = load(id)
    if (record.claimedBy) throw new Refused(409, `${record.claimedBy} is working on this comment.`)
    if (record.status !== "open") throw new Refused(409, "Only an open comment can be removed.")
    fs.rmSync(fileOf(dirs().open, id))
  }

  // ---- The HTTP side ----------------------------------------------------------------------

  /** Only this computer may call the comment server. */
  function isLocal(request: IncomingMessage): boolean {
    const address = request.socket.remoteAddress ?? ""
    const host = (request.headers.host ?? "").replace(/:\d+$/, "")
    const localAddress = address === "127.0.0.1" || address === "::1" || address === "::ffff:127.0.0.1"
    const localHost = host === "localhost" || host === "127.0.0.1" || host === "[::1]"
    return localAddress && localHost
  }

  function readBody(request: IncomingMessage): Promise<Json> {
    return new Promise((resolve, reject) => {
      let size = 0
      const chunks: Buffer[] = []
      request.on("data", (chunk: Buffer) => {
        size += chunk.length
        if (size > BODY_MAX) reject(new Refused(413, "The request is too large."))
        else chunks.push(chunk)
      })
      request.on("end", () => {
        try {
          const body = JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}")
          if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error()
          resolve(body as Json)
        } catch {
          reject(new Refused(400, "The request is not valid JSON."))
        }
      })
      request.on("error", reject)
    })
  }

  function send(response: ServerResponse, status: number, body: Json) {
    response.statusCode = status
    response.setHeader("content-type", "application/json; charset=utf-8")
    response.setHeader("cache-control", "no-store")
    response.end(JSON.stringify(body))
  }

  return {
    name: "story-report:comments",
    apply: "serve",

    config() {
      // A change in a comment file must never reload the page.
      return { server: { watch: { ignored: ["**/comments/open/**", "**/comments/archive/**"] } } }
    },

    configResolved(config) {
      root = config.root
    },

    configureServer(server) {
      const { open, archive } = dirs()
      fs.mkdirSync(open, { recursive: true })
      fs.mkdirSync(archive, { recursive: true })

      // The open pages. Each one gets a short message when a comment file changes on disk.
      const listeners = new Set<ServerResponse>()
      let timer: NodeJS.Timeout | undefined
      const watcher = fs.watch(open, (_event, name) => {
        // The temporary files of an atomic write are not a change yet.
        if (name && !String(name).endsWith(".json")) return
        clearTimeout(timer)
        timer = setTimeout(() => {
          for (const listener of listeners) listener.write("event: changed\ndata: {}\n\n")
        }, 150)
      })
      server.httpServer?.once("close", () => {
        watcher.close()
        for (const listener of listeners) listener.end()
      })

      server.middlewares.use(async (request, response, next) => {
        const url = (request.url ?? "").split("?")[0]
        if (url !== BASE && !url.startsWith(BASE + "/")) return next()
        const rest = url.slice(BASE.length).replace(/^\//, "")
        const method = request.method ?? "GET"

        try {
          if (!isLocal(request)) throw new Refused(403, "The comment server only answers this computer.")

          // The event stream carries no data, only the news that something changed.
          // The browser cannot add a header to it, so the local check is its only guard.
          if (method === "GET" && rest === "events") {
            response.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-store", connection: "keep-alive" })
            response.write("retry: 3000\n\n")
            listeners.add(response)
            request.on("close", () => listeners.delete(response))
            return
          }

          if (request.headers[HEADER] !== "1") throw new Refused(403, `The header "${HEADER}: 1" is missing.`)

          if (method === "GET" && rest === "health") return send(response, 200, { ok: true, backend: "files" })
          if (method === "GET" && rest === "") return send(response, 200, { comments: list() })
          if (method === "POST" && rest === "") return send(response, 201, { comment: add(await readBody(request)) })
          if (method === "PATCH" && rest) {
            const comment = update(rest, await readBody(request))
            return send(response, 200, comment ? { comment } : { archived: rest })
          }
          if (method === "DELETE" && rest) {
            remove(rest)
            return send(response, 200, { removed: rest })
          }
          throw new Refused(404, "The comment server does not know this address.")
        } catch (error) {
          if (error instanceof Refused) return send(response, error.status, { error: error.message })
          server.config.logger.error(`[comments] ${String(error)}`)
          return send(response, 500, { error: "The comment server failed. See the terminal of the development server." })
        }
      })
    },
  }
}
