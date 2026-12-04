// Handbollskampen, the club's summer camp (own service /root/hhf-kampen, pm2 hhf-kampen).
// The news card on the home page follows the camp's own sales status: on the public site it
// shows only while sales are open (GET /api/public/status on the camp service, read server side
// by lib/kampen-status.ts, at most 3 s old, and rendered into the home page HTML). Staging follows
// the admin's switch (status.preview), linked to the camp's staging address.

// open = on sale on the PUBLIC site (camp released + switch); preview = the admin switch alone, which
// drives the staging website (Charlie 2026-12-04: staging reacts to the admin, the public site does not).
export type KampenStatus = { open: boolean; preview?: boolean; url: string | null }
export const KAMPEN_CLOSED: KampenStatus = { open: false, preview: false, url: null }
export const KAMPEN_PUBLIC_URL = "https://kampen.harnosandshf.se/"

export const KAMPEN_CARD = {
  kicker: "Nyhet · Sommarcamp",
  title: "Handbollskampen 2027",
  when: "9–12 augusti",
  where: "Härnösand",
  lead: "Fyra sommarlovsdagar med handboll, nya kompisar och roliga aktiviteter på och utanför planen.",
  from: "Från 1 595 kr",
  options: ["Dagcamp", "Dag + kvällar", "Med skollogi"],
}

// The public link while sales are open, else null. Used for the server render, where the
// hostname is unknown (the home page HTML is shared by every host).
export function kampenPublicHref(status: KampenStatus | null | undefined): string | null {
  return status?.open ? status.url || KAMPEN_PUBLIC_URL : null
}

// Where the card links for a given site hostname, or null when the card should not show.
// Staging hosts follow the admin switch (preview) and link to the staging camp; every other host
// follows the public status (open).
export function kampenHrefFor(hostname: string, status: KampenStatus | null | undefined): string | null {
  const host = hostname.toLowerCase()
  const preview = !!status?.preview
  if (/^[a-z0-9-]+-staging\.harnosandshf\.se$/.test(host)) return preview ? "https://kampen-staging.harnosandshf.se/" : null
  if (/(^|\.)staging\.harnosandshf\.se$/.test(host)) return preview ? "https://kampen.staging.harnosandshf.se/" : null
  if (host === "localhost" || host === "127.0.0.1") return preview ? "https://kampen.staging.harnosandshf.se/" : null
  return kampenPublicHref(status)
}
