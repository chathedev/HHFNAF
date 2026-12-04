"use client"

import { useEffect, useState } from "react"
import { kbHrefFor } from "@/lib/kunskapsbank"

// Knowledge base link for this hostname (null on the server and wherever it is not public yet).
export function useKbHref() {
  const [href, setHref] = useState<string | null>(null)
  useEffect(() => {
    setHref(kbHrefFor(window.location.hostname))
  }, [])
  return href
}
