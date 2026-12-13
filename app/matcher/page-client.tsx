"use client"

import { withSealed } from "@/components/sealed"
import { PageSkeletonMain } from "@/components/page-skeleton"
import { apiFetch } from "@/lib/api-client"
import { useMemo, useState, useEffect, useCallback, useRef, type ReactNode } from "react"
import Link from "@/components/quiet-link"

import { getSimplifiedMatchStatus } from "@/lib/match-card-utils"
import { getMatchEndTime, useMatchData, forceMatchDataPoll, type NormalizedMatch } from "@/lib/use-match-data"
import { MatchCard } from "@/components/matcher/match-card"
import { SearchField } from "@/components/ui/search-field"
import { HallSchedule, buildOwnMatchIndex, useHallSchedule, type HallGame } from "@/components/matcher/hall-schedule"
import { SelectMenu } from "@/components/ui/select-menu"
import { useRestoreOpenMatch } from "@/components/build-refresh"
import { MatchFeedModal, type MatchClockState, type MatchFeedEvent, type MatchPenalty } from "@/components/match-feed-modal"
import { normalizeMatchKey } from "@/lib/matches"
import { extendTeamDisplayName, createTeamMatchKeySet, seasonalTeamLabel, teamClassKey } from "@/lib/team-display"
import { compareMatchesByDateAscStable, compareMatchesByDateDescStable } from "@/lib/match-sort"
import { resolvePreferredTimeline } from "@/lib/match-timeline"
import type { EnhancedMatchData } from "@/lib/use-match-data"

type MatchTopScorer = {
  team: string
  player: string
  playerNumber?: string
  goals: number
  goalTimes?: string[]
  sevenMeterGoals?: number
}

type StatusFilter = "current" | "live" | "upcoming" | "finished" | "hall"

const getMatchStatus = (match: NormalizedMatch): StatusFilter => {
  const simplifiedStatus = getSimplifiedMatchStatus(match)
  if (simplifiedStatus === "live") return "live"
  if (simplifiedStatus === "finished") return "finished"
  return "upcoming"
}

const TEAM_OPTION_VALUES = [
  "Dam/utv",
  "A-lag Herrar",
  "Fritids-Teknikskola",
  "F19-Senior",
  "F18",
  "F16 (2009)",
  "F15 (2010)",
  "F14 (2011)",
  "F13 (2012)",
  "F12 (2013)",
  "F11 (2014)",
  "F10 (2015)",
  "F9 (2016)",
  "F8 (2017)",
  "F7 (2018)",
  "F6 (2019)",
  "P19",
  "P18",
  "P16 (2009/2010)",
  "P14 (2011)",
  "P13 (2012)",
  "P12 (2013/2014)",
  "P10 (2015)",
  "P9 (2016)",
  "P8 (2017)",
  "P7 (2018)",
] as const

const buildTeamKeys = (...values: string[]) => {
  const set = createTeamMatchKeySet(...values)
  values.forEach((value) => {
    // Match youth teams on their class ("p16"), not the birth years in the label, which
    // change every season.
    const classKey = teamClassKey(value)
    if (classKey) set.add(classKey)
    const extended = extendTeamDisplayName(value)
    if (extended && extended !== value) {
      createTeamMatchKeySet(extended).forEach((key) => set.add(key))
    }
  })
  return set
}

const TEAM_MATCH_KEY_MAP: Record<string, Set<string>> = {
  "Dam/utv": buildTeamKeys("Dam/utv", "Dam", "A-lag Dam", "Dam-utv"),
  "A-lag Herrar": buildTeamKeys("A-lag Herrar", "Herr", "Herr-utv"),
}

TEAM_OPTION_VALUES.forEach((value) => {
  if (!TEAM_MATCH_KEY_MAP[value]) {
    TEAM_MATCH_KEY_MAP[value] = buildTeamKeys(value)
  }
})

// Labels carry the current season's birth years, so they are built at render time rather
// than once at module load (a long-running server process would keep last season's years).
const buildTeamOptions = () =>
  TEAM_OPTION_VALUES.map((value) => ({
    value,
    label: teamClassKey(value) ? seasonalTeamLabel(value) : extendTeamDisplayName(value),
  }))

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: "current", label: "Översikt" },
  { value: "live", label: "Live" },
  { value: "upcoming", label: "Kommande" },
  { value: "finished", label: "Resultat" },
  { value: "hall", label: "Öbacka" },
]

const FINISHED_PAGE_SIZE = 12


const DAY_LABEL_FORMATTER = new Intl.DateTimeFormat("sv-SE", {
  weekday: "long",
  day: "numeric",
  month: "long",
})

type DayGroup = { key: string; label: string; matches: NormalizedMatch[] }

