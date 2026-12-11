import { promises as fs } from "fs"
import path from "path"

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
export type KbDoc = { id: string; name: string; folder: string; modified?: string; size?: number; kind: { label: string; inline?: boolean; exportPdf?: boolean } }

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
export function resolveLink(href: string, docs: KbDoc[]): { href: string; external: boolean } {
  const id = (/docs\.google\.com\/(?:document|spreadsheets|presentation)\/d\/([A-Za-z0-9_-]{10,100})/.exec(href) || [])[1]
  if (id && docs.some((d) => d.id === id)) return { href: `/kunskapsbank/dokument/${id}`, external: false }
  return { href: /^https?:\/\//i.test(href) ? href : "#", external: true }
}
