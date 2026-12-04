import { KAMPEN_CLOSED, KAMPEN_PUBLIC_URL, type KampenStatus } from "@/lib/kampen"

// Server side only: is Handbollskampen open for sales? Asks the camp service on this server
// (loopback, a few ms). Any error, timeout or unexpected answer counts as closed, so the public
// card never shows by mistake. The answer is reused for at most 3 s, so opening or closing sales
// in the camp admin shows on the home page at once. If the camp service does not answer, "closed"
// is kept for 15 s so a hung service cannot slow every home page down.
const STATUS_URL = process.env.KAMPEN_STATUS_URL || "http://127.0.0.1:5220/api/public/status"
const FRESH_MS = 3_000
const FAILED_MS = 15_000
const TIMEOUT_MS = 800

// Only ever link to the camp's own https address on harnosandshf.se.
function safeUrl(raw: unknown): string {
  if (typeof raw !== "string") return KAMPEN_PUBLIC_URL
  try {
    const u = new URL(raw)
    if (u.protocol === "https:" && /^kampen\.harnosandshf\.se$/i.test(u.hostname) && !u.username && !u.password) return u.toString()
  } catch {}
  return KAMPEN_PUBLIC_URL
}

async function fetchStatus(): Promise<{ value: KampenStatus; answered: boolean }> {
  try {
    const res = await fetch(STATUS_URL, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { accept: "application/json" },
      cache: "no-store",
    })
    if (!res.ok) return { value: KAMPEN_CLOSED, answered: false }
    const body = (await res.json()) as { open?: unknown; preview?: unknown; url?: unknown } | null
    if (!body) return { value: KAMPEN_CLOSED, answered: true }
    const preview = body.preview === true
    if (body.open !== true) return { value: { open: false, preview, url: null }, answered: true }
    return { value: { open: true, preview, url: safeUrl(body.url) }, answered: true }
  } catch {
    return { value: KAMPEN_CLOSED, answered: false }
  }
}

let cached: { until: number; value: KampenStatus } | null = null
let inflight: Promise<KampenStatus> | null = null

export async function getKampenStatus(): Promise<KampenStatus> {
  if (cached && Date.now() < cached.until) return cached.value
  if (!inflight) {
    inflight = fetchStatus()
      .then(({ value, answered }) => {
        cached = { until: Date.now() + (answered ? FRESH_MS : FAILED_MS), value }
        return value
      })
      .finally(() => {
        inflight = null
      })
  }
  return inflight
}
