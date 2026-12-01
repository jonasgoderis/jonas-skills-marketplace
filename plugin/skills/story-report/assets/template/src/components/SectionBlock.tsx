import {
  ArrowUpRight,
  BarChart3,
  FileText,
  GitBranch,
  ListOrdered,
  MousePointerClick,
  Scale,
  Table2,
  type LucideIcon,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { sectionText, statusOf } from "@/content/chapters"
import { Blocks } from "@/components/content/blocks"
import type { Section, SectionKind, SectionStatus, Source } from "@/content/types"
import { CommentScopeProvider, IGNORE, markFixed, markSection } from "@/comments/marks"
import { TermScope } from "@/components/content/terms"
import { useWorkingView } from "@/lib/working-view"

export const kindInfo: Record<SectionKind, { label: string; icon: LucideIcon }> = {
  narrative: { label: "Text", icon: FileText },
  figures: { label: "Key figures", icon: BarChart3 },
  diagram: { label: "Diagram", icon: GitBranch },
  sequence: { label: "Sequence diagram", icon: ListOrdered },
  interactive: { label: "Interactive", icon: MousePointerClick },
  table: { label: "Table", icon: Table2 },
  decision: { label: "Decision", icon: Scale },
  link: { label: "Link", icon: ArrowUpRight },
}

export const statusLabel: Record<SectionStatus, string> = {
  empty: "To do",
  draft: "Draft",
  ready: "Ready",
}

export const sourceLabel: Record<Source["where"], string> = {
  confluence: "Confluence",
  interview: "Interview",
  drawio: "Draw.io",
  file: "File",
}

export function StatusBadge({ status }: { status: SectionStatus }) {
  if (status === "ready") return <Badge className="bg-[var(--status-done)] text-white">{statusLabel.ready}</Badge>
  if (status === "draft") return <Badge>{statusLabel.draft}</Badge>
  return <Badge variant="outline">{statusLabel.empty}</Badge>
}

/**
 * One section of a chapter, or of a page below a chapter. Until the real content exists, it shows what the section must tell.
 * In the working view it also shows the status and where the material lives.
 */
export function SectionBlock({ chapterId, pageId, section, index }: { chapterId: string; pageId?: string; section: Section; index: number }) {
  const workingView = useWorkingView()
  const kind = kindInfo[section.kind]
  const Icon = kind.icon
  const real = sectionText(chapterId, section.id, pageId)
  const status = statusOf(chapterId, section, pageId)

  return (
    <section id={section.id} {...markSection(section.id)} className="scroll-mt-24">
      {/* The number stands above the title, so a long title keeps a clean left edge. */}
      <div className="mb-6 lg:mb-8">
        <p className="text-brand-strong mb-2 flex items-center gap-3 text-sm font-semibold tracking-wide tabular-nums">
          {String(index + 1).padStart(2, "0")}
          {workingView.on && (
            <span {...IGNORE} className="contents">
              <StatusBadge status={status} />
            </span>
          )}
        </p>
        <h2 {...markFixed("section-title")} className="text-3xl leading-tight font-bold lg:text-4xl">
          {section.title}
        </h2>
      </div>

      {real ? (
        // The scope tells everything inside the section where it is, for the comment marks.
        <CommentScopeProvider scope={{ chapterId, pageId, sectionId: section.id }}>
          {/* Inside one section, a term with a definition is marked at its first place only. */}
          <TermScope>
            <Blocks blocks={real.blocks} />
          </TermScope>
        </CommentScopeProvider>
      ) : (
        <div {...markFixed("section-placeholder")} className="bg-card rounded-xl border border-dashed p-6 sm:p-8">
          <div className="text-muted-foreground mb-3 flex items-center gap-2 text-xs font-semibold tracking-wide uppercase">
            <Icon className="size-4" aria-hidden />
            {kind.label}
          </div>
          <p className="max-w-[46rem] text-[1.0625rem] leading-[1.7]">{section.purpose}</p>
        </div>
      )}

      {workingView.on && (
        // Every source is one unit. A long line breaks between two sources, not inside one.
        // The reviewer can comment on the sources, for example on a wrong page name. The sources live in the structure file.
        <div
          {...markFixed(
            "section-sources",
            section.sources.length === 0 ? "No source yet" : `Sources: ${section.sources.map((source) => `${sourceLabel[source.where]}: ${source.name}`).join("; ")}`,
          )}
          className="text-muted-foreground mt-5 flex flex-wrap items-baseline gap-x-5 gap-y-1 px-1 text-[0.8125rem] leading-relaxed">
          <span className="text-xs font-semibold tracking-wide uppercase">Source</span>
          {section.sources.length === 0 ? (
            <span className="text-destructive">No source yet. This content still has to be made.</span>
          ) : (
            section.sources.map((source) => (
              <span key={source.where + source.name}>
                {sourceLabel[source.where]}: <span className="text-foreground">{source.name}</span>
              </span>
            ))
          )}
        </div>
      )}
    </section>
  )
}
