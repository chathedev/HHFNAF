import { promises as fs } from "fs"
import path from "path"
import { isPreviewHost, seasonStartYear, teamAgeClass } from "@/lib/kunskapsbank-data"

// Lagkassör lathund, systemguide for Digitala Lagkassan and the café checklist (Jonas 2026-12-10).
// Texts live in content/kunskapsbank/lagkassan.json and cafe.json. An item with "matte" is still to
// be checked with Matte (or the club) before publishing: outside the preview the pages 404 until
// the status is empty and no such marker is left, the same rule as the economy page.

const DIR = path.join(process.cwd(), "content", "kunskapsbank")

export type GuideStepRef = { id: string; label: string; page?: string }
export type LathundTask = { id: string; title: string; text: string; source?: string; matte?: string; contact?: string; step: GuideStepRef }
export type LagkassanContent = {
  status: string
  services: {
    title: string
    lead: string
    dlk: { id: string; title: string; text: string; href: string; label: string }
    laget: { id: string; title: string; text: string; placeholder: string; external: { label: string; href: string } }
    which: string
  }
  lathund: {
    title: string
    lead: string
    example: { eyebrow: string; title: string; intro: string; steps: string[]; href: string; label: string }
    phases: { id: string; title: string; tasks: LathundTask[] }[]
    privacy: string
  }
  guide: {
    title: string
    lead: string
    who: string
    approved: string
    vendor: { title: string; lead: string; links: { label: string; href: string; primary?: boolean }[]; placeholder: string }
    steps: { id: string; title: string; text: string; source?: string; matte?: string; contact?: string; go: { label: string; href: string } }[]
    example: { title: string; text: string; href: string; label: string }
  }
}
export type CafeContent = {
  status: string
  overview: { title: string; lead: string; source: string; items: { title: string; when: string; href?: string; text?: string; placeholder?: string }[] }
  cafe: {
    title: string
    lead: string
    who: string
    phases: { id: string; title: string; items: string[]; matte?: string }[]
    contact: { title: string; text: string; placeholder: string; fallback: { label: string; href: string } }
  }
}

export async function getLagkassan(): Promise<LagkassanContent> {
  return JSON.parse(await fs.readFile(path.join(DIR, "lagkassan.json"), "utf-8"))
}
export async function getCafe(): Promise<CafeContent> {
  return JSON.parse(await fs.readFile(path.join(DIR, "cafe.json"), "utf-8"))
}

const stillOpen = (content: object & { status: string }) => Boolean(content.status) || /"matte"\s*:/.test(JSON.stringify(content)) || /ska läggas in/i.test(JSON.stringify(content))

export const lagkassanPublishable = (c: LagkassanContent) => !stillOpen(c)
export const cafePublishable = (c: CafeContent) => !stillOpen(c)

// Whether the guide pages may be linked for this host (the preview always may).
export async function guidesVisible(host: string | null | undefined): Promise<{ lagkassan: boolean; cafe: boolean }> {
  if (isPreviewHost(host)) return { lagkassan: true, cafe: true }
  const [l, c] = await Promise.all([getLagkassan(), getCafe()])
  return { lagkassan: lagkassanPublishable(l), cafe: cafePublishable(c) }
}

// Café per team: the Livscykel row "Cafeansvar" marks school years 3 to 5 (ages 9 to 12), i.e.
// players born start-11 .. start-9 (born 2015 to 2017 in 2026-2027). No shift is assigned here.
export type TeamCafe = { years: number[]; href: string }
export const CAFE_BIRTH_AGES = [9, 10, 11] as const

export function teamCafe(team: { name: string; birthYears?: number[] }, season: string): TeamCafe | null {
  const start = seasonStartYear({ season })
  const own = (team.birthYears || []).filter((y) => Number.isFinite(y))
  const years = own.filter((y) => (CAFE_BIRTH_AGES as readonly number[]).includes(start - y)).sort()
  if (years.length) return { years, href: "/kunskapsbank/arbetsuppdrag/cafe" }
  if (!own.length) {
    const cls = teamAgeClass(team, start)
    if (cls !== null && (CAFE_BIRTH_AGES as readonly number[]).includes(cls)) return { years: [], href: "/kunskapsbank/arbetsuppdrag/cafe" }
  }
  return null
}
