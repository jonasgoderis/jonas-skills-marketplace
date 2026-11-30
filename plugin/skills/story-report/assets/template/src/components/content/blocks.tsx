import { Fragment, type ReactNode } from "react"
import { FlowDiagram } from "@/components/flow"
import { SequenceDiagram } from "@/components/sequence"
import type { Block, CardData, ProseItem, Text } from "@/content/blocks"
import { custom } from "@/content/custom"
import { describe, flowByName } from "@/content/flows"
import { IGNORE } from "@/comments/marks"
import { useWorkingView } from "@/lib/working-view"
import {
  Callout,
  Card,
  CardGrid,
  DataTable,
  Figure,
  FigurePlaceholder,
  Group,
  GroupedTable,
  KeyFigures,
  LinkCard,
  Prose,
  QuoteCard,
  QuoteRow,
  Stack,
  Wide,
  WorkingNote,
} from "./index"

/*
 * The renderer: it turns the blocks of a section (see `src/content/blocks.ts`) into the shared components.
 * A new kind of block needs a type in `blocks.ts`, a shared component in `index.tsx`, and one case here.
 */

/* ---------- Inline markup ---------- */

// **bold**, [label](href) and {{missing: what}}. The pattern finds the next of the three.
const INLINE = /\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)|\{\{\s*missing:\s*(.+?)\s*\}\}/g

/** A text with the inline markup, as React nodes. The term marking of the shared blocks walks these nodes. */
export function inline(text: Text): ReactNode {
  const out: ReactNode[] = []
  let last = 0
  for (const match of text.matchAll(INLINE)) {
    const at = match.index ?? 0
    if (at > last) out.push(text.slice(last, at))
    const [, bold, label, href, missing] = match
    if (bold !== undefined) out.push(<strong key={at}>{bold}</strong>)
    else if (label !== undefined) {
      // A link outside the report opens in a new tab. A link inside the report is a hash route.
      const external = !href.startsWith("#")
      out.push(
        <a key={at} href={href} {...(external ? { target: "_blank", rel: "noreferrer" } : {})}>
          {label}
        </a>,
      )
    } else out.push(<Missing key={at} what={missing} />)
    last = at + match[0].length
  }
  if (last < text.length) out.push(text.slice(last))
  return out.length === 1 ? out[0] : <>{out}</>
}

/** Data that is still missing. Every reader sees that something will come here. */
function Missing({ what }: { what: string }) {
  return (
    <span data-missing="" className="border-brand-strong/60 text-muted-foreground rounded border border-dashed px-1.5 py-0.5 text-[0.9em] whitespace-nowrap">
      To be confirmed: {what}
    </span>
  )
}

/** Running text: paragraphs, sub-headings and lists. */
function proseItems(items: ProseItem[]): ReactNode {
  return items.map((item, index) => {
    if (typeof item === "string") return <p key={index}>{inline(item)}</p>
    if ("heading" in item) return <h3 key={index}>{item.heading}</h3>
    const List = item.ordered ? "ol" : "ul"
    return (
      <List key={index}>
        {item.list.map((entry, i) => (
          <li key={i}>{inline(entry)}</li>
        ))}
      </List>
    )
  })
}

/** The label above data that was generated as an example. Generated data is never shown as if it were real. */
function Generated({ children }: { children: ReactNode }) {
  return (
    <div>
      <p className="text-muted-foreground mb-3 text-xs font-semibold tracking-wide uppercase">Example data, generated for illustration</p>
      {children}
    </div>
  )
}

const rows = (cells: Text[][]): ReactNode[][] => cells.map((row) => row.map((cell) => inline(cell)))

function cards(list: CardData[]): ReactNode {
  return list.map((card) => (
    <Card key={card.title} title={card.title} eyebrow={card.eyebrow}>
      {proseItems(card.body)}
    </Card>
  ))
}

/* ---------- One block ---------- */

function BlockView({ block }: { block: Block }): ReactNode {
  switch (block.block) {
    case "prose":
      return <Prose>{proseItems(block.items)}</Prose>
    case "figures": {
      const view = <KeyFigures figures={block.figures} />
      return block.generated ? <Generated>{view}</Generated> : view
    }
    case "quote":
      return <QuoteCard quote={block.quote} role={block.role} />
    case "quotes":
      return (
        <QuoteRow>
          {block.quotes.map((q) => (
            <QuoteCard key={q.quote} quote={q.quote} role={q.role} />
          ))}
        </QuoteRow>
      )
    case "callout":
      return (
        <Callout title={block.title} tone={block.tone}>
          {proseItems(block.body)}
        </Callout>
      )
    case "table": {
      const view = (
        <DataTable
          columns={block.columns}
          rows={rows(block.rows)}
          caption={block.caption}
          widths={block.widths}
          mutedColumns={block.mutedColumns}
          minWidth={block.minWidth}
        />
      )
      return block.generated ? <Generated>{view}</Generated> : view
    }
    case "grouped-table": {
      const view = (
        <GroupedTable
          groupColumn={block.groupColumn}
          columns={block.columns}
          groups={block.groups.map((g) => ({ label: g.label, rows: rows(g.rows) }))}
          widths={block.widths}
          caption={block.caption}
        />
      )
      return block.generated ? <Generated>{view}</Generated> : view
    }
    case "cards":
      return <CardGrid columns={block.columns}>{cards(block.cards)}</CardGrid>
    case "link-cards":
      return (
        <CardGrid columns={block.columns}>
          {block.cards.map((card) => (
            <LinkCard key={card.title} href={card.href} title={card.title} eyebrow={card.eyebrow}>
              {proseItems(card.body)}
            </LinkCard>
          ))}
        </CardGrid>
      )
    case "image":
      return <Figure src={block.src} alt={block.alt} caption={block.caption} />
    case "placeholder":
      return <PlaceholderView title={block.title} text={block.text} note={block.note} />
    case "working-note":
      return <WorkingNote title={block.title}>{proseItems(block.body)}</WorkingNote>
    case "group":
      return (
        <Group title={block.title} listTitle={block.listTitle}>
          <Stack>
            {block.blocks.map((inner, index) => (
              <BlockView key={index} block={inner} />
            ))}
          </Stack>
        </Group>
      )
    case "diagram":
      return (
        <Wide>
          <FlowDiagram flow={flowByName(block.tab)} describe={describe} {...block.options} />
        </Wide>
      )
    case "sequence":
      return (
        <Wide>
          <SequenceDiagram title={block.title} intro={block.intro} text={block.text} />
        </Wide>
      )
    case "custom": {
      const Component = custom[block.component]
      if (!Component) return <MissingComponent name={block.component} />
      return <Component {...block.props} />
    }
  }
}

/** A placeholder whose team note shows in the working view only. */
function PlaceholderView({ title, text, note }: { title: string; text: string; note?: string }) {
  const workingView = useWorkingView()
  return <FigurePlaceholder title={title} text={text} note={workingView.on ? note : undefined} />
}

/** A custom block that names a component that does not exist. The team sees it; the reader sees nothing. */
function MissingComponent({ name }: { name: string }) {
  return (
    <WorkingNote title={`Unknown custom block "${name}"`}>
      <p {...IGNORE}>Add the component to src/content/custom/index.ts, or fix the name in the chapter file.</p>
    </WorkingNote>
  )
}

/** The blocks of one section, with the shared space between them. */
export function Blocks({ blocks }: { blocks: Block[] }) {
  return (
    <Stack>
      {blocks.map((block, index) => (
        <Fragment key={index}>
          <BlockView block={block} />
        </Fragment>
      ))}
    </Stack>
  )
}
