"use client"

import { useEffect, useState } from "react"
import { kampenHrefFor, kampenPublicHref, type KampenStatus } from "@/lib/kampen"

// Camp site link for this hostname, or null when the card should not show. The first render
// (server and hydration) uses the public answer from the server's status, so the public site
// has the card in its HTML while sales are open and nothing at all while they are closed; after
// mount a staging host switches to its preview link.
export function useKampenHref(status: KampenStatus | null | undefined) {
  const open = !!status?.open
  const preview = !!status?.preview
  const url = status?.url ?? null
  const [href, setHref] = useState<string | null>(() => kampenPublicHref(status))
  useEffect(() => {
    setHref(kampenHrefFor(window.location.hostname, { open, preview, url }))
  }, [open, preview, url])
  return href
}