// ---- search: team, opponent, series, venue, result and the date in many spellings ----
const SV_MONTHS = ["januari", "februari", "mars", "april", "maj", "juni", "juli", "augusti", "september", "oktober", "november", "december"]
const SV_DAYS = ["söndag", "måndag", "tisdag", "onsdag", "torsdag", "fredag", "lördag"]
// lower case, no accents (ö = o), one kind of dash: "Öbacka 31–27" finds "obacka 31-27"
const normSearch = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[–—]/g, "-")

const matchSearchText = (match: NormalizedMatch) => {
  const parts = [match.homeTeam, match.awayTeam, match.opponent, match.teamType, match.series, match.venue, match.result, match.displayDate, match.time]
  const d = match.date instanceof Date ? match.date : new Date(match.date as unknown as string)
  if (!Number.isNaN(d.getTime())) {
    const day = d.getDate()
    const month = d.getMonth() + 1
    const pad = (n: number) => String(n).padStart(2, "0")
    parts.push(
      `${day} ${SV_MONTHS[d.getMonth()]}`,
      SV_DAYS[d.getDay()],
      `${d.getFullYear()}-${pad(month)}-${pad(day)}`,
      `${day}/${month}`,
      `${day}.${month}`,
      `${pad(day)}/${pad(month)}`,
      String(d.getFullYear()),
    )
  }
  return normSearch(parts.filter(Boolean).join(" | "))
}

const hallSearchText = (game: HallGame) => {
  const parts = [game.homeTeam, game.awayTeam, game.series, game.venue, `${game.hall}-hall`, game.result, game.time, game.date]
  const d = new Date(`${game.date}T12:00:00`)
  if (!Number.isNaN(d.getTime())) {
    const day = d.getDate()
    const month = d.getMonth() + 1
    const pad = (n: number) => String(n).padStart(2, "0")
    parts.push(`${day} ${SV_MONTHS[d.getMonth()]}`, SV_DAYS[d.getDay()], `${day}/${month}`, `${day}.${month}`, `${pad(day)}/${pad(month)}`, String(d.getFullYear()))
  }
  return normSearch(parts.filter(Boolean).join(" | "))
}

// every word of the query must be found somewhere in the match
const matchesQuery = (text: string, query: string) => {
  const words = normSearch(query).split(/\s+/).filter(Boolean)
  return words.every((word) => text.includes(word))
}

const SEARCH_PAGE_SIZE = 60

const groupMatchesByDay = (matches: NormalizedMatch[]): DayGroup[] => {
  const groups: DayGroup[] = []
  let current: DayGroup | null = null
  for (const match of matches) {
    const date = match.date
    const valid = date instanceof Date && !Number.isNaN(date.getTime())
    const key = valid ? `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}` : "unknown"
    if (!current || current.key !== key) {
      current = {
        key,
        label: valid ? DAY_LABEL_FORMATTER.format(date) : match.displayDate || "Datum meddelas senare",
        matches: [],
      }
      groups.push(current)
    }
    current.matches.push(match)
  }
  return groups
}

const mapTimelineEvent = (event: any): MatchFeedEvent => ({
  time: event?.time ?? "",
  type:
    event?.type ??
    event?.eventType ??
    event?.payload?.type ??
    event?.payload?.eventType ??
    event?.payload?.eventTypeName ??
    "Händelse",
  team: event?.team ?? event?.payload?.team,
  player: event?.player ?? event?.payload?.player,
  playerNumber: event?.playerNumber ?? event?.payload?.playerNumber,
  description:
    event?.payload?.description?.toString().trim() ||
    event?.description?.toString().trim() ||
    event?.payload?.eventText?.toString().trim() ||
    event?.type?.toString().trim() ||
    "Händelse",
  homeScore: typeof event?.homeScore === "number" ? event.homeScore : undefined,
  awayScore: typeof event?.awayScore === "number" ? event.awayScore : undefined,
  period: typeof event?.period === "number" ? event.period : undefined,
  score: event?.score,
  eventId: event?.eventId ?? event?.eventIndex,
  eventTypeId: typeof event?.eventTypeId === "number" ? event.eventTypeId : undefined,
  payload: event?.payload,
})

const extractTopScorers = (payload: any): MatchTopScorer[] => {
  const source = payload?.match?.playerStats?.topScorers ?? payload?.playerStats?.topScorers
  if (!Array.isArray(source)) {
    return []
  }
  return source
    .filter((scorer) => scorer?.name && Number.isFinite(Number(scorer?.goals)))
    .map((scorer) => ({
      team: scorer?.teamName ?? scorer?.team ?? "Okänt lag",
      player: String(scorer?.name),
      playerNumber: scorer?.number ? String(scorer.number) : undefined,
      goals: Number(scorer?.goals) || 0,
      goalTimes: Array.isArray(scorer?.goalTimes)
        ? scorer.goalTimes.filter((t: unknown) => typeof t === "string" && t.trim().length > 0)
        : undefined,
      sevenMeterGoals: Number.isFinite(Number(scorer?.sevenMeterGoals))
        ? Number(scorer.sevenMeterGoals)
        : undefined,
    }))
}

