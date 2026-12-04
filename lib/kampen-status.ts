import { KAMPEN_CLOSED, KAMPEN_PUBLIC_URL, type KampenStatus } from "@/lib/kampen"

// Server side only: is Handbollskampen open for sales? Asks the camp service on this server.
// Any error, timeout or unexpected answer counts as closed, so the public card never shows by
// mistake. The home page renders per request, so the answer is kept in memory: up to 30 s it is
// used as is, up to 90 s it is used while a fresh one is fetched in the background, and older
// than that the page waits for a fresh answer (at most the 1.2 s timeout). So a closed camp
// disappears from the public site within 90 s at the latest, also on a rarely used instance.
const STATUS_URL = process.env.KAMPEN_STATUS_URL || "http://127.0.0.1:5220/api/public/status"
const FRESH_MS = 30_000
const STALE_MAX_MS = 90_000
const TIMEOUT_MS = 1200

// Only ever link to the camp's own https address on harnosandshf.se.
function safeUrl(raw: unknown): string {
  if (typeof raw !== "string") return KAMPEN_PUBLIC_URL
  try {
    const u = new URL(raw)
    if (u.protocol === "https:" && /^kampen\.harnosandshf\.se$/i.test(u.hostname) && !u.username && !u.password) return u.toString()
  } catch {}
  return KAMPEN_PUBLIC_URL
}

async function fetchStatus(): Promise<KampenStatus> {
  try {
    const res = await fetch(STATUS_URL, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { accept: "application/json" },
    })
    if (!res.ok) return KAMPEN_CLOSED
    const body = (await res.json()) as { open?: unknown; url?: unknown } | null
    if (!body || body.open !== true) return KAMPEN_CLOSED
    return { open: true, url: safeUrl(body.url) }
  } catch {
    return KAMPEN_CLOSED
  }
}

let cached: { at: number; value: KampenStatus } | null = null
let inflight: Promise<KampenStatus> | null = null

function refresh(): Promise<KampenStatus> {
  if (!inflight) {
    inflight = fetchStatus()
      .then((value) => {
        cached = { at: Date.now(), value }
        return value
      })
      .finally(() => {
        inflight = null
      })
  }
  return inflight
}

export async function getKampenStatus(): Promise<KampenStatus> {
  const age = cached ? Date.now() - cached.at : Infinity
  if (cached && age <= FRESH_MS) return cached.value
  if (cached && age <= STALE_MAX_MS) {
    void refresh()
    return cached.value
  }
  return refresh()
}
