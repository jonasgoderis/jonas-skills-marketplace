import { createContext, useContext, useState, type ReactNode } from "react"

/*
 * The working view is for the team that writes the report. It shows the status and the source of every section.
 * With the working view off, the page shows only what the client should see.
 */
const KEY = "report.working-view"

function read(): boolean {
  // On a public link the page runs in a sandbox without browser storage. Then the default is used.
  try {
    const stored = window.localStorage.getItem(KEY)
    return stored === null ? true : stored === "1"
  } catch {
    return true
  }
}

const WorkingViewContext = createContext<{ on: boolean; toggle: () => void }>({ on: true, toggle: () => {} })

export function WorkingViewProvider({ children }: { children: ReactNode }) {
  const [on, setOn] = useState(read)
  const toggle = () =>
    setOn((current) => {
      try {
        window.localStorage.setItem(KEY, current ? "0" : "1")
      } catch {
        // No storage in the sandbox: the choice lasts until the page is closed.
      }
      return !current
    })
  return <WorkingViewContext.Provider value={{ on, toggle }}>{children}</WorkingViewContext.Provider>
}

export const useWorkingView = () => useContext(WorkingViewContext)