const dedupeTimelineEvents = (events: MatchFeedEvent[]) => {
  const seen = new Set<string>()
  return events.filter((event) => {
    const key =
      event.eventId !== undefined
        ? `id:${event.eventId}`
        : `${event.time}|${event.type}|${event.description}|${event.homeScore ?? ""}-${event.awayScore ?? ""}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

function todayStockholm(): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date())
}

function hallDayPhrase(date: string): string {
  if (date === todayStockholm()) return "idag"
  const d = new Date(`${date}T12:00:00`)
  return new Intl.DateTimeFormat("sv-SE", { weekday: "long", day: "numeric", month: "long" }).format(d).replace(/^/, "på ")
}

function SectionHeader({
  label,
  count,
  live = false,
  children,
}: {
  label: string
  count?: number
  live?: boolean
  children?: ReactNode
}) {
  return (
    <div className="mb-3 flex items-center gap-3">
      {live && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-rose-500" aria-hidden />}
      <h2 className={`text-[11px] font-semibold uppercase tracking-widest ${live ? "text-slate-950" : "text-slate-500"}`}>{label}</h2>
      {typeof count === "number" && <span className="text-[11px] font-semibold tabular-nums text-slate-400">{count}</span>}
      <div className="h-px flex-1 bg-slate-200" />
      {children}
    </div>
  )
}

function DayGroupList({
  groups,
  renderMatch,
}: {
  groups: DayGroup[]
  renderMatch: (match: NormalizedMatch, showDate: boolean) => ReactNode
}) {
  return (
    <div className="space-y-5">
      {groups.map((group) => (
        <div key={group.key}>
          <p className="mb-1.5 text-xs font-semibold text-slate-900 first-letter:uppercase">{group.label}</p>
          <div className="divide-y divide-slate-100 border border-slate-200">{group.matches.map((match) => renderMatch(match, false))}</div>
        </div>
      ))}
    </div>
  )
}

export function MatcherPageClient({ initialData }: { initialData?: EnhancedMatchData }) {
  const [selectedTeam, setSelectedTeam] = useState<string>("all")
  const teamOptions = useMemo(buildTeamOptions, [])
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("current")
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null)
  const [finishedLimit, setFinishedLimit] = useState(FINISHED_PAGE_SIZE)
  const [query, setQuery] = useState("")
  const [searchLimit, setSearchLimit] = useState(SEARCH_PAGE_SIZE)
  // a search can be linked: /matcher?q=strands+18+januari
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const q = params.get("q")
    if (q) setQuery(q)
    if (params.get("vy") === "obacka") setStatusFilter("hall")
  }, [])
  const hallData = useHallSchedule(statusFilter === "hall")
  useEffect(() => {
    const url = new URL(window.location.href)
    if (statusFilter === "hall") url.searchParams.set("vy", "obacka")
    else url.searchParams.delete("vy")
    window.history.replaceState(window.history.state, "", url.toString())
  }, [statusFilter])
  useEffect(() => {
    const url = new URL(window.location.href)
    if (query.trim()) url.searchParams.set("q", query.trim())
    else url.searchParams.delete("q")
    window.history.replaceState(window.history.state, "", url.toString())
    setSearchLimit(SEARCH_PAGE_SIZE)
  }, [query])
  const [timelineByMatchId, setTimelineByMatchId] = useState<Record<string, MatchFeedEvent[]>>({})
  const [topScorersByMatchId, setTopScorersByMatchId] = useState<Record<string, MatchTopScorer[]>>({})
  const [clockStateByMatchId, setClockStateByMatchId] = useState<Record<string, MatchClockState>>({})
  const [penaltiesByMatchId, setPenaltiesByMatchId] = useState<Record<string, MatchPenalty[]>>({})
  const timelineFetchInFlightRef = useRef<Record<string, Promise<void>>>({})
  const timelineFetchedAtRef = useRef<Record<string, number>>({})
  const [hasResolvedLiveData, setHasResolvedLiveData] = useState(false)
  const [hasResolvedOldData, setHasResolvedOldData] = useState(false)
  const [hasAttemptedLiveFetch, setHasAttemptedLiveFetch] = useState(false)
  const [hasAttemptedOldFetch, setHasAttemptedOldFetch] = useState(false)

  const {
    matches: liveUpcomingMatches,
    loading: liveLoading,
    error: liveError,
    hasPayload: hasLivePayload,
    hasClientData: hasClientMatchData,
  } = useMatchData({
    dataType: "liveUpcoming",
    initialData,
  })

  const {
    matches: oldMatches,
    loading: oldLoading,
    error: oldError,
    hasPayload: hasOldPayload,
  } = useMatchData({
    dataType: "old",
  })

  const hasCurrentPayload =
    statusFilter === "finished" ? hasOldPayload : hasLivePayload && (statusFilter !== "current" || hasOldPayload)
  const isLoading =
    statusFilter === "finished" ? oldLoading || !hasOldPayload : liveLoading || !hasLivePayload
  const activeError =
    statusFilter === "finished"
      ? oldError
      : statusFilter === "current"
        ? liveError ?? oldError
        : liveError
  const hasResolvedActiveData =
    statusFilter === "finished"
      ? hasResolvedOldData
      : statusFilter === "current"
        ? hasResolvedLiveData && hasResolvedOldData
        : hasResolvedLiveData
  const hasLoadedAnyMatches = liveUpcomingMatches.length > 0 || oldMatches.length > 0

  useEffect(() => {
    if (!hasAttemptedLiveFetch && !liveLoading) {
      setHasAttemptedLiveFetch(true)
    }
    if (!hasResolvedLiveData && hasLivePayload && !liveLoading) {
      setHasResolvedLiveData(true)
    }
  }, [hasAttemptedLiveFetch, hasResolvedLiveData, hasLivePayload, liveLoading])

  useEffect(() => {
    if (!hasAttemptedOldFetch && !oldLoading) {
      setHasAttemptedOldFetch(true)
    }
    if (!hasResolvedOldData && hasOldPayload && !oldLoading) {
      setHasResolvedOldData(true)
    }
  }, [hasAttemptedOldFetch, hasResolvedOldData, hasOldPayload, oldLoading])

  useEffect(() => {
    setFinishedLimit(FINISHED_PAGE_SIZE)
  }, [selectedTeam, statusFilter])

  const allMatches = useMemo(() => [...liveUpcomingMatches, ...oldMatches], [liveUpcomingMatches, oldMatches])
  const selectedMatch = useMemo(
    () => allMatches.find((match) => match.id === selectedMatchId) ?? null,
    [allMatches, selectedMatchId],
  )

  const fetchMatchTimeline = useCallback(async (match: NormalizedMatch, force = false) => {
    const lastFetchedAt = timelineFetchedAtRef.current[match.id] ?? 0
    const shouldRefresh = force || match.matchStatus === "live" || Date.now() - lastFetchedAt > 5000
    if (!shouldRefresh && lastFetchedAt > 0) {
      return
    }
    const inFlight = timelineFetchInFlightRef.current[match.id]
    if (inFlight) {
      return inFlight
    }

    const apiMatchId = match.apiMatchId
    if (!apiMatchId) {
      return
    }

    const request = (async () => {
      const fetchTimelinePayload = async (url: string) => {
        const response = await apiFetch(url, {
          cache: "no-store",
          headers: { Accept: "application/json" },
        })
        if (!response.ok) {
          return null
        }
        return response.json()
      }

      const payload = await fetchTimelinePayload(`/matcher/match/${encodeURIComponent(apiMatchId)}?includeEvents=1`)
      const rawTimeline = resolvePreferredTimeline(payload ?? {}, match.matchFeed ?? [])

      if (!payload) {
        throw new Error("Could not load timeline")
      }

      const normalized = dedupeTimelineEvents(rawTimeline.map((event: any) => mapTimelineEvent(event)))
      setTimelineByMatchId((prev) => ({ ...prev, [match.id]: normalized }))
      timelineFetchedAtRef.current[match.id] = Date.now()
      if (payload?.clockState) {
        setClockStateByMatchId((prev) => ({ ...prev, [match.id]: payload.clockState as MatchClockState }))
      }
      if (Array.isArray(payload?.penalties)) {
        setPenaltiesByMatchId((prev) => ({ ...prev, [match.id]: payload.penalties as MatchPenalty[] }))
      }
      const topScorers = extractTopScorers(payload)
      if (topScorers.length > 0) {
        setTopScorersByMatchId((prev) => ({ ...prev, [match.id]: topScorers }))
      }
    })()

    timelineFetchInFlightRef.current[match.id] = request
    try {
      await request
    } finally {
      delete timelineFetchInFlightRef.current[match.id]
    }
  }, [])

  const openMatchModal = useCallback(
    (match: NormalizedMatch) => {
      setSelectedMatchId(match.id)
      // Expose the open match to the analytics heartbeat so the admin page can
      // see which match people are following.
      ;(window as any).__hhfMatchContext = String(match.apiMatchId ?? match.id)
      fetchMatchTimeline(match, true).catch((error) => {
        console.warn("Failed to hydrate match timeline", error)
      })
    },
    [fetchMatchTimeline],
  )
  useRestoreOpenMatch(allMatches, openMatchModal)

  const prefetchMatchTimeline = useCallback(
    (match: NormalizedMatch) => {
      fetchMatchTimeline(match).catch(() => undefined)
    },
    [fetchMatchTimeline],
  )

  const getMergedTimeline = useCallback(
    (match: NormalizedMatch) => {
      const hydrated = timelineByMatchId[match.id]
      if (Object.prototype.hasOwnProperty.call(timelineByMatchId, match.id)) {
        return hydrated
      }
      return dedupeTimelineEvents((match.matchFeed ?? []).map((event) => mapTimelineEvent(event)))
    },
    [timelineByMatchId],
  )

  useEffect(() => {
    if (!selectedMatch) return
    if (selectedMatch.matchStatus !== "live") return

    const interval = window.setInterval(() => {
      fetchMatchTimeline(selectedMatch, true).catch(() => undefined)
    }, 3000)

    return () => window.clearInterval(interval)
  }, [selectedMatch, fetchMatchTimeline])

  // the search works INSIDE the chosen tab: tab and search filter together
  const isSearching = query.trim().length > 0

  const selectedTeamKeys = useMemo(() => {
    if (selectedTeam === "all") {
      return null
    }
    return TEAM_MATCH_KEY_MAP[selectedTeam] ?? buildTeamKeys(selectedTeam)
  }, [selectedTeam])

  const matchesForFilter = useMemo(() => {
    // Finished matches come ONLY from the /data/old source: it is the single
    // authoritative, always-published, correctly-ordered set. The live endpoint
    // also returns finished matches, but a different (and unpublished-polluted)
    // subset — mixing them made "Resultat" show a different list/order and count
    // on every load and re-render. Live/upcoming still come from the live source.
    // Exception (2026-12-13): a match that JUST finished stays in the server's current list
    // for up to an hour before it reaches the old list. Dropping it here made it vanish from every
    // section of this page in between (no longer live, not yet a result). Keep it from the
    // live source until the old list has its own copy.
    const oldIds = new Set(oldMatches.map((match) => match.id))
    const liveSourceFiltered = liveUpcomingMatches.filter(
      (match) => getMatchStatus(match) !== "finished" || !oldIds.has(match.id),
    )

    // oldMatches first so its (always-published) copy wins any dedup tie.
    const seenIds = new Set<string>()
    const mergedMatches = [...oldMatches, ...liveSourceFiltered].filter((match) => {
      if (seenIds.has(match.id)) {
        return false
      }
      seenIds.add(match.id)
      return true
    })

    if (statusFilter === "finished") {
      return mergedMatches.filter((match) => getMatchStatus(match) === "finished")
    }

    return mergedMatches
  }, [statusFilter, liveUpcomingMatches, oldMatches])

  const passesTeam = useCallback(
    (match: NormalizedMatch) => {
      if (!selectedTeamKeys) return true
      if (selectedTeamKeys.has(match.normalizedTeam)) return true
      const fallbackKey = match.teamType ? normalizeMatchKey(match.teamType) : ""
      const classKey = teamClassKey(match.teamType)
      return Boolean((fallbackKey && selectedTeamKeys.has(fallbackKey)) || (classKey && selectedTeamKeys.has(classKey)))
    },
    [selectedTeamKeys],
  )

  // Öbacka tab: with a team chosen only that team's games remain; the search works as elsewhere.
  const keepHallGame = useCallback(
    (game: HallGame, own: NormalizedMatch | null) => {
      if (selectedTeamKeys && !(own && passesTeam(own))) return false
      if (isSearching && !matchesQuery(hallSearchText(game), query)) return false
      return true
    },
    [selectedTeamKeys, passesTeam, isSearching, query],
  )
  const ownHallIndex = useMemo(() => buildOwnMatchIndex(allMatches), [allMatches])

  const filteredMatches = useMemo(() => {
    return matchesForFilter.filter((match) => {
      if (!passesTeam(match)) return false

      if (isSearching && !matchesQuery(matchSearchText(match), query)) {
        return false
      }

      const status = getMatchStatus(match)

      if (statusFilter === "live" && status !== "live") {
        return false
      }

      if (statusFilter === "upcoming" && status !== "upcoming") {
        return false
      }

      if (statusFilter === "finished") {
        return status === "finished"
      }

      return true
    })
  }, [matchesForFilter, passesTeam, statusFilter, isSearching, query])

  const groupedMatches = useMemo(() => {
    const live: NormalizedMatch[] = []
    const upcoming: NormalizedMatch[] = []
    const finished: NormalizedMatch[] = []

    filteredMatches.forEach((match) => {
      const status = getMatchStatus(match)
      if (status === "live") live.push(match)
      else if (status === "upcoming") upcoming.push(match)
      else finished.push(match)
    })

    live.sort(compareMatchesByDateAscStable)
    upcoming.sort(compareMatchesByDateAscStable)
    finished.sort((a, b) => {
      const tsA = typeof a.startTimestamp === "number" ? a.startTimestamp : new Date(a.date).getTime()
      const tsB = typeof b.startTimestamp === "number" ? b.startTimestamp : new Date(b.date).getTime()
      const endA = getMatchEndTime(a)?.getTime() ?? (tsA + 90 * 60 * 1000)
      const endB = getMatchEndTime(b)?.getTime() ?? (tsB + 90 * 60 * 1000)
      if (endA !== endB) {
        return endB - endA
      }
      return compareMatchesByDateDescStable(a, b)
    })

    return { live, upcoming, finished }
  }, [filteredMatches])

  // how many matches each tab holds (for the chosen team), shown on the tabs
  const tabCounts = useMemo(() => {
    const seen = new Set<string>()
    let live = 0
    let upcoming = 0
    let finished = 0
    // Same source rule as matchesForFilter: just-finished matches count until /data/old has them.
    const oldIds = new Set(oldMatches.map((x) => x.id))
    for (const m of [...oldMatches, ...liveUpcomingMatches.filter((x) => getMatchStatus(x) !== "finished" || !oldIds.has(x.id))]) {
      if (seen.has(m.id)) continue
      seen.add(m.id)
      if (selectedTeamKeys) {
        const fallbackKey = m.teamType ? normalizeMatchKey(m.teamType) : ""
        const classKey = teamClassKey(m.teamType)
        if (
          !selectedTeamKeys.has(m.normalizedTeam) &&
          (!fallbackKey || !selectedTeamKeys.has(fallbackKey)) &&
          (!classKey || !selectedTeamKeys.has(classKey))
        )
          continue
      }
      if (isSearching && !matchesQuery(matchSearchText(m), query)) continue
      const st = getMatchStatus(m)
      if (st === "live") live += 1
      else if (st === "upcoming") upcoming += 1
      else finished += 1
    }
    const hallUpcoming = (hallData.games || []).filter((g) => g.date >= todayStockholm() && keepHallGame(g, g.hhf ? ownHallIndex.get(String(g.matchId)) ?? null : null)).length
    return { current: null, live: live || null, upcoming, finished, hall: hallData.games ? hallUpcoming : null } as Record<StatusFilter, number | null>
  }, [oldMatches, liveUpcomingMatches, selectedTeamKeys, isSearching, query, hallData.games, keepHallGame, ownHallIndex])

  const liveCount = groupedMatches.live.length
  const visibleFinished = groupedMatches.finished.slice(0, isSearching ? searchLimit : finishedLimit)
  const hiddenFinishedCount = groupedMatches.finished.length - visibleFinished.length

  const upcomingGroups = useMemo(() => groupMatchesByDay(groupedMatches.upcoming), [groupedMatches.upcoming])
  const finishedGroups = useMemo(() => groupMatchesByDay(visibleFinished), [visibleFinished])

  const renderMatch = useCallback(
    (match: NormalizedMatch, showDate: boolean) => (
      <MatchCard
        key={match.id}
        match={match}
        hasClientMatchData={hasClientMatchData}
        showDate={showDate}
        onOpen={openMatchModal}
        onPrefetch={prefetchMatchTimeline}
      />
    ),
    [hasClientMatchData, openMatchModal, prefetchMatchTimeline],
  )

  const emptySlimRow = (label: string, description: string) => (
    <section className="flex items-center gap-3">
      <p className="shrink-0 text-[11px] font-semibold uppercase tracking-widest text-slate-500">{label}</p>
      <div className="h-px flex-1 bg-slate-200" />
      <span className="shrink-0 text-xs text-slate-400" title={description}>Inga just nu</span>
    </section>
  )

  const showMoreButton = hiddenFinishedCount > 0 && (
    <div className="mt-4 flex justify-center">
      <button
        type="button"
        onClick={() => (isSearching ? setSearchLimit((n) => n + SEARCH_PAGE_SIZE) : setFinishedLimit((prev) => prev + FINISHED_PAGE_SIZE))}
        className="inline-flex items-center gap-2 border border-slate-900 bg-white px-5 py-2.5 text-sm font-semibold text-slate-900 transition hover:bg-slate-900 hover:text-white"
      >
        Visa fler resultat
        <span className="text-xs font-semibold tabular-nums opacity-60">{hiddenFinishedCount}</span>
      </button>
    </div>
  )

  const liveSection =
    liveCount > 0 ? (
      <section>
        <SectionHeader label="Live nu" count={liveCount} live />
        <div className="divide-y divide-slate-100 border border-slate-900">{groupedMatches.live.map((match) => renderMatch(match, true))}</div>
      </section>
    ) : null

  const upcomingSection =
    groupedMatches.upcoming.length > 0 ? (
      <section>
        <SectionHeader label="Kommande matcher" count={groupedMatches.upcoming.length} />
        <DayGroupList groups={upcomingGroups} renderMatch={renderMatch} />
      </section>
    ) : null

  const hallNext = useMemo(() => {
    const today = todayStockholm()
    const upcomingHall = (hallData.games || []).filter((g) => g.date >= today)
    if (!upcomingHall.length) return null
    const first = upcomingHall.reduce((a, b) => (a.date <= b.date ? a : b)).date
    const sameDay = upcomingHall.filter((g) => g.date === first)
    return { date: first, games: sameDay.length, total: upcomingHall.length, others: sameDay.filter((g) => !g.hhf).length }
  }, [hallData.games])

  const hallTeaser = hallNext ? (
    <button
      type="button"
      onClick={() => {
        setStatusFilter("hall")
        window.scrollTo({ top: 0, behavior: "smooth" })
      }}
      className="flex w-full items-center gap-3 border border-slate-200 px-4 py-3 text-left transition hover:border-slate-900"
    >
      <span className="min-w-0 flex-1">
        <span className="block text-[11px] font-semibold uppercase tracking-widest text-slate-500">I Öbacka framöver</span>
        <span className="mt-0.5 block text-sm text-slate-700">
          {hallNext.games} {hallNext.games === 1 ? "match" : "matcher"} {hallDayPhrase(hallNext.date)}
          {hallNext.others > 0 && `, ${hallNext.others} av andra föreningar`}. {hallNext.total} totalt i hallen.
        </span>
      </span>
      <span className="shrink-0 text-sm font-semibold text-slate-950">Visa →</span>
    </button>
  ) : null

  const finishedSection =
    groupedMatches.finished.length > 0 ? (
      <section>
        <SectionHeader label="Senaste resultaten" count={groupedMatches.finished.length} />
        <DayGroupList groups={finishedGroups} renderMatch={renderMatch} />
        {showMoreButton}
      </section>
    ) : null

  return (
    <main className="min-h-screen bg-white pb-16">
      <div className="h-24" />
      <div className="container mx-auto max-w-3xl px-4">
        <header className="pt-4 sm:pt-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">Härnösands HF</p>
              <h1 className="mt-1 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">Matcher</h1>
              <p className="mt-1 text-sm text-slate-500">Live, kommande och resultat för alla lag. Uppdateras automatiskt.</p>
            </div>
            {liveCount > 0 && (
              <button
                type="button"
                onClick={() => setStatusFilter("live")}
                className="inline-flex items-center gap-2 bg-slate-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-rose-500" aria-hidden />
                {liveCount === 1 ? "1 match live" : `${liveCount} matcher live`}
              </button>
            )}
          </div>
        </header>

        <div className="sticky top-16 z-30 mt-5 sm:top-[72px]">
          <div className="border-b border-slate-200 bg-white/95 pb-3 pt-2 backdrop-blur">
            <div className="flex flex-col gap-2">
              <div
                role="tablist"
                aria-label="Filtrera matchvy"
                className="grid grid-cols-5 gap-px border border-slate-900 bg-slate-900"
              >
                {STATUS_OPTIONS.map((option) => {
                  const isActive = statusFilter === option.value
                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setStatusFilter(option.value)}
                      className={`relative inline-flex min-w-0 items-center justify-center gap-1.5 whitespace-nowrap px-1.5 py-2 text-xs font-semibold transition sm:px-3 sm:text-sm lg:px-4 ${
                        isActive ? "bg-slate-950 text-white" : "bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {option.label}
                      {tabCounts[option.value] != null && (
                        <span
                          className={`hidden text-[10px] font-semibold tabular-nums sm:inline ${
                            isActive ? "text-white/60" : "text-slate-400"
                          }`}
                        >
                          {tabCounts[option.value]}
                        </span>
                      )}
                      {option.value === "live" && liveCount > 0 && (
                        <span
                          className="absolute right-1 top-1 h-1.5 w-1.5 animate-pulse rounded-full bg-rose-500"
                          aria-hidden
                        />
                      )}
                    </button>
                  )
                })}
              </div>

              <div className="flex min-w-0 items-center gap-2">
                <SelectMenu
                  id="team-filter"
                  ariaLabel="Filtrera lag"
                  value={selectedTeam}
                  onChange={setSelectedTeam}
                  className="min-w-0 flex-1 !rounded-none"
                  options={[{ value: "all", label: "Alla lag" }, ...teamOptions.map((team) => ({ value: team.value, label: team.label }))]}
                />
                <Link
                  href="/tabeller"
                  className="inline-flex shrink-0 items-center gap-1.5 border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-900 hover:text-slate-950"
                >
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M3 6h18M3 14h18M3 18h18" />
                  </svg>
                  Tabeller
                </Link>
              </div>
            </div>
            <div className="mt-2">
              <SearchField
                value={query}
                onValueChange={setQuery}
                shortcut
                placeholder={statusFilter === "hall" ? "Sök lag, klubb, serie, datum…" : "Sök lag, motståndare, datum…"}
                aria-label="Sök matcher på lag, motståndare, hall, serie eller datum"
              />
            </div>
          </div>
        </div>

        <div className="mt-6 space-y-8">
          {activeError && (
            <div className="border border-red-200 bg-red-50 p-4">
              <div className="flex items-center gap-3">
                <svg className="h-5 w-5 shrink-0 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="text-sm font-medium text-red-800">{activeError}</p>
              </div>
            </div>
          )}

          {statusFilter !== "hall" && (isLoading || (!activeError && !hasLoadedAnyMatches)) && filteredMatches.length === 0 && (
            <div className="divide-y divide-slate-100 border border-slate-200" aria-label="Hämtar matcher" role="status">
              {[0, 1, 2, 3, 4].map((i) => (
                <div key={i} className="flex animate-pulse gap-4 px-4 py-4" style={{ animationDelay: `${i * 100}ms` }}>
                  <div className="h-5 w-12 bg-slate-100" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-2/3 bg-slate-100" />
                    <div className="h-4 w-1/2 bg-slate-100" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {statusFilter !== "hall" &&
            !isLoading &&
            filteredMatches.length === 0 &&
            !activeError &&
            hasCurrentPayload &&
            hasResolvedActiveData &&
            hasLoadedAnyMatches &&
            (statusFilter === "finished" ? hasAttemptedOldFetch : hasAttemptedLiveFetch) && (
            <div className="border border-slate-200 bg-white px-6 py-14 text-center">
              <h2 className="text-lg font-semibold text-slate-950">
                {isSearching ? `Inga träffar på "${query.trim()}" här` : "Inga matcher hittades"}
              </h2>
              <p className="mt-2 text-sm text-slate-500">
                {isSearching
                  ? "Sökningen gäller den flik du valt. Prova en annan flik eller ett annat sökord."
                  : "Ändra lag eller byt vy för att se fler matcher."}
              </p>
              {isSearching && (
                <div className="mt-5 flex flex-wrap justify-center gap-2">
                  {STATUS_OPTIONS.filter((o) => o.value !== "current" && o.value !== "hall" && o.value !== statusFilter && (tabCounts[o.value] ?? 0) > 0).map((o) => (
                    <button
                      key={o.value}
                      type="button"
                      onClick={() => setStatusFilter(o.value)}
                      className="inline-flex items-center gap-2 border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-800 transition hover:border-slate-900"
                    >
                      {o.label}
                      <span className="text-xs font-semibold tabular-nums text-slate-400">{tabCounts[o.value]}</span>
                    </button>
                  ))}
                </div>
              )}
              <button
                onClick={() => {
                  setSelectedTeam("all")
                  setStatusFilter("current")
                  setQuery("")
                }}
                className="mt-6 inline-flex items-center gap-2 bg-slate-950 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                Återställ filter
              </button>
            </div>
          )}

          {!isLoading && filteredMatches.length > 0 && statusFilter === "current" && (
            <>
              {liveSection ?? emptySlimRow("Live", "Matcher som just nu är igång.")}
              {upcomingSection ?? emptySlimRow("Kommande", "Det som står på tur i matchkalendern.")}
              {hallTeaser}
              {finishedSection ?? emptySlimRow("Resultat", "Senaste resultaten.")}
            </>
          )}

          {!isLoading && filteredMatches.length > 0 && statusFilter === "live" && liveSection}
          {!isLoading && filteredMatches.length > 0 && statusFilter === "upcoming" && upcomingSection}
          {!isLoading && filteredMatches.length > 0 && statusFilter === "finished" && finishedSection}
          {statusFilter === "hall" && (
            <HallSchedule
              games={hallData.games}
              error={hallData.error}
              ownById={ownHallIndex}
              keep={keepHallGame}
              filterNote={
                [selectedTeam !== "all" ? teamOptions.find((t) => t.value === selectedTeam)?.label || selectedTeam : null, isSearching ? `"${query.trim()}"` : null]
                  .filter(Boolean)
                  .join(" och ") || null
              }
              onOpen={openMatchModal}
            />
          )}
        </div>
      </div>

      {selectedMatch && (
        <MatchFeedModal
          isOpen={true}
          onClose={() => {
            setSelectedMatchId(null)
            ;(window as any).__hhfMatchContext = undefined
          }}
          matchFeed={getMergedTimeline(selectedMatch)}
          homeTeam={selectedMatch.homeTeam}
          awayTeam={selectedMatch.awayTeam}
          finalScore={selectedMatch.result}
          matchStatus={selectedMatch.matchStatus}
          matchId={selectedMatch.id}
          matchData={selectedMatch}
          clockState={clockStateByMatchId[selectedMatch.id] ?? null}
          penalties={penaltiesByMatchId[selectedMatch.id] ?? []}
          topScorers={topScorersByMatchId[selectedMatch.id] ?? []}
          onRefresh={async () => {
            await forceMatchDataPoll().catch(() => undefined)
            await fetchMatchTimeline(selectedMatch, true).catch(() => undefined)
          }}
        />
      )}
    </main>
  )
}

// Server pages pass this one sealed props (lib/page-seal.ts), so no match JSON sits in the page.
export const MatcherPageClientSealed = withSealed(MatcherPageClient, "MatcherPageClient", <PageSkeletonMain />)
