"use client"

// First-party visitor beacon: one pageview per route change + a heartbeat
// every 30s while the tab is visible. No cookies and no storage: a per-tab session id in
// memory; the server stores IPs only as a salted daily hash.

import { apiFetch } from "@/lib/api-client"
import { useEffect, useRef } from "react"
import { usePathname } from "next/navigation"


const HEARTBEAT_MS = 30_000

// The id lives only in this tab's memory (nothing is written to the device, so no consent is
// needed under LEK 9:28, integritetspolicyn 2026-12-15). It survives client-side navigation;
// a full reload starts a new one. An old "hhf_sid" left from before is removed.
let sessionId = ""
const getSessionId = () => {
  if (!sessionId) {
    sessionId = Math.random().toString(36).slice(2) + Date.now().toString(36)
    try {
      sessionStorage.removeItem("hhf_sid")
    } catch {
      // storage blocked: nothing to clean up
    }
  }
  return sessionId
}

const send = (data: Record<string, unknown>) => {
  try {
    const body = JSON.stringify({
      ...data,
      sid: getSessionId(),
      vw: window.innerWidth,
      webdriver: Boolean((navigator as any).webdriver),
      match: (window as any).__hhfMatchContext || undefined,
    })
    apiFetch("/analytics/collect", { method: "POST", body, keepalive: true, headers: { "Content-Type": "text/plain" } }).catch(() => {})
  } catch {
    // analytics must never break the page
  }
}

export function AnalyticsBeacon() {
  const pathname = usePathname()
  const lastPathRef = useRef<string | null>(null)

  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin") || pathname.startsWith("/editor")) return
    if (lastPathRef.current === pathname) return
    lastPathRef.current = pathname

    const params = new URLSearchParams(window.location.search)
    send({
      type: "pageview",
      path: pathname,
      ref: document.referrer || undefined,
      utm_source: params.get("utm_source") || undefined,
      utm_medium: params.get("utm_medium") || undefined,
      utm_campaign: params.get("utm_campaign") || undefined,
      utm_content: params.get("utm_content") || undefined,
    })
  }, [pathname])

  useEffect(() => {
    const tick = () => {
      if (document.visibilityState !== "visible") return
      const path = window.location.pathname
      if (path.startsWith("/admin") || path.startsWith("/editor")) return
      send({ type: "heartbeat", path })
    }
    const interval = window.setInterval(tick, HEARTBEAT_MS)
    return () => window.clearInterval(interval)
  }, [])

  return null
}
