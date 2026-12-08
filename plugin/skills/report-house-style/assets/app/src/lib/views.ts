import { useEffect, useState } from "react"

/*
 * A small hash router for the app. The hosting platform serves static files only, so the address lives after "#".
 *
 *   #/                    the overview
 *   #/<view>              a view
 *   #/<view>/<item>       a view, scrolled to one section or one item of a collection
 */
export interface Route {
  viewId?: string
  itemId?: string
}

function parse(hash: string): Route {
  const [viewId, itemId] = hash.replace(/^#\/?/, "").split("/").filter(Boolean)
  return { viewId, itemId }
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parse(window.location.hash))
  useEffect(() => {
    const onChange = () => setRoute(parse(window.location.hash))
    window.addEventListener("hashchange", onChange)
    return () => window.removeEventListener("hashchange", onChange)
  }, [])
  return route
}

export const href = (viewId?: string, itemId?: string) => (viewId ? `#/${viewId}${itemId ? `/${itemId}` : ""}` : "#/")
