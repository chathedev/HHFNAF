"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { apiFetch } from "@/lib/api-client"
import type { NormalizedMatch } from "@/lib/use-match-data"

// Every game in Öbacka SC (A- and B-hallen), not just HHF's own: other clubs' sammandrag,
// series games and cup days. Comes from the API's hall schedule (Profixio team pages), which
// refreshes every 5 minutes on days the hall is in use. HHF's own games take their live
// score and status from the match page data and open the regular match popup.

export type HallGame = {
  matchId: number
  leagueId: number
  date: string
  time: string
  homeTeam: string
  awayTeam: string
  venue: string
  hall: "A" | "B"
  hhf: boolean
  series?: string
  result: string | null
  // true while Profixio shows a running score (not final yet)
  live?: boolean
  detailUrl: string
}

const DAYS_AHEAD = 90
const POLL_MS = 60_000
const POLL_MATCHDAY_MS = 20_000

function stockholmDate(offsetDays = 0): string {
  const d = new Date(Date.now() + offsetDays * 86_400_000)
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm", year: "numeric", month: "2-digit", day: "2-digit" }).format(d)
}

function dayLabel(date: string, today: string): string {
  if (date === today) return "Idag"
  if (date === stockholmDate(1)) return "Imorgon"
  if (date === stockholmDate(-1)) return "Igår"
  const d = new Date(`${date}T12:00:00`)
  return new Intl.DateTimeFormat("sv-SE", { weekday: "long", day: "numeric", month: "long" }).format(d)
}

function seriesLabel(series?: string): string {
  // "Flickor - F12 Norr" -> "F12 Norr"
  return String(series || "").replace(/^[^-]+-\s*/, "").trim()
}

export function useHallSchedule(active = true) {
  const [games, setGames] = useState<HallGame[] | null>(null)
  const [error, setError] = useState(false)
  const gamesRef = useRef<HallGame[] | null>(null)
  const activeRef = useRef(active)
  activeRef.current = active

  useEffect(() => {
    let alive = true
    let timer: number | undefined
    // Only the newest load schedules the next one, so an early refetch never starts a second chain.
    let generation = 0
    const load = async () => {
      const mine = ++generation
      try {
        const res = await apiFetch(`/matcher/hall?from=${stockholmDate(-1)}&to=${stockholmDate(DAYS_AHEAD)}`, {
          cache: "no-store",
          headers: { Accept: "application/json" },
        })
        if (!res.ok) throw new Error(String(res.status))
        const body = await res.json()
        if (!alive || mine !== generation) return
        const list: HallGame[] = Array.isArray(body?.matches) ? body.matches : []
        gamesRef.current = list
        setGames(list)
        setError(false)
      } catch {
        if (alive && !gamesRef.current) setError(true)
      } finally {
        if (!alive || mine !== generation) return
        const today = stockholmDate()
        const matchDay = (gamesRef.current || []).some((g) => g.date === today)
        // Fast polling only while someone is looking at the Öbacka tab on a match day.
        timer = window.setTimeout(() => void load(), document.hidden ? POLL_MS * 3 : matchDay && activeRef.current ? POLL_MATCHDAY_MS : POLL_MS)
      }
    }
    // Coming back to the page (or switching to the Öbacka tab) fetches at once instead of
    // waiting out a slow timer.
    const now = () => {
      if (document.hidden || !alive) return
      if (timer) window.clearTimeout(timer)
      load()
    }
    load()
    document.addEventListener("visibilitychange", now)
    window.addEventListener("hhf-hall-refresh", now)
    return () => {
      alive = false
      if (timer) window.clearTimeout(timer)
      document.removeEventListener("visibilitychange", now)
      window.removeEventListener("hhf-hall-refresh", now)
    }
  }, [])

  // Switching to the tab on a match day: fetch now so the 20 s cadence starts right away.
  useEffect(() => {
    if (active) window.dispatchEvent(new Event("hhf-hall-refresh"))
  }, [active])

  return { games, error }
}

