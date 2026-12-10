// Bildbank (2026-12-09): the club's approved images. The images live in the Drive folder
// Webben/Bildbank, the approval for each one is a row in the Google Sheet "Bildbank", and the
// hhf-kunskap service (127.0.0.1:5210, src/bildbank.js) syncs both every minute. Only approved
// images are listed, and /bildbank/<id> answers 410 as soon as an approval is withdrawn, so a
// withdrawn image also disappears from pages that already use it.
//
// Demo entries (images from public/hero) are shown only on staging hosts and only while the
// real bank is empty. They are never approved for real, and /bildbank/exempel-* is a 410 on
// every other host.

export type BildbankUsage = { web: boolean; social: boolean; print: boolean }
export type BildbankUsageKey = keyof BildbankUsage

export type BildbankImage = {
  id: string
  name: string
  width: number | null
  height: number | null
  modified?: string
  usage: BildbankUsage
  photographer: string
  credit: boolean
  alt: string
  approvedBy?: string
  date?: string
  /** Staging example, not approved for real. */
  demo?: boolean
}

export type BildbankList = {
  syncedAt: string | null
  stale: boolean
  error: string | null
  folder: { id: string; name: string; url: string } | null
  sheet: { name: string; url: string; columns: string[] } | null
  counts: { files: number; rows: number; approved: number; notApproved: number }
  images: BildbankImage[]
  /** True when the images are staging examples. */
  demo?: boolean
}

export const USAGE_LABELS: Record<BildbankUsageKey, string> = {
  web: "Hemsida",
  social: "Sociala medier",
  print: "Tryck",
}

export const DEMO_LABEL = "Exempel, inte godkända på riktigt"

// The Sheet's columns, in the order of the template (/kunskapsbank/bildbank/mall.csv).
export const SHEET_COLUMNS: { name: string; hint: string }[] = [
  { name: "Fil", hint: "Filens namn i mappen, till exempel lag-f14-2026.jpg" },
  { name: "Godkänd", hint: "ja eller nej. Bara ja publiceras." },
  { name: "Hemsida", hint: "ja om bilden får användas på hemsidan" },
  { name: "Sociala medier", hint: "ja om bilden får användas i sociala medier" },
  { name: "Tryck", hint: "ja om bilden får användas i tryck, till exempel affischer" },
  { name: "Fotograf", hint: "Fotografens namn" },
  { name: "Ange fotograf", hint: "ja om fotografen ska anges där bilden används" },
  { name: "Barn går att känna igen", hint: "ja eller nej. Måste fyllas i." },
  { name: "Samtycke finns", hint: "ja om vårdnadshavare har gett samtycke. Krävs när barn går att känna igen." },
  { name: "Godkänd av", hint: "Vem i föreningen som godkände" },
  { name: "Datum", hint: "När bilden godkändes" },
  { name: "Kommentar", hint: "Fritt, syns inte på hemsidan" },
  { name: "Alt-text", hint: "Frivillig. Kort beskrivning av bilden för skärmläsare." },
]

const EMPTY: BildbankList = {
  syncedAt: null,
  stale: true,
  error: "Bildbanken svarar inte just nu",
  folder: null,
  sheet: null,
  counts: { files: 0, rows: 0, approved: 0, notApproved: 0 },
  images: [],
}

const KB_API = process.env.KB_API_URL || "http://127.0.0.1:5210"

export const isBildbankId = (id: string) => /^[A-Za-z0-9_-]{10,100}$/.test(id)
export const isDemoId = (id: string) => /^exempel-[a-z0-9-]{1,60}$/.test(id)

/** The stable URL website pages use for an image. */
export const bildbankPath = (id: string) => `/bildbank/${encodeURIComponent(id)}`
export const bildbankSrc = (id: string, width?: number) => (width ? `${bildbankPath(id)}?w=${width}` : bildbankPath(id))

/** The bank's own catalogue thumbnail (any approved use, at most 480 px, under /kunskapsbank). */
export const bildbankPreviewSrc = (id: string) => `/kunskapsbank/bildbank/visa/${encodeURIComponent(id)}`

/** Upstream image URL on the hhf-kunskap service (server side only). */
export const bildbankUpstream = (id: string, width?: string | null, preview = false) => {
  const params = new URLSearchParams()
  if (width && /^\d{2,4}$/.test(width)) params.set("w", width)
  if (preview) params.set("preview", "1")
  const query = params.toString()
  return `${KB_API}/api/bildbank/${encodeURIComponent(id)}/image${query ? `?${query}` : ""}`
}

/** A Drive link for people with access to the club's Drive (not for demo ids). */
export const bildbankDriveUrl = (id: string) => (isDemoId(id) ? null : `https://drive.google.com/file/d/${encodeURIComponent(id)}/view`)

