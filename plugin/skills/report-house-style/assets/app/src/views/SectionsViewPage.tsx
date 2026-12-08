import { useEffect } from "react"
import { SectionsPage } from "@/components/sections-page"
import { app, type SectionsView } from "@/content/app"
import { href } from "@/lib/views"

/** A view of numbered sections, like a page. A link "#/<view>/<section>" scrolls to the section. */
export function SectionsViewPage({ view, itemId }: { view: SectionsView; itemId?: string }) {
  useEffect(() => {
    if (itemId) document.getElementById(itemId)?.scrollIntoView({ block: "start" })
  }, [itemId])
  return (
    <SectionsPage
      eyebrow={[app.kind, app.client].filter(Boolean).join(" · ")}
      title={view.title}
      lead={view.lead}
      keyMessage={view.keyMessage}
      sections={view.sections}
      sectionHref={(id) => href(view.id, id)}
    />
  )
}
