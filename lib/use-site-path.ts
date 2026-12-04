"use client"

import { useEffect, useState } from "react"
import { usePathname } from "next/navigation"

// On the knowledge base's own address (panel.harnosandshf.se and its staging names) the browser
// shows "/" and "/foraldrar" while the app serves /kunskapsbank/...; this returns the app path so
// menus mark the right page and the header is not treated as the home page.
export function useSitePath() {
  const pathname = usePathname() || "/"
  const [panelHost, setPanelHost] = useState(false)
  useEffect(() => {
    setPanelHost(/^panel(\.staging|-staging)?\.harnosandshf\.se$/.test(window.location.hostname))
  }, [])
  if (panelHost && !pathname.startsWith("/kunskapsbank")) return pathname === "/" ? "/kunskapsbank" : `/kunskapsbank${pathname}`
  return pathname
}

// Where "Hem" and the logo should go: on the knowledge base's own address that is the website,
// not "/" (which is the knowledge base there).
export function useHomeHref() {
  const [href, setHref] = useState("/")
  useEffect(() => {
    const host = window.location.hostname
    if (host === "panel.staging.harnosandshf.se") setHref("https://www.staging.harnosandshf.se/")
    else if (host === "panel-staging.harnosandshf.se") setHref("https://www-staging.harnosandshf.se/")
    else if (host === "panel.harnosandshf.se") setHref("https://www.harnosandshf.se/")
  }, [])
  return href
}
