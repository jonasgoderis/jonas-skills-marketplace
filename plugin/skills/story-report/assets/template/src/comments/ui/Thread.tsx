import { useState } from "react"
import { Check, CircleHelp, Loader, Pencil, RotateCcw, Trash2, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { CommentRecord, VisibleCommentStatus } from ".."
import type { FindResult } from "../anchor"
import { useCommentUi } from "./context"
import { placeOf, shortId, STATUS_COLOR, STATUS_LABEL, targetLabel, when } from "./names"
import { Textarea } from "./Textarea"

/** The small coloured label of a status. */
export function StatusPill({ record }: { record: CommentRecord }) {
  const status = record.status as VisibleCommentStatus
  if (record.claimedBy)
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold" style={{ color: STATUS_COLOR.open, borderColor: STATUS_COLOR.open }}>
        <Loader className="size-3 animate-spin" aria-hidden /> {record.claimedBy} is working on this
      </span>
    )
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold text-white" style={{ background: STATUS_COLOR[status] }}>
      {status === "resolved" && <Check className="size-3" aria-hidden />}
      {status === "needs-input" && <CircleHelp className="size-3" aria-hidden />}
      {STATUS_LABEL[status]}
    </span>
  )
}

/** One sentence that says what happened to the element of a comment, when it is not at its old place with its old text. */
export function findNote(found: FindResult): string | null {
  switch (found.status) {
    case "changed":
      return "The text of this element changed after the comment was written."
    case "moved":
      return "This element moved to another place in the section."
    case "closed":
      return "This element is in an information box that is closed. Show it in the report to open the box."
    case "not-found":
      return "Element not found. It no longer exists on this page. The text below is how it was."
    default:
      return null
  }
}

/**
 * Everything about one comment: the comment, the later messages, the note of Claude, and the actions that fit its status.
 * It is used in the box next to a marker and in the list of all comments.
 */
export function ThreadBody({ record, found, onClose }: { record: CommentRecord; found: FindResult; onClose?: () => void }) {
  const { run } = useCommentUi()
  const [form, setForm] = useState<"edit" | "reply" | "reopen" | "delete" | null>(null)
  const [text, setText] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const place = placeOf(record)
  const note = findNote(found)
  const claimed = !!record.claimedBy

  const act = async (action: Parameters<typeof run>[0]) => {
    setBusy(true)
    const problem = await run(action)
    setBusy(false)
    setError(problem)
    if (!problem) {
      setForm(null)
      setText("")
    }
  }
  const open = (which: "edit" | "reply" | "reopen" | "delete", start = "") => {
    setForm(which)
    setText(start)
    setError(null)
  }
  const submit = () => {
    const value = text.trim()
    if (!value) return
    if (form === "edit") void act((s) => s.edit(record.id, value))
    if (form === "reply") void act((s) => s.reply(record.id, value))
    if (form === "reopen") void act((s) => s.reopen(record.id, value))
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span className="text-muted-foreground text-xs font-semibold tabular-nums">#{shortId(record.id)}</span>
            <StatusPill record={record} />
          </div>
          <p className="text-sm font-bold">
            {targetLabel(record.anchor)} <span className="text-muted-foreground font-normal">in {place.section ?? place.page}</span>
          </p>
        </div>
        {onClose && (
          <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="Close">
            <X />
          </Button>
        )}
      </div>

      {note && <p className="bg-secondary rounded-md px-3 py-2 text-sm">{note}</p>}
      {(note || found.status === "other-page") && record.snapshot && <p className="text-muted-foreground line-clamp-3 text-sm">“{record.snapshot}”</p>}

      <div>
        <p className="text-[15px] leading-relaxed whitespace-pre-wrap">{record.text}</p>
        <p className="text-muted-foreground mt-1 text-xs">
          {record.author} · {when(record.createdAt)}
        </p>
      </div>

      {record.replies.map((reply, index) => (
        <div key={index} className="border-l-2 pl-3">
          <p className="text-sm leading-relaxed whitespace-pre-wrap">{reply.text}</p>
          <p className="text-muted-foreground mt-1 text-xs">
            {reply.author} · {when(reply.at)}
          </p>
        </div>
      ))}

      {record.resolution && (
        <div className="rounded-lg border px-4 py-3" style={{ borderColor: STATUS_COLOR[record.status as VisibleCommentStatus] }}>
          <p className="mb-1 text-xs font-semibold tracking-wide uppercase" style={{ color: STATUS_COLOR[record.status as VisibleCommentStatus] }}>
            {record.status === "needs-input" ? `Question of ${record.resolution.by}` : `What ${record.resolution.by} changed`}
          </p>
          <p className="text-sm leading-relaxed whitespace-pre-wrap">{record.resolution.note}</p>
          {record.resolution.files.length > 0 && (
            <ul className="text-muted-foreground mt-2 space-y-0.5 text-xs break-all">
              {record.resolution.files.map((file) => (
                <li key={file}>{file}</li>
              ))}
            </ul>
          )}
          <p className="text-muted-foreground mt-2 text-xs">{when(record.resolution.at)}</p>
        </div>
      )}

      {error && <p className="text-destructive text-sm">{error}</p>}

      {form === "delete" ? (
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm">Delete this comment?</p>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={() => setForm(null)}>
              Keep
            </Button>
            <Button variant="destructive" size="sm" disabled={busy} onClick={() => void act((s) => s.remove(record.id))}>
              Delete
            </Button>
          </div>
        </div>
      ) : form ? (
        <div className="space-y-3">
          <Textarea
            autoFocus
            value={text}
            placeholder={form === "reopen" ? "What is still wrong?" : form === "reply" ? "Your answer" : "Your comment"}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) submit()
              if (event.key === "Escape") {
                event.stopPropagation()
                setForm(null)
              }
            }}
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setForm(null)}>
              Cancel
            </Button>
            <Button size="sm" disabled={!text.trim() || busy} onClick={submit}>
              {form === "edit" ? "Save" : form === "reopen" ? "Reopen" : "Send"}
            </Button>
          </div>
        </div>
      ) : claimed ? (
        <p className="text-muted-foreground text-sm">You can change this comment again when {record.claimedBy} is done.</p>
      ) : (
        <div className="flex flex-wrap justify-end gap-2">
          {record.status === "open" && (
            <>
              <Button variant="ghost" size="sm" onClick={() => open("delete")}>
                <Trash2 /> Delete
              </Button>
              <Button variant="outline" size="sm" onClick={() => open("reply")}>
                Add a note
              </Button>
              <Button variant="outline" size="sm" onClick={() => open("edit", record.text)}>
                <Pencil /> Edit
              </Button>
            </>
          )}
          {record.status === "needs-input" && (
            <Button size="sm" onClick={() => open("reply")}>
              Answer
            </Button>
          )}
          {record.status === "resolved" && (
            <>
              <Button variant="outline" size="sm" onClick={() => open("reopen")}>
                <RotateCcw /> Reopen
              </Button>
              <Button size="sm" disabled={busy} onClick={() => void act((s) => s.archive(record.id))} className="bg-[var(--status-done)] text-white hover:bg-[var(--status-done)]/90">
                <Check /> Confirm
              </Button>
            </>
          )}
        </div>
      )}
    </div>
  )
}
