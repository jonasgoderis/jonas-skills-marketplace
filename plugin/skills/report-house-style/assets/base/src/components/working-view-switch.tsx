import { useWorkingView } from "@/lib/working-view"

/** The switch for the team notes of a page or an app. Show it in development only: `{import.meta.env.DEV && <WorkingViewSwitch />}`. */
export function WorkingViewSwitch() {
  const workingView = useWorkingView()
  return (
    <button type="button" onClick={workingView.toggle} className="text-muted-foreground hover:text-foreground shrink-0 rounded-md border px-2.5 py-1 text-xs">
      Working view: {workingView.on ? "on" : "off"}
    </button>
  )
}
