import { createPortal } from "react-dom"
import { MessageSquarePlus, MessagesSquare } from "lucide-react"
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/components/ui/sidebar"
import { useCommentUi } from "./context"
import { useSlots } from "./hooks"
import { STATUS_COLOR } from "./names"

function Count({ value, color, title }: { value: number; color: string; title: string }) {
  if (value === 0) return null
  return (
    <span title={title} className="inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] leading-none font-bold text-white tabular-nums" style={{ background: color }}>
      {value}
    </span>
  )
}

/**
 * The parts of the commenting tools that live in the side panel:
 * the switch of the comment mode, the button of the list with its counts, and a small count next to each chapter.
 * The side panel only offers empty places for them, so it holds no comment code itself.
 */
export function SidebarTools() {
  const { comments, mode, setMode, panel, setPanel } = useCommentUi()
  const slots = useSlots()
  // On a phone the side panel lies over the page. It closes after a choice, so the reader sees the result.
  const { isMobile, setOpenMobile } = useSidebar()
  const closeOnPhone = () => {
    if (isMobile) setOpenMobile(false)
  }
  const footer = slots.get("sidebar-footer")
  const open = comments.filter((c) => c.status === "open").length
  const ask = comments.filter((c) => c.status === "needs-input").length
  const check = comments.filter((c) => c.status === "resolved").length

  return (
    <>
      {footer &&
        createPortal(
          <SidebarMenu data-comment-ui>
            <SidebarMenuItem>
              <SidebarMenuButton
                onClick={() => {
                  setMode(!mode)
                  closeOnPhone()
                }}
                aria-pressed={mode} className={mode ? "bg-sidebar-accent font-semibold" : undefined}>
                <MessageSquarePlus />
                <span>Comment mode: {mode ? "on" : "off"}</span>
                <kbd className="text-muted-foreground bg-background ml-auto rounded border px-1.5 text-[11px] font-normal">C</kbd>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton
                onClick={() => {
                  setPanel(!panel)
                  closeOnPhone()
                }}
                aria-pressed={panel}
              >
                <MessagesSquare />
                <span>Comments</span>
                <span className="ml-auto flex items-center gap-1">
                  <Count value={open} color={STATUS_COLOR.open} title="Open" />
                  <Count value={ask} color={STATUS_COLOR["needs-input"]} title="Needs your answer" />
                  <Count value={check} color={STATUS_COLOR.resolved} title="Resolved, to check" />
                </span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>,
          footer,
        )}
      {[...slots].map(([name, element]) => {
        if (!name.startsWith("chapter:")) return null
        const total = comments.filter((c) => c.chapterId === name.slice(8)).length
        if (total === 0) return null
        return createPortal(
          <span title={`${total} comment${total === 1 ? "" : "s"} in this chapter`} className="text-muted-foreground bg-background inline-flex min-w-5 items-center justify-center rounded-full border px-1.5 py-0.5 text-[11px] leading-none font-semibold tabular-nums">
            {total}
          </span>,
          element,
          name,
        )
      })}
    </>
  )
}