function profixioIdOf(match: NormalizedMatch): string | null {
  const m = String(match.infoUrl || "").match(/\/match\/(\d+)/)
  return m ? m[1] : null
}

// Profixio game id -> HHF's own match. The first copy wins: the live list comes before the
// archive in the page's match list, and the popup uses that same first copy.
export function buildOwnMatchIndex(matches: NormalizedMatch[]): Map<string, NormalizedMatch> {
  const map = new Map<string, NormalizedMatch>()
  for (const m of matches) {
    const id = profixioIdOf(m)
    if (id && !map.has(id)) map.set(id, m)
  }
  return map
}

export function HallSchedule({
  games,
  error,
  ownById,
  keep,
  filterNote,
  onOpen,
}: {
  games: HallGame[] | null
  error: boolean
  ownById: Map<string, NormalizedMatch>
  // the page's team filter and search, applied the same way as on the other tabs
  keep: (game: HallGame, own: NormalizedMatch | null) => boolean
  filterNote: string | null
  onOpen: (match: NormalizedMatch) => void
}) {
  const [hall, setHall] = useState<"alla" | "A" | "B">("alla")
  const today = stockholmDate()

  const days = useMemo(() => {
    const list = (games || [])
      .filter((g) => (hall === "alla" ? true : g.hall === hall))
      .filter((g) => keep(g, g.hhf ? ownById.get(String(g.matchId)) ?? null : null))
      .sort((a, b) => `${a.date} ${a.time} ${a.hall}`.localeCompare(`${b.date} ${b.time} ${b.hall}`))
    const byDay = new Map<string, HallGame[]>()
    for (const g of list) {
      if (!byDay.has(g.date)) byDay.set(g.date, [])
      byDay.get(g.date)!.push(g)
    }
    return Array.from(byDay.entries())
  }, [games, hall, keep, ownById])

  const total = days.reduce((n, [, list]) => n + list.length, 0)

  if (!games && !error) {
    return (
      <div className="divide-y divide-slate-100 border border-slate-200" aria-label="Hämtar hallschemat" role="status">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex animate-pulse gap-4 px-4 py-4">
            <div className="h-5 w-12 bg-slate-100" />
            <div className="h-4 flex-1 bg-slate-100" />
          </div>
        ))}
      </div>
    )
  }

  return (
    <section>
      <div className="mb-3 flex items-center gap-3">
        <h2 className="text-[11px] font-semibold uppercase tracking-widest text-slate-500">I Öbacka framöver</h2>
        <span className="text-[11px] font-semibold tabular-nums text-slate-400">{total}</span>
        <div className="h-px flex-1 bg-slate-200" />
        <div className="flex shrink-0 border border-slate-200" role="group" aria-label="Välj hall">
          {(["alla", "A", "B"] as const).map((h) => (
            <button
              key={h}
              type="button"
              onClick={() => setHall(h)}
              aria-pressed={hall === h}
              className={`px-2.5 py-1 text-[11px] font-semibold transition ${hall === h ? "bg-slate-950 text-white" : "bg-white text-slate-600 hover:bg-slate-50"}`}
            >
              {h === "alla" ? "Båda" : `${h}-hall`}
            </button>
          ))}
        </div>
      </div>
      <p className="mb-5 text-sm text-slate-500">
        Matcherna i Öbacka SC i serierna och sammandragen där HHF är med, även andra föreningars. Våra egna är markerade och öppnar matchen live.
      </p>

      {error && !games && (
        <div className="border border-slate-200 px-6 py-10 text-center text-sm text-slate-500">Hallschemat kunde inte hämtas just nu. Vi försöker igen automatiskt.</div>
      )}

      {games && total === 0 && (
        <div className="border border-slate-200 px-6 py-10 text-center text-sm text-slate-500">
          {filterNote ? `Inga matcher i Öbacka för ${filterNote}.` : "Inga inplanerade matcher i Öbacka just nu."}
        </div>
      )}

      <div className="space-y-5">
        {days.map(([date, list]) => {
          const ownCount = list.filter((g) => g.hhf).length
          return (
            <div key={date}>
              <p className="mb-1.5 flex items-baseline gap-2 text-xs font-semibold text-slate-900">
                <span className="first-letter:uppercase">{dayLabel(date, today)}</span>
                <span className="font-normal text-slate-400">
                  {list.length} {list.length === 1 ? "match" : "matcher"}
                  {ownCount > 0 && `, ${ownCount} med HHF`}
                </span>
              </p>
              <div className="divide-y divide-slate-100 border border-slate-200">
                {list.map((g) => (
                  <HallRow key={g.matchId} game={g} own={g.hhf ? ownById.get(String(g.matchId)) ?? null : null} onOpen={onOpen} />
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}

function HallRow({ game, own, onOpen }: { game: HallGame; own: NormalizedMatch | null; onOpen: (m: NormalizedMatch) => void }) {
  const status = own?.matchStatus === "halftime" ? "live" : own?.matchStatus
  const live = own ? status === "live" : Boolean(game.live)
  const ownResult = own && status !== "upcoming" && own.result && !/inte publicerat/i.test(own.result) ? own.result : null
  const result = ownResult || game.result
  const isOurs = (name: string) => /h(ä|a)rn(ö|o)sands?\s*(hf|handboll)/i.test(name)

  const body = (
    <div className="flex items-center gap-3 px-3 py-3 sm:gap-5 sm:px-5">
      <div className="w-14 shrink-0 sm:w-16">
        {live ? (
          <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-rose-600">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-rose-500" aria-hidden />
            Live
          </p>
        ) : (
          <p className="text-[15px] font-bold leading-6 tabular-nums text-slate-950">{game.time || "–"}</p>
        )}
        <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">{game.hall}-hall</p>
      </div>
      <div className="min-w-0 flex-1">
        <p className={`truncate text-[15px] leading-6 ${isOurs(game.homeTeam) ? "font-semibold text-slate-950" : "text-slate-700"}`}>{game.homeTeam}</p>
        <p className={`truncate text-[15px] leading-6 ${isOurs(game.awayTeam) ? "font-semibold text-slate-950" : "text-slate-700"}`}>{game.awayTeam}</p>
        {seriesLabel(game.series) && <p className="mt-0.5 truncate text-xs text-slate-400">{seriesLabel(game.series)}</p>}
      </div>
      <div className="shrink-0 text-right">
        {result ? (
          <p className={`text-[15px] font-bold tabular-nums ${live ? "text-rose-600" : "text-slate-950"}`} title={live ? "Ställning just nu" : "Slutresultat"}>
            {result.replace("-", "–")}
          </p>
        ) : null}
        {game.hhf && <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-700">HHF</p>}
      </div>
    </div>
  )

  if (own) {
    return (
      <button
        type="button"
        onClick={() => onOpen(own)}
        className="relative block w-full bg-emerald-50/40 text-left transition-colors hover:bg-emerald-50"
        aria-label={`Öppna ${game.homeTeam} mot ${game.awayTeam}`}
      >
        <span className={`absolute inset-y-0 left-0 w-0.5 ${live ? "bg-rose-500" : "bg-emerald-600"}`} aria-hidden />
        {body}
      </button>
    )
  }
  return (
    <a
      href={game.detailUrl}
      target="_blank"
      rel="noopener noreferrer"
      className={`relative block transition-colors hover:bg-slate-50 ${game.hhf ? "bg-emerald-50/40" : "bg-white"}`}
      aria-label={`${game.homeTeam} mot ${game.awayTeam} på Profixio`}
    >
      {game.hhf && <span className="absolute inset-y-0 left-0 w-0.5 bg-emerald-600" aria-hidden />}
      {body}
    </a>
  )
}
