"use client"

import { useEffect, useState } from "react"
import { OM_OSS_PUBLIC, omOssVisibleOn } from "@/lib/om-oss"

// The header and the footer show "Om oss" only where the page itself is visible (hidden on the
// public site until OM_OSS_PUBLIC is true; empty hostname during server render).
export function useOmOssVisible() {
  const [visible, setVisible] = useState(OM_OSS_PUBLIC)
  useEffect(() => {
    setVisible(omOssVisibleOn(window.location.hostname))
  }, [])
  return visible
}
