import { promises as fs } from "fs"
import path from "path"
import documentsJson from "@/content/kunskapsbank/documents.json"

// Data for the knowledge base (/kunskapsbank, served on panel.harnosandshf.se):
// the handbook and the fee table live in content/kunskapsbank/, the club's Google Drive
// documents come from the hhf-kunskap service (127.0.0.1:5210, Drive folder "Webben").

export type KbLink = { label: string; href: string }
export type KbAge = { label: string; title: string; text?: string[]; note?: string; links?: KbLink[] }
export type KbTopic = { title: string; hint?: string; verified?: boolean; items?: string[]; text?: string[]; links?: KbLink[] }
export type KbBlock = {
  type: "text" | "ages" | "topics"
  eyebrow?: string
  title?: string
  sub?: string
  paragraphs?: string[]
  callout?: string
  bullets?: string[]
  links?: KbLink[]
  ages?: KbAge[]
  topics?: KbTopic[]
}
export type KbHandbook = Record<string, { blocks: KbBlock[] }>
export type KbFees = {
  season: string
  source: KbLink
  training: { group: string; fee: string }[]
  membership: string
  membershipWho: string
  license: string
  payment: string
  trainingWhy: string
  coaches: string
  grant: { text: string; rows: { group: string; amount: string }[]; teamPays: string; clubPays: string }
}
export type KbDoc = { id: string; name: string; folder: string; modified?: string; size?: number; draft?: boolean; kind: { label: string; inline?: boolean; exportPdf?: boolean } }

const DIR = path.join(process.cwd(), "content", "kunskapsbank")
const KB_API = process.env.KB_API_URL || "http://127.0.0.1:5210"

export async function getHandbook(): Promise<KbHandbook> {
  return JSON.parse(await fs.readFile(path.join(DIR, "handbook.json"), "utf-8"))
}

export async function getFees(): Promise<KbFees> {
  return JSON.parse(await fs.readFile(path.join(DIR, "fees.json"), "utf-8"))
}

export async function getDocs(): Promise<{ files: KbDoc[]; syncedAt: string | null }> {
  try {
    const res = await fetch(`${KB_API}/api/docs`, { cache: "no-store", signal: AbortSignal.timeout(4000) })
    if (!res.ok) throw new Error(String(res.status))
    return await res.json()
  } catch {
    return { files: [], syncedAt: null }
  }
}

