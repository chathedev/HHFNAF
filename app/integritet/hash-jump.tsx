"use client"

import { useEffect } from "react"

// The page streams in behind app/loading.tsx, so the browser's own jump to #chatten or #kontakt
// can happen before the section exists and the page stays at the top. Jump once it is there.
export function HashJump() {
  useEffect(() => {
    const jump = () => {
      let id = ""
      try {
        id = decodeURIComponent(window.location.hash.slice(1))
      } catch {
        return // a malformed hash: stay where the browser put us
      }
      if (id) document.getElementById(id)?.scrollIntoView({ block: "start" })
    }
    const frame = window.requestAnimationFrame(jump)
    window.addEventListener("hashchange", jump)
    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener("hashchange", jump)
    }
  }, [])
  return null
}