/** Staging hosts only (never localhost: production's own internal requests use it). */
export function isStagingHost(hostname: string | null | undefined): boolean {
  const host = String(hostname || "").split(":")[0].toLowerCase()
  return /(^|\.)staging\.harnosandshf\.se$|^(www|panel)-staging\.harnosandshf\.se$/.test(host)
}

// Staging examples from the site's own hero photos.
const DEMO: (Omit<BildbankImage, "id" | "demo" | "modified"> & { slug: string; file: string })[] = [
  { slug: "forsvar", file: "/hero/hhf-forsvar.webp", name: "hhf-forsvar.webp", width: 1737, height: 905, usage: { web: true, social: true, print: true }, photographer: "Exempelfotograf", credit: true, alt: "Försvarsspel i Öbacka SC" },
  { slug: "hopp", file: "/hero/hhf-hopp-bla.webp", name: "hhf-hopp-bla.webp", width: 1672, height: 941, usage: { web: true, social: false, print: false }, photographer: "", credit: false, alt: "Hoppskott mot mål" },
  { slug: "skott-hall", file: "/hero/hhf-skott-hall.webp", name: "hhf-skott-hall.webp", width: 1738, height: 905, usage: { web: true, social: true, print: false }, photographer: "Exempelfotograf", credit: true, alt: "Skott från niometer" },
  { slug: "p16-bred", file: "/hero/p16-skott-bred.webp", name: "p16-skott-bred.webp", width: 2400, height: 1350, usage: { web: false, social: true, print: false }, photographer: "Exempelfotograf", credit: false, alt: "P16 i anfall" },
  { slug: "f16", file: "/hero/f16-skott-tpleiner.webp", name: "f16-skott-tpleiner.webp", width: 2400, height: 1350, usage: { web: true, social: false, print: true }, photographer: "Exempelfotograf", credit: true, alt: "F16 skjuter" },
  { slug: "malvakt", file: "/hero/p16-skott-malvakt.webp", name: "p16-skott-malvakt.webp", width: 2400, height: 1350, usage: { web: false, social: false, print: true }, photographer: "", credit: false, alt: "Målvakten räddar" },
]

export const demoImages = (): BildbankImage[] =>
  DEMO.map((d) => ({ id: `exempel-${d.slug}`, name: d.name, width: d.width, height: d.height, usage: d.usage, photographer: d.photographer, credit: d.credit, alt: d.alt, demo: true }))

/** The public file behind a demo id and whether it is marked for the website, or null. */
export const demoFile = (id: string) => {
  const d = DEMO.find((x) => `exempel-${x.slug}` === id)
  return d ? { file: d.file, web: d.usage.web } : null
}

/** The approved list from hhf-kunskap (server side). Never throws. */
export async function getBildbank(): Promise<BildbankList> {
  try {
    const res = await fetch(`${KB_API}/api/bildbank`, { cache: "no-store", signal: AbortSignal.timeout(4000) })
    if (!res.ok) throw new Error(String(res.status))
    const body = (await res.json()) as BildbankList
    return { ...EMPTY, ...body, images: Array.isArray(body.images) ? body.images : [] }
  } catch {
    return EMPTY
  }
}

/** The list for a request host: staging gets the examples while the real bank is empty. */
export async function getBildbankFor(hostname: string | null | undefined): Promise<BildbankList> {
  const list = await getBildbank()
  if (list.images.length === 0 && isStagingHost(hostname)) return { ...list, images: demoImages(), demo: true }
  return list
}

/** What the browser may see (no approver names or dates). */
export const publicBildbankImage = (img: BildbankImage): BildbankImage => ({
  id: img.id,
  name: img.name,
  width: img.width,
  height: img.height,
  usage: img.usage,
  photographer: img.photographer,
  credit: img.credit,
  alt: img.alt,
  ...(img.demo ? { demo: true } : {}),
})

/** "Foto: Namn" when the photographer must be credited, else "". */
export const creditLine = (img: Pick<BildbankImage, "credit" | "photographer">) => (img.credit && img.photographer ? `Foto: ${img.photographer}` : "")

/** Client side: the list for the editor picker (same origin route). */
export async function fetchBildbankClient(): Promise<{ images: BildbankImage[]; demo: boolean; error: string | null }> {
  const res = await fetch("/bildbank/lista", { cache: "no-store" })
  if (!res.ok) throw new Error(String(res.status))
  return res.json()
}

/** The template CSV: header and one example row. */
export function templateCsv(): string {
  const cell = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)
  const example = ["lag-f14-2026.jpg", "ja", "ja", "ja", "nej", "Anna Andersson", "ja", "ja", "ja", "Jonas", "2026-12-09", "Lagbild F14, samtycke från alla vårdnadshavare", "F14 samlade efter match i Öbacka SC"]
  return `﻿${[SHEET_COLUMNS.map((c) => c.name), example].map((r) => r.map(cell).join(",")).join("\r\n")}\r\n`
}