export async function getDoc(id: string): Promise<{ file: KbDoc; html: string | null } | null> {
  if (!/^[A-Za-z0-9_-]{10,100}$/.test(id)) return null
  try {
    const res = await fetch(`${KB_API}/api/docs/${id}`, { cache: "no-store", signal: AbortSignal.timeout(4000) })
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}

// The file itself (PDF, Word, image, Slides as PDF), streamed by the kb service.
export function docFileUrl(id: string) {
  return `${KB_API}/dokument/${id}`
}

export const ROLES = {
  foraldrar: { label: "Föräldrar", short: "Föräldrar", lead: "Hur laget fungerar, vad som förväntas av föräldrar, avgifter och gemensamma insatser." },
  spelare: { label: "Spelare", short: "Spelare", lead: "Kom igång, träningar och matcher, utveckling och trygghet från U6 till A-lag." },
  ledare: { label: "Tränare och ledare", short: "Ledare", lead: "Introduktion, rutiner, lagets organisation, matcher och utbildning." },
} as const
export type RoleKey = keyof typeof ROLES

// A Google Docs link that is synced from Webben opens inside the knowledge base.
// ctx: who the page is for and whether it is the preview. Club documents (doc:<key> or a raw
// Google Docs link) are linked only when approved for that audience; in the preview their
// temporary test link is shown instead (status "test"); elsewhere they are left out (hidden).
export type KbLinkCtx = { audience: KbAudience; preview: boolean }
export type KbResolvedLink = { href: string; external: boolean; status?: "approved" | "internal" | "test"; hidden?: boolean }
export function resolveLink(href: string, docs: KbDoc[], ctx?: KbLinkCtx): KbResolvedLink {
  const audience = ctx ? ctx.audience : "alla"
  const preview = ctx ? ctx.preview : false
  if (href.startsWith("doc:")) {
    const doc = resolveDoc(href.slice(4), audience, docs, preview)
    if (!doc) return { href: "", external: false, hidden: true }
    return { href: doc.href, external: /^https?:\/\//i.test(doc.href), status: doc.status }
  }
  const id = (/docs\.google\.com\/(?:document|spreadsheets|presentation)\/d\/([A-Za-z0-9_-]{10,100})/.exec(href) || [])[1]
  if (id) {
    const synced = docs.find((d) => d.id === id)
    if (synced && docApprovedFor(synced, audience)) return { href: `/kunskapsbank/dokument/${id}`, external: false, status: "approved" }
    return preview ? { href, external: true, status: "test" } : { href: "", external: false, hidden: true }
  }
  if (href.startsWith("/")) return { href, external: false }
  return { href: /^https?:\/\//i.test(href) ? href : "#", external: /^https?:\/\//i.test(href) }
}

// ---------------------------------------------------------------------------------------------
// Ekonomi and per-age-group information (Jonas 2026-12-09). One shared source:
// content/kunskapsbank/ekonomi.json for the texts and fees.json for the amounts. An approved
// Google Sheet named "Ekonomi ..." or "Avgifter ..." in the Webben folder overrides the amounts,
// so a change there shows up on /kunskapsbank/ekonomi, /kunskapsbank/avgifter and every team
// page at once, without entering anything twice.
// ---------------------------------------------------------------------------------------------

export type KbNote = { text: string; verify?: boolean; href?: string; label?: string }
export type Ekonomi = {
  title: string
  season: string
  status: string
  lead: string
  family: { title: string; items: { title: string; text: string; verify?: boolean; fees?: boolean }[]; extraTitle: string; extra: KbNote[] }
  club: { title: string; items: string[] }
  grant: { title: string; intro: string; how: string; when: string; use: string; notUse: string; extraNote: string; extraVerify?: boolean }
  treasurer: { title: string; steps: { title: string; text: string; verify?: boolean }[] }
  example: { title: string; intro: string; players: number; group: string; rows: { what: string; amount: string; who: string; verify?: boolean }[]; outro: string; outroVerify?: boolean }
  groups: Record<string, { notes: KbNote[] }>
  license: { all: string; turning: string; older: string; amount: string; verify?: boolean }
}

export async function getEkonomi(): Promise<Ekonomi> {
  return JSON.parse(await fs.readFile(path.join(DIR, "ekonomi.json"), "utf-8"))
}

// The economy text may be shown outside the preview only when it is no longer a draft and every
// "Stäms av" item has been checked with ekonomiansvarig (status removed, no verify flags left).
export function ekonomiPublishable(ekonomi: Ekonomi): boolean {
  return !ekonomi.status && !/"\w*[vV]erify"\s*:\s*true/.test(JSON.stringify(ekonomi))
}

// Whether pages may show or link the economy page for this host (the preview always may).
export async function ekonomiVisible(host: string | null | undefined): Promise<boolean> {
  return isPreviewHost(host) || ekonomiPublishable(await getEkonomi())
}

// "{grant}" in the cup example: players × the grant for the example's group, from the live fees,
// so the example follows the Ekonomi sheet like everything else.
const kr = (n: number) => `${n.toLocaleString("sv-SE").replace(/\u00a0/g, " ")} kr`
export function exampleAmount(text: string, ekonomi: Ekonomi, fees: KbFees): string {
  if (!text.includes("{grant}")) return text
  const row = fees.grant.rows.find((r) => feeGroupKey(r.group) === feeGroupKey(ekonomi.example.group))
  const per = row ? Number(row.amount.replace(/[^\d]/g, "")) : NaN
  if (!Number.isFinite(per) || per <= 0) return text.replace("{grant}", "Enligt lagbidraget")
  const n = ekonomi.example.players
  return text.replace("{grant}", `${n} × ${kr(per)} = ${kr(n * per)}`)
}

const norm = (value: string) =>
  String(value || "")
    .toLowerCase()
    .normalize("NFC")
    .trim()

// Words that mean "not approved" in any folder of the path or in the file name.
// \b keeps "Testmatcher", "Bold", "Internationell" approved, while "Test", "Interna rutiner" and
// "(intern)" are not.
const UNAPPROVED = /arbetsmaterial|arbetsdokument|utkast|\bdraft\b|\bwip\b|\bintern(a|t)?\b|\barkiv|\btest(?!match)|preliminär|\bgammal|\bgamla\b|\bold\b|kopia av|copy of/i

// Audience words in a folder name. "Spelare och ledare" is for both; "Tränare" and
// "Ledarutbildning" count as ledare.
const AUDIENCE_WORDS: [RoleKey, RegExp][] = [
  ["foraldrar", /föräld|forald|vårdnad/i],
  ["spelare", /spelar/i],
  ["ledare", /ledar|ledare|tränar/i],
]

// Who a synced Webben document is approved for. Webben is the approved folder: a document there
// is for everyone, unless
// - a folder in its path or its name says draft, working material, internal, archive or test
//   (then for nobody), or
// - a folder names an audience (Föräldrar, Spelare, Ledare/Tränare): then only for those. With
//   several audience folders in the path the deepest one decides.
// doc.folder is the path below Webben ("Ledare / Rutiner"); "" is the root.
export type KbAudience = RoleKey | "alla"
export function docAudiences(doc: KbDoc): RoleKey[] | "alla" | null {
  // The document itself says it is a draft ("UTKAST ... Publicera inte"): the kb service flags it from its first lines.
  if (doc.draft) return null
  if (UNAPPROVED.test(doc.name)) return null
  const segments = String(doc.folder || "").split("/").map((x) => norm(x)).filter(Boolean)
  if (segments.some((seg) => UNAPPROVED.test(seg))) return null
  let scoped: RoleKey[] | "alla" = "alla"
  for (const seg of segments) {
    const hit = AUDIENCE_WORDS.filter(([, re]) => re.test(seg)).map(([k]) => k)
    if (hit.length) scoped = hit
  }
  return scoped
}
export function docApprovedFor(doc: KbDoc, audience: KbAudience | RoleKey[]): boolean {
  const scoped = docAudiences(doc)
  if (!scoped) return false
  if (scoped === "alla") return true
  if (audience === "alla") return false
  const wanted = Array.isArray(audience) ? audience : [audience]
  return wanted.every((a) => scoped.includes(a))
}

// Fees with the approved Drive sheet applied on top of fees.json.
export type KbFeesLive = KbFees & { fromDrive: { name: string; href: string; modified?: string } | null }

async function sheetRows(id: string): Promise<string[][] | null> {
  try {
    const res = await fetch(`${KB_API}/api/docs/${id}/rows`, { cache: "no-store", signal: AbortSignal.timeout(4000) })
    if (!res.ok) return null
    const body = (await res.json()) as { rows?: string[][] }
    return Array.isArray(body.rows) ? body.rows : null
  } catch {
    return null
  }
}

// Sheet format (long, one row per amount): Typ | Grupp | Belopp | Text
//   Träningsavgift | Födda 2013 | 1 300 kr |
//   Lagbidrag      | U14        | 1 800 kr |
//   Medlemsavgift  |            |          | 350 kr per aktiv, eller 500 kr per familj.
//   Laglicens      |            |          | Betalas av spelare från det år de fyller 15 ...
// Canonical key for a fee group, so "Födda 2013", "2013" and "födda 2013 " are the same row,
// and "U16 och äldre" and "U16 - Klisterverksamheten" the same grant group.
export function feeGroupKey(group: string): string {
  const g = norm(group).replace(/\u00a0/g, " ")
  const years = feeRowYears(group)
  if (years.length) return `y:${years[0]}${years.length > 1 ? `-${years[years.length - 1]}` : ""}`
  // "U7-U8" or "U9–10": the upper class, which is how grantGroupFor names the group (U8, U10).
  const u = /\bu\s?(\d{1,2})\b(?:\s*[-–]\s*u?\s?(\d{1,2})\b)?/.exec(g)
  if (u) return `u:${Number(u[2] || u[1])}`
  if (/a-?lag|senior/.test(g)) return "senior"
  return g.replace(/\s+/g, " ")
}

// The birth years a training row covers: "Födda 2013" is [2013], "Födda 2008–2009" [2008, 2009].
export function feeRowYears(group: string): number[] {
  const found = Array.from(String(group).matchAll(/\b(?:19|20)\d{2}\b/g)).map((m) => Number(m[0]))
  if (!found.length) return []
  const lo = Math.min(...found)
  const hi = Math.max(...found)
  if (found.length === 2 && /[-–]|till/.test(group) && hi - lo <= 6) return Array.from({ length: hi - lo + 1 }, (_, i) => lo + i)
  return Array.from(new Set(found)).sort()
}

export function applyFeeSheet(base: KbFees, rows: string[][]): KbFees | null {
  if (!rows.length) return null
  const clean = (v: unknown) => String(v ?? "").replace(/^\uFEFF/, "").replace(/\u00a0/g, " ").trim()
  // The header is the first row (of the first five) with Typ, Grupp and Belopp; a title row
  // above it is fine.
  const headAt = rows.slice(0, 5).findIndex((r) => {
    const h = r.map((c) => norm(clean(c)))
    return h.some((c) => c.startsWith("typ")) && h.some((c) => c.startsWith("grupp")) && h.some((c) => c.startsWith("belopp"))
  })
  if (headAt < 0) return null
  const head = rows[headAt].map((h) => norm(clean(h)))
  const col = (name: string) => head.findIndex((h) => h.startsWith(name))
  const iType = col("typ")
  const iGroup = col("grupp")
  const iAmount = col("belopp")
  const iText = col("text")
  const out: KbFees = JSON.parse(JSON.stringify(base))
  const training: { group: string; fee: string }[] = []
  const grant: { group: string; amount: string }[] = []
  for (const row of rows.slice(headAt + 1)) {
    const type = norm(clean(row[iType]))
    const group = clean(row[iGroup])
    const amount = clean(row[iAmount])
    const text = iText >= 0 ? clean(row[iText]) : ""
    if (!type) continue
    if (type.startsWith("träning") && group && amount) training.push({ group, fee: amount })
    else if (type.startsWith("lagbidrag") && group && amount) grant.push({ group, amount })
    else if (type.startsWith("medlem") && (text || amount)) out.membership = text || amount
    else if (type.startsWith("laglicens") && (text || amount)) out.license = text || amount
  }
  // Merge per group: a sheet row replaces the same group (keeping the table's own label), new
  // groups are added, and groups the sheet does not mention keep their amount from fees.json.
  const merge = <T extends { group: string }>(list: T[], updates: T[]) => {
    const merged = list.map((row) => {
      const u = updates.find((x) => feeGroupKey(x.group) === feeGroupKey(row.group))
      return u ? { ...u, group: row.group } : row
    })
    for (const u of updates) if (!merged.some((row) => feeGroupKey(row.group) === feeGroupKey(u.group))) merged.push(u)
    return merged
  }
  if (training.length) {
    // A sheet row for a range ("Födda 2008–2009") replaces the single-year rows it covers.
    const covered = new Set(training.filter((u) => feeRowYears(u.group).length > 1).flatMap((u) => feeRowYears(u.group)))
    const kept = out.training.filter((row) => {
      const ys = feeRowYears(row.group)
      return !(ys.length && ys.every((y) => covered.has(y)) && !training.some((u) => feeGroupKey(u.group) === feeGroupKey(row.group)))
    })
    out.training = merge(kept, training)
  }
  if (grant.length) out.grant.rows = merge(out.grant.rows, grant)
  return training.length || grant.length || out.membership !== base.membership || out.license !== base.license ? out : null
}

export async function getFeesLive(docs?: KbDoc[]): Promise<KbFeesLive> {
  const base = await getFees()
  const list = docs ?? (await getDocs()).files
  // A Google Sheet (kind "TAB" in hhf-kunskap). An uploaded CSV or Excel file must be opened as
  // a Google Sheet first (Drive: Öppna med Google Kalkylark, then Arkiv, Spara som Google Kalkylark).
  // Newest first; a sheet without the Typ, Grupp, Belopp header (a budget, say) is skipped.
  const sheets = list
    .filter((d) => /^(ekonomi|avgifter)(?=$|[\s\d_–-])/i.test(d.name.trim()) && d.kind.label === "TAB" && docApprovedFor(d, "alla"))
    .sort((a, b) => String(b.modified || "").localeCompare(String(a.modified || "")))
    .slice(0, 3)
  for (const sheet of sheets) {
    const rows = await sheetRows(sheet.id)
    const merged = rows ? applyFeeSheet(base, rows) : null
    if (merged) return { ...merged, fromDrive: { name: sheet.name, href: `/kunskapsbank/dokument/${sheet.id}`, modified: sheet.modified } }
  }
  return { ...base, fromDrive: null }
}

export function seasonStartYear(fees: Pick<KbFees, "season">): number {
  const year = Number((/(\d{4})/.exec(fees.season) || [])[1])
  return Number.isFinite(year) && year > 2000 ? year : new Date().getFullYear()
}

// Age group for a team: youth teams from their birth years (U14 = born 2012 and 2013 in the
// 2026-2027 season), otherwise from the class in the name ("P14", "F12", "U16"). Seniors: null.
export function teamAgeClass(team: { name: string; birthYears?: number[] }, startYear: number): number | null {
  const years = (team.birthYears || []).filter((y) => Number.isFinite(y))
  if (years.length) return startYear - Math.min(...years)
  const m = /\b(?:[PFU])\s?(\d{1,2})\b/i.exec(team.name)
  return m ? Number(m[1]) : null
}

export function grantGroupFor(ageClass: number | null): string | null {
  if (ageClass === null) return null
  if (ageClass <= 8) return "U8"
  if (ageClass <= 10) return "U10"
  if (ageClass <= 12) return "U12"
  if (ageClass <= 14) return "U14"
  // The top group in the fee model is "U16 - Klisterverksamheten"; whether juniors above 16 get
  // it is checked with ekonomiansvarig (TeamEconomy grants[].verify).
  return "U16"
}

export type TeamEconomy = {
  group: string | null // age bracket for the notes: "U12", "U14" or "U16" (null otherwise)
  season: string
  training: { group: string; fee: string }[]
  grants: { group: string; amount: string; years: number[]; verify?: boolean }[] // per grant group the team spans
  licenseNotes: KbNote[] // who in the team pays the licence, from ekonomi.json license
  membership: string
  clubPays: string[]
  notes: KbNote[]
  fromDrive: KbFeesLive["fromDrive"]
}

const SENIOR_TEAM = /a-?lag|herr|dam|senior|utv/i

// The team's own amounts and terms. Null for groups without an age (Handbollsfritids,
// Teknikskola): no fee row or grant applies to them as such, so no card is shown.
export function teamEconomy(team: { id?: string; name: string; birthYears?: number[] }, fees: KbFeesLive, ekonomi: Ekonomi): TeamEconomy | null {
  const start = seasonStartYear(fees)
  const ageClass = teamAgeClass(team, start)
  const own = (team.birthYears || []).filter((y) => Number.isFinite(y))
  // Junior teams without birth years in laget.se (F19, P19): the class spans three years.
  const years = own.length ? own : ageClass !== null && ageClass >= 15 ? [start - ageClass, start - ageClass + 1, start - ageClass + 2] : []
  const seniorName = SENIOR_TEAM.test(`${team.name} ${team.id || ""}`)
  const senior = !years.length && seniorName
  if (!years.length && !senior) return null
  const seniorRows = fees.training.filter((row) => feeGroupKey(row.group) === "senior")
  // A junior team that also has seniors (F19/P19 "senior" on laget.se) shows the A-lag fee too.
  const training = senior
    ? seniorRows
    : fees.training
        .filter((row) => feeRowYears(row.group).some((y) => years.includes(y)))
        .sort((a, b) => feeRowYears(a.group)[0] - feeRowYears(b.group)[0])
        .concat(seniorName ? seniorRows : [])
  // Grant per player follows each player's age, so a team with two birth years can span two
  // grant groups (P13: born 2013 in U14, born 2014 in U12).
  const grants: TeamEconomy["grants"] = []
  const juniorVerify = Boolean((ekonomi.grant as { juniorVerify?: boolean }).juniorVerify)
  for (const y of [...years].sort()) {
    const age = start - y
    const g = grantGroupFor(age)
    const row = g ? fees.grant.rows.find((r) => feeGroupKey(r.group) === feeGroupKey(g)) : undefined
    if (!row) continue
    const existing = grants.find((x) => x.group === row.group)
    if (existing) {
      existing.years.push(y)
      if (age > 16 && juniorVerify) existing.verify = true
    } else grants.push({ group: row.group, amount: row.amount, years: [y], ...(age > 16 && juniorVerify ? { verify: true } : {}) })
  }
  // Laglicens "betalas av spelare från det år de fyller 15" (Avgifter 2026-27): born start-15
  // pay from start, born start-14 from start+1, older players already pay.
  const L = ekonomi.license
  const turning = years.filter((y) => y === start - 15 || y === start - 14).sort()
  const older = years.filter((y) => y < start - 15)
  const licenseNotes: KbNote[] = []
  if (senior || (years.length && older.length === years.length)) licenseNotes.push({ text: L.all, verify: L.verify })
  else if (turning.length) {
    const list = turning.map((y) => `födda ${y} från ${y + 15}`).join(", ")
    licenseNotes.push({ text: `${L.turning.replace("{list}", list)}${older.length ? ` ${L.older}` : ""}`, verify: L.verify })
  }
  if (licenseNotes.length) licenseNotes.push({ text: L.amount, verify: L.verify })
  // Notes per bracket: the oldest players decide (P13 with born 2013 follows U14).
  const bracket = ageClass === null || senior ? null : ageClass >= 11 && ageClass <= 12 ? "U12" : ageClass >= 13 && ageClass <= 14 ? "U14" : ageClass >= 15 && ageClass <= 16 ? "U16" : null
  return {
    group: bracket,
    season: fees.season,
    training,
    grants,
    licenseNotes,
    membership: fees.membership,
    clubPays: ekonomi.club.items,
    notes: (bracket && ekonomi.groups[bracket] && ekonomi.groups[bracket].notes) || [],
    fromDrive: fees.fromDrive,
  }
}

// ---- Documents: only approved versions are linked -------------------------------------------


export type KbDocRef = { key: string; title: string; audiences: KbAudience[]; match?: string[]; testHref?: string; internal?: string }
export type KbResolvedDoc = { key: string; title: string; href: string; status: "approved" | "internal" | "test" }
export const KB_DOCUMENTS = (documentsJson as { documents: KbDocRef[] }).documents
export const KB_EXTERNAL = (documentsJson as { external: { title: string; href: string }[] }).external

// A registered document for an audience: the approved Webben version when there is one, our own
// page for internal entries, the temporary test link only in the preview, otherwise nothing.
// audience: the readers of the page that shows the link. "alla" (a page for everyone) only gets
// documents meant for everyone; a list (the economy page for föräldrar and ledare) needs a
// document meant for every reader in it.
export function resolveDoc(key: string, audience: KbAudience | RoleKey[], docs: KbDoc[], preview: boolean): KbResolvedDoc | null {
  const ref = KB_DOCUMENTS.find((d) => d.key === key)
  if (!ref) return null
  const readers: KbAudience[] = Array.isArray(audience) ? audience : [audience]
  if (!ref.audiences.includes("alla") && !readers.every((r) => r !== "alla" && ref.audiences.includes(r))) return null
  const words = (ref.match || []).map(norm)
  const approved = words.length
    ? docs
        .filter((d) => words.some((w) => norm(d.name).includes(w)) && docApprovedFor(d, audience))
        .sort((a, b) => String(b.modified || "").localeCompare(String(a.modified || "")))[0]
    : undefined
  if (approved) return { key, title: ref.title, href: `/kunskapsbank/dokument/${approved.id}`, status: "approved" }
  if (ref.internal) return { key, title: ref.title, href: ref.internal, status: "internal" }
  if (preview && ref.testHref) return { key, title: ref.title, href: ref.testHref, status: "test" }
  return null
}

// The preview (staging names, share links, local checks) may show temporary test links.
export function isPreviewHost(hostname: string | null | undefined): boolean {
  const host = String(hostname || "").split(":")[0].toLowerCase()
  return /(^|\.)staging\.harnosandshf\.se$|^(www|panel)-staging\.harnosandshf\.se$/.test(host) || host === "localhost" || host === "127.0.0.1" || host.startsWith("10.44.")
}
