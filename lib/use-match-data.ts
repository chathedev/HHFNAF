"use client"

import { apiFetch, LiveSocket, liveSocketAvailable } from "@/lib/api-client"
import { startTransition, useCallback, useEffect, useMemo, useRef, useState } from "react"
import { matchStateManager } from "./match-state-manager"
import { mapVenueIdToName } from "./venue-mapper"
import { compareMatchesByDateAscStable, compareMatchesByDateDescStable } from "./match-sort"
import { resolvePreferredTimeline } from "./match-timeline"

const isBrowser = typeof window !== "undefined"
const isPageHidden = () => isBrowser && typeof document !== "undefined" && document.visibilityState === "hidden"

export type MatchFeedEvent = {
  time: string
  type: string
  team?: string
  player?: string
  playerNumber?: string
  playerId?: number
  description: string
  homeScore?: number
  awayScore?: number
  period?: number
  eventTypeId?: number
  teamId?: number
  isTeamEvent?: boolean
  score?: string
  scoringTeam?: string
  isHomeGoal?: boolean
  eventId?: string | number
  matchId?: string | number
  payload?: {
    description?: string
    [key: string]: unknown
  }
  createdAt?: string
}

type MatchProvider = "profixio" | "procup"
type MatchProviderType = "league" | "cup"
type MatchResultState = "available" | "not_started" | "live_pending" | "pending"

type MatchDisplay = {
  dateShort?: string
  dateFull?: string
  dateWithYear?: string
  dateCard?: string
  time?: string
  showYearInDate?: boolean
  statusLabel?: string
}

type MatchPresentation = {
  layoutHint?: "default" | "cup_compact" | string
  groupBy?: string[]
  primaryGroupKey?: string
  secondaryGroupKey?: string
  tertiaryGroupKey?: string
  primaryGroupLabel?: string
  secondaryGroupLabel?: string
  tertiaryGroupLabel?: string
  preferCompactBadges?: boolean
  preferDenseSchedule?: boolean
  isArchivedSource?: boolean
}

type MatchDataAvailability = {
  timeline?: boolean
  events?: boolean
  liveEventFeed?: boolean
  scoreUpdates?: boolean
  stream?: boolean
  streamProvider?: string | null
  infoPage?: boolean
  detailPage?: boolean
  lineups?: boolean
  playerStats?: boolean
  teamStats?: boolean
  result?: boolean
  resultState?: MatchResultState
}

type MatchWindow = {
  enabled?: boolean
  from?: string
  to?: string
  days?: number
  chunkDays?: number
  cursorDate?: string
  mode?: string
  isSingleDay?: boolean
  containsToday?: boolean
  priority?: "live" | "today" | "schedule" | "archive" | string
  refreshIntervalMs?: number
  previousCursorDate?: string | null
  nextCursorDate?: string | null
  dateKeys?: string[]
  label?: string
  counts?: {
    current?: number
    old?: number
    live?: number
    upcoming?: number
    finished?: number
  }
}

type MatchSources = {
  profixio?: {
    current?: number
    old?: number
  }
  procup?: {
    current?: number
    old?: number
    tournaments?: Array<{
      eventId?: string | number
      title?: string
      matches?: number
    }>
  }
}

type ApiMatch = {
  id?: string | number
  matchId?: string | number
  home: string
  away: string
  date: string // ISO string
  time?: string
  homeImg?: string | null
  awayImg?: string | null
  result?: string | null
  venue?: string | null
  series?: string | null
  playUrl?: string | null
  infoUrl?: string | null
  matchStatus?: "live" | "finished" | "upcoming" | null
  matchFeed?: MatchFeedEvent[]
  teamType?: string
  squad?: string | null
  winChance?: number | null
  expectedScore?: string | null
  scoutOdds?: { pHome: number; pDraw: number; pAway: number; margin: number; sigma: number; hhfSide: "home" | "away" } | null
  opponent?: string
  isHome?: boolean
  scoreTimeline?: unknown
  timeline?: MatchFeedEvent[]
  events?: MatchFeedEvent[]
  provider?: MatchProvider
  providerType?: MatchProviderType
  startTimestamp?: number
  timelineAvailable?: boolean
  eventsAvailable?: boolean
  liveEventFeed?: boolean
  scoreUpdateAvailable?: boolean
  liveScoreAvailable?: boolean
  timelineMode?: "full" | "score_only" | string
  timelineUnavailableReason?: string | null
  hasStream?: boolean
  streamLive?: boolean | null
  streamProvider?: string | null
  statusLabel?: string
  resultState?: MatchResultState
  display?: MatchDisplay
  presentation?: MatchPresentation
  dataAvailability?: MatchDataAvailability
  homeScore?: number
  awayScore?: number
  arena?: string | null
}

export type NormalizedMatch = {
  id: string
  homeTeam: string
  awayTeam: string
  opponent: string // "Opponent (hemma)" or "Opponent (borta)"
  isHome?: boolean
  normalizedTeam: string
  date: Date
  displayDate: string
  time?: string
  venue?: string
  series?: string
  result?: string
  playUrl?: string
  infoUrl?: string
  teamType: string
  // Which HHF squad ("lag 2") when HHF has several teams in the class; from the scout.
  squad?: string | null
  // HHF Scout, coming matches: HHF's win chance in % and the expected score (home-away).
  winChance?: number | null
  expectedScore?: string | null
  scoutOdds?: { pHome: number; pDraw: number; pAway: number; margin: number; sigma: number; hhfSide: "home" | "away" } | null
  matchStatus?: "live" | "finished" | "upcoming" | "halftime"
  matchFeed?: MatchFeedEvent[]
  isHalftime?: boolean // Special flag for halftime breaks
  apiMatchId?: string
  provider?: MatchProvider
  providerType?: MatchProviderType
  startTimestamp?: number
  timelineAvailable?: boolean
  eventsAvailable?: boolean
  liveEventFeed?: boolean
  scoreUpdateAvailable?: boolean
  liveScoreAvailable?: boolean
  timelineMode?: "full" | "score_only" | string
  timelineUnavailableReason?: string | null
  hasStream?: boolean
  streamLive?: boolean | null
  streamProvider?: string | null
  statusLabel?: string
  resultState?: MatchResultState
  display?: MatchDisplay
  presentation?: MatchPresentation
  dataAvailability?: MatchDataAvailability
  homeScore?: number
  awayScore?: number
}

export type EnhancedMatchData = {
  matches: NormalizedMatch[]
  recentResults?: NormalizedMatch[]
  groupedFeed?: {
    live: NormalizedMatch[]
    upcoming: NormalizedMatch[]
    finished: NormalizedMatch[]
  }
  sources?: MatchSources
  window?: MatchWindow
  metadata?: {
    totalMatches: number
    liveMatches: number
    upcomingMatches: number
    finishedMatches: number
    lastUpdated: string
  }
  grouped?: {
    byTeam: Record<string, NormalizedMatch[]>
    byStatus: {
      live: NormalizedMatch[]
      upcoming: NormalizedMatch[]
      finished: NormalizedMatch[]
    }
    bySeries: Record<string, NormalizedMatch[]>
  }
}

type SharedMatchCacheEntry = {
  current: NormalizedMatch[]
  old: NormalizedMatch[]
  groupedFeed: {
    live: NormalizedMatch[]
    upcoming: NormalizedMatch[]
    finished: NormalizedMatch[]
  }
  recentResults: NormalizedMatch[]
  sources?: MatchSources
  window?: MatchWindow
  lastUpdated: string | null
  timestamp: number
}


type DataType = "liveUpcoming" | "live" | "old"
type QueryParams = Record<string, string | number | boolean | undefined>

const buildQueryMeta = (params?: QueryParams) => {
  const entries = Object.entries(params ?? {})
    .filter(([key, value]) => key !== "limit" && value !== undefined)
    .map(([key, value]) => [key, String(value)] as const)
    .sort(([a], [b]) => a.localeCompare(b))

  if (entries.length === 0) {
    return { queryString: "", signature: "" }
  }

  const searchParams = new URLSearchParams()
  entries.forEach(([key, value]) => searchParams.append(key, value))
  const serialized = searchParams.toString()

  return {
    queryString: `?${serialized}`,
    signature: serialized,
  }
}

// API paths go through apiFetch (encrypted in the browser), so endpoints are plain paths.
const getDataEndpoint = () => "/matcher/data"

const WINDOW_PARAM_KEYS = ["from", "to", "date", "day", "cursorDate", "chunkDays"] as const

const hasWindowedParams = (params?: QueryParams) =>
  WINDOW_PARAM_KEYS.some((key) => params?.[key] !== undefined)

const getParamsFromWindow = (window?: MatchWindow): QueryParams | undefined => {
  if (!window?.enabled) {
    return undefined
  }

  const cursorDate = window.cursorDate ?? window.from ?? window.dateKeys?.[0]
  if (!cursorDate) {
    return undefined
  }

  return {
    cursorDate,
    chunkDays: window.chunkDays ?? (window.days && window.days > 0 ? window.days : 1),
  }
}

const getSuggestedRefreshInterval = ({
  explicitIntervalMs,
  dataType,
  window,
  groupedFeed,
  recentResults,
}: {
  explicitIntervalMs?: number
  dataType: DataType
  window?: MatchWindow
  groupedFeed?: {
    live: NormalizedMatch[]
    upcoming: NormalizedMatch[]
    finished: NormalizedMatch[]
  }
  recentResults?: NormalizedMatch[]
}) => {
  if (typeof explicitIntervalMs === "number" && explicitIntervalMs > 0) {
    return explicitIntervalMs
  }

  if (typeof window?.refreshIntervalMs === "number" && window.refreshIntervalMs > 0) {
    return Math.max(5_000, Math.min(window.refreshIntervalMs, 60_000))
  }

  if (dataType === "old") {
    return 60_000
  }

  if (window?.priority === "live") {
    return 5_000
  }
  if (window?.priority === "today") {
    return 10_000
  }
  if (window?.priority === "schedule") {
    return 20_000
  }
  if (window?.priority === "archive") {
    return 60_000
  }

  if ((groupedFeed?.live.length ?? 0) > 0) {
    return 5_000
  }

  if ((groupedFeed?.upcoming.length ?? 0) > 0 || (recentResults?.length ?? 0) > 0) {
    return 10_000
  }

  return 20_000
}

const createNormalizedTeamKey = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "")

const formatDisplayDate = (date: Date) =>
  new Intl.DateTimeFormat("sv-SE", {
    weekday: "short",
    day: "numeric",
    month: "long",
  }).format(date)

const buildStatusLabel = (status?: NormalizedMatch["matchStatus"]) => {
  if (status === "live" || status === "halftime") {
    return "LIVE"
  }
  if (status === "finished") {
    return "SLUT"
  }
  return "KOMMANDE"
}
const normalizeStatusValue = (
  value?: string | null,
): NormalizedMatch["matchStatus"] | undefined => {
  if (!value) {
    return undefined
  }

  const normalized = value.toString().trim().toLowerCase()

  if (["live", "finished", "upcoming", "halftime"].includes(normalized)) {
    return normalized as NormalizedMatch["matchStatus"]
  }

  if (["playing", "inprogress", "in-progress", "ongoing", "started"].includes(normalized)) {
    return "live"
  }

  if (["complete", "completed", "done", "slut", "final", "closed"].includes(normalized)) {
    return "finished"
  }

  if (["scheduled", "notstarted", "not-started", "pending", "future", "upcoming"].includes(normalized)) {
    return "upcoming"
  }

  if (["break", "pause", "halvlek", "paus", "vila"].includes(normalized)) {
    return "halftime"
  }

  return undefined
}

const normalizeTimeForIso = (timeString?: string | null) => {
  const raw = timeString?.trim()
  if (!raw) {
    return "00:00:00"
  }

  const cleaned = raw.replace(/[^\d:]/g, "")
  if (!cleaned) {
    return "00:00:00"
  }

  // Supports "16", "16:30", "16:30:00"
  const parts = cleaned.split(":").filter((part) => part.length > 0)
  const hour = Number.parseInt(parts[0] ?? "0", 10)
  const minute = Number.parseInt(parts[1] ?? "0", 10)
  const second = Number.parseInt(parts[2] ?? "0", 10)

  const safeHour = Number.isFinite(hour) ? Math.min(23, Math.max(0, hour)) : 0
  const safeMinute = Number.isFinite(minute) ? Math.min(59, Math.max(0, minute)) : 0
  const safeSecond = Number.isFinite(second) ? Math.min(59, Math.max(0, second)) : 0

  return `${String(safeHour).padStart(2, "0")}:${String(safeMinute).padStart(2, "0")}:${String(safeSecond).padStart(2, "0")}`
}

const toDate = (dateString?: string | null, timeString?: string | null) => {
  if (!dateString) {
    return null
  }
  const timePart = normalizeTimeForIso(timeString)
  const parsed = new Date(`${dateString}T${timePart}`)
  if (Number.isNaN(parsed.getTime())) {
    return null
  }
  return parsed
}

// Enhanced helper to determine when finished matches should stop being displayed
const getMatchEndTime = (match: { date: Date; startTimestamp?: number; matchFeed?: MatchFeedEvent[]; matchStatus?: string; result?: string }) => {
  // Only calculate end time for finished matches
  if (match.matchStatus !== "finished") {
    return null
  }

  const matchStart = typeof match.startTimestamp === "number" ? match.startTimestamp : (match.date instanceof Date ? match.date.getTime() : new Date(match.date).getTime())
  const timeline = match.matchFeed ?? []

  // PRIORITY 1: Look for actual match end events with time played
  const endEvent = timeline.find((event) => {
    const text = `${event.type || ''} ${event.description || ''}`.toLowerCase()
    return (
      text.includes("2:a halvlek är slut") ||
      text.includes("2:a halvlek slut") ||
      text.includes("andra halvlek är slut") ||
      text.includes("andra halvlek slut") ||
      text.includes("matchen är slut") ||
      text.includes("matchen slut") ||
      text.includes("match över") ||
      text.includes("slutresultat") ||
      text.includes("matchen avslutad") ||
      (text.includes("final") && !text.includes("första"))
    )
  })

  if (endEvent?.time) {
    try {
      const timeStr = endEvent.time.replace(/[^\d:+]/g, '')
      if (timeStr) {
        const parts = timeStr.split('+')
        const baseMinutes = parseInt(parts[0].split(':')[0]) || 0
        const overtimeMinutes = parts[1] ? parseInt(parts[1]) : 0
        const totalMinutes = baseMinutes + overtimeMinutes

        if (totalMinutes > 0) {
          // Return actual match end: start time + time played
          return new Date(matchStart + totalMinutes * 60 * 1000)
        }
      }
    } catch (e) {
      // Continue to next method
    }
  }

  // PRIORITY 2: Use the last meaningful timeline event with actual time played
  if (timeline.length > 0) {
    // Sort timeline events by time to get the actual last event
    const sortedEvents = timeline
      .filter(event => event.time && event.time.match(/\d+:\d+/))
      .sort((a, b) => {
        const aTime = a.time?.replace(/[^\d:+]/g, '') || '0:0'
        const bTime = b.time?.replace(/[^\d:+]/g, '') || '0:0'
        const aMinutes = parseInt(aTime.split(':')[0]) || 0
        const bMinutes = parseInt(bTime.split(':')[0]) || 0
        return bMinutes - aMinutes // Latest time first
      })

    const lastEvent = sortedEvents[0]
    if (lastEvent?.time) {
      try {
        const timeStr = lastEvent.time.replace(/[^\d:+]/g, '')
        if (timeStr) {
          const parts = timeStr.split('+')
          const baseMinutes = parseInt(parts[0].split(':')[0]) || 0
          const overtimeMinutes = parts[1] ? parseInt(parts[1]) : 0
          const totalMinutes = baseMinutes + overtimeMinutes

          // Use actual time played from timeline
          if (totalMinutes > 0) {
            return new Date(matchStart + totalMinutes * 60 * 1000)
          }
        }
      } catch (e) {
        // Continue to fallback
      }
    }
  }

  // PRIORITY 3: Fallback - estimate end by normal handball duration from kickoff
  // Avoid using "now" which can incorrectly keep very old matches in recent windows.
  return new Date(matchStart + 90 * 60 * 1000)
}

const parseFinalScore = (result?: string) => {
  const value = (result || "").trim()
  const parsed = value.match(/(\d+)\s*[-–]\s*(\d+)/)
  if (!parsed) return null
  const home = Number.parseInt(parsed[1], 10)
  const away = Number.parseInt(parsed[2], 10)
  if (!Number.isFinite(home) || !Number.isFinite(away)) return null
  return { home, away }
}

// ENHANCED: Helper to check if a finished match should still be displayed (for home/matcher pages - only > 0-0)
const shouldShowFinishedMatch = (match: { date: Date; matchFeed?: MatchFeedEvent[]; matchStatus?: string; result?: string }, retentionHours: number) => {
  if (match.matchStatus !== "finished") {
    return false // Not finished, handled elsewhere
  }

  // Enhanced logic: Only show finished matches with REAL results (greater than 0-0)
  const result = match.result?.trim() || ""

  if (!result || result.toLowerCase() === "inte publicerat") {
    return false // No result or not published
  }

  // Parse score to check if it's greater than 0-0
  const scoreMatch = result.match(/(\d+)[-–](\d+)/)
  if (!scoreMatch) {
    return false // Invalid score format
  }

  const homeScore = parseInt(scoreMatch[1])
  const awayScore = parseInt(scoreMatch[2])

  // Must have at least one goal scored (not 0-0)
  if (homeScore === 0 && awayScore === 0) {
    return false // Don't show 0-0 results
  }

  // Valid result with actual goals scored - now check time window
  const now = Date.now()

  // ENHANCED LOGIC: start time + time played + retention hours
  const matchEndTime = getMatchEndTime(match)

  if (matchEndTime) {
    // Perfect: start time + actual time played + retention period
    const retentionWindowEnd = matchEndTime.getTime() + (retentionHours * 60 * 60 * 1000)
    return now <= retentionWindowEnd
  }

  // Fallback: If we can't determine match end time, be generous and show it
  // This ensures newly finished matches are never hidden incorrectly
  return true
}

// TEAM PAGES: Helper for team pages that shows ALL finished matches (including 0-0)
const shouldShowFinishedMatchForTeam = (match: { date: Date; matchFeed?: MatchFeedEvent[]; matchStatus?: string; result?: string }, retentionHours: number) => {
  if (match.matchStatus !== "finished") {
    return false // Not finished, handled elsewhere
  }

  // Team pages show ALL finished matches regardless of result (including 0-0)
  const now = Date.now()

  // ENHANCED LOGIC: start time + time played + retention hours
  const matchEndTime = getMatchEndTime(match)

  if (matchEndTime) {
    // Perfect: start time + actual time played + retention period
    const retentionWindowEnd = matchEndTime.getTime() + (retentionHours * 60 * 60 * 1000)
    return now <= retentionWindowEnd
  }

  // Fallback: If we can't determine match end time, be generous and show it
  // This ensures newly finished matches are never hidden incorrectly
  return true
}

// A match that has been seen finished must not flip back to live because one response was
// served from a stale snapshot (an API failover, a cached window, a cached server render).
// Such a snapshot always carries an older, lower score, so finished is sticky for the
// page's lifetime and only a strictly higher score (real new goals) may reopen it.
// The old 3-minute window let 20-minute-old snapshots through and the card flickered.
const finishedSeenAt = new Map<string, { at: number; result?: string }>()

// Whether an incoming non-finished copy must be held at the finished state we saw. Only a
// strictly higher score reopens it; with no final score on record ("Inte publicerat") any
// real scored update does, otherwise such a match would stay locked for the whole visit.
const finishedReopenBlocked = (seen: { result?: string }, incomingResult?: string | null) => {
  const seenTotal = scoreTotal(seen.result)
  const incomingTotal = scoreTotal(incomingResult)
  if (incomingTotal === null) return true
  if (seenTotal === null) return incomingTotal === 0
  return incomingTotal <= seenTotal
}

const applyFinishedGuard = (match: NormalizedMatch): NormalizedMatch => {
  if (match.matchStatus === "finished") return match
  const seen = finishedSeenAt.get(match.id)
  if (!seen || !finishedReopenBlocked(seen, match.result)) return match
  return {
    ...match,
    matchStatus: "finished",
    isHalftime: false,
    result: seen.result ?? match.result,
    statusLabel: buildStatusLabel("finished"),
  }
}

// Client-side navigation back to a page remounts it with its cached server-rendered data,
// which can predate a final whistle this tab has already seen. Hold it to the guard too.
const guardInitialData = (data?: EnhancedMatchData): EnhancedMatchData | undefined => {
  if (!data || typeof document === "undefined") return data
  rememberFinishedMatches(data)
  const changed = new Set<string>()
  const guard = (match: NormalizedMatch) => {
    const next = applyFinishedGuard(match)
    if (next !== match) changed.add(match.id)
    return next
  }
  const matches = data.matches.map(guard)
  const recentResults = data.recentResults?.map(guard)
  if (changed.size === 0 || !data.groupedFeed) return { ...data, matches, recentResults }
  const moved = [...data.groupedFeed.live, ...data.groupedFeed.upcoming]
    .filter((match) => changed.has(match.id))
    .map(applyFinishedGuard)
  return {
    ...data,
    matches,
    recentResults,
    groupedFeed: {
      live: data.groupedFeed.live.filter((match) => !changed.has(match.id)),
      upcoming: data.groupedFeed.upcoming.filter((match) => !changed.has(match.id)),
      finished: [...moved, ...data.groupedFeed.finished.filter((match) => !changed.has(match.id))],
    },
  }
}

// The server-rendered first paint never passes through normalizeMatch on the client, so
// seed the guard from it: a card the page loaded as finished must not flip to live when
// the first client poll happens to get an older snapshot.
const rememberFinishedMatches = (data?: EnhancedMatchData) => {
  if (!data) return
  const all = [
    ...(data.matches ?? []),
    ...(data.recentResults ?? []),
    ...(data.groupedFeed?.finished ?? []),
  ]
  for (const match of all) {
    if (!match?.id || match.matchStatus !== "finished" || finishedSeenAt.has(match.id)) continue
    finishedSeenAt.set(match.id, { at: Date.now(), result: match.result ?? undefined })
  }
}

const scoreTotal = (value?: string | null) => {
  const parsed = (value ?? "").match(/(\d+)\s*[-–—]\s*(\d+)/)
  if (!parsed) return null
  const total = Number.parseInt(parsed[1], 10) + Number.parseInt(parsed[2], 10)
  return Number.isFinite(total) ? total : null
}

const normalizeMatch = (match: ApiMatch): NormalizedMatch | null => {
  const teamType = match.teamType?.trim()
  const opponent = match.opponent?.trim()
  const parsedDate =
    typeof match.startTimestamp === "number" && Number.isFinite(match.startTimestamp)
      ? new Date(match.startTimestamp)
      : toDate(match.date, match.time)
  const apiId = match.id ?? match.matchId

  if (!teamType || !opponent || !parsedDate) {
    return null
  }

  const normalizedTeam = createNormalizedTeamKey(teamType)
  const id = [normalizedTeam, match.date, match.time ?? "", opponent, match.series ?? ""].join("|")

  let derivedIsHome = typeof match.isHome === "boolean" ? match.isHome : undefined
  const homeAwaySuffix = opponent.match(/\((hemma|borta)\)\s*$/i)
  if (homeAwaySuffix) {
    derivedIsHome = homeAwaySuffix[1].toLowerCase() === "hemma"
  }

  // Start with backend status, but ALWAYS check timeline for halftime override
  let derivedStatus: NormalizedMatch["matchStatus"] | undefined = normalizeStatusValue(match.matchStatus)
  // What the server said, before any client inference. Only an explicit server "finished" (or
  // an explicit final-whistle event) may latch a match as finished (2026-12-13: guesses fed the
  // latch and held live matches under "Nyss avslutade" until the next goal).
  const serverStatus = derivedStatus

  // Only infer "finished" from a score when the backend has NOT explicitly said the
  // match is running. A live match publishes a score from the first whistle (0-0 parses
  // fine), so without this guard every ongoing match is marked finished the moment its
  // feed starts reporting, and it vanishes from the Live section.
  if (
    !derivedStatus &&
    match.resultState === "available" &&
    parseFinalScore(match.result ?? undefined)
  ) {
    derivedStatus = "finished"
  }

  let matchEndedByTimeline = false
  // ALWAYS analyze timeline for halftime detection (override backend status if needed)
  {
    const canUseTimelineSignals = match.timelineAvailable !== false
    const timeline = match.matchFeed ?? []
    const hasTimelineEvents = timeline.some((event) => Boolean(event?.type || event?.description))

    // Enhanced timeline analysis for proper match state detection
    const timelineText = timeline.map(event => {
      return `${event.type || ''} ${event.description || ''}`.toLowerCase()
    }).join(' ')

    // Check for ACTUAL match end (2:a halvlek är slut means really finished)
    const matchActuallyEnded = timeline.some((event) => {
      const text = `${event.type || ''} ${event.description || ''}`.toLowerCase()
      return (
        text.includes("2:a halvlek är slut") ||
        text.includes("2:a halvlek slut") ||
        text.includes("andra halvlek är slut") ||
        text.includes("andra halvlek slut") ||
        text.includes("matchen är slut") ||
        text.includes("matchen slut") ||
        text.includes("match över") ||
        text.includes("slutresultat")
      )
    })

    // Check for halftime break - look at the LATEST event to determine current state
    const sortedTimeline = timeline
      .filter(event => event.time && (event.type || event.description))
      .sort((a, b) => {
        // Sort by time to get the latest event
        const aTime = a.time?.replace(/[^\d:]/g, '') || '0:0'
        const bTime = b.time?.replace(/[^\d:]/g, '') || '0:0'
        const aMinutes = parseInt(aTime.split(':')[0]) || 0
        const bMinutes = parseInt(bTime.split(':')[0]) || 0
        return bMinutes - aMinutes // Latest first
      })

    const latestEvent = sortedTimeline[0]
    const latestEventText = latestEvent
      ? `${latestEvent.type || ''} ${latestEvent.description || ''}`.toLowerCase()
      : ''

    // Check if the LATEST event is halftime
    const isHalftimeBreak = latestEventText.includes("1:a halvlek är slut") ||
      latestEventText.includes("1:a halvlek slut") ||
      latestEventText.includes("första halvlek är slut") ||
      latestEventText.includes("första halvlek slut")

    // Check if second half has started (means no longer in break)
    const secondHalfStarted = timeline.some((event) => {
      const text = `${event.type || ''} ${event.description || ''}`.toLowerCase()
      return (
        text.includes("2:a halvlek startades") ||
        text.includes("2:a halvlek") && text.includes("start") ||
        text.includes("andra halvlek startades") ||
        text.includes("andra halvlek") && text.includes("start")
      )
    })

    matchEndedByTimeline = canUseTimelineSignals && matchActuallyEnded
    // PRIORITY OVERRIDE: Timeline-based status always wins for halftime/finished detection
    if (canUseTimelineSignals && matchActuallyEnded) {
      derivedStatus = "finished"
    } else if (serverStatus === "finished") {
      // The server called the final whistle: a timeline without its end event yet must not
      // reopen it as halftime or live.
      derivedStatus = "finished"
    } else if (canUseTimelineSignals && isHalftimeBreak && !secondHalfStarted) {
      // OVERRIDE: Always show halftime when detected, regardless of backend status
      derivedStatus = "halftime"
    } else if (canUseTimelineSignals && secondHalfStarted) {
      // OVERRIDE: Force live when second half starts
      derivedStatus = "live"
    } else if (!derivedStatus) {
      // Fallback to timeline-based detection if backend provided no status
      if (canUseTimelineSignals && hasTimelineEvents) {
        derivedStatus = "live"
      } else {
        derivedStatus = "upcoming"
      }
    }
    // If backend provided status and no timeline override needed, keep backend status
  }

  let guardedResult = match.result ?? undefined
  let statusRegressionBlocked = false
  if (id) {
    const seen = finishedSeenAt.get(id)
    const seenTotal = scoreTotal(seen?.result)
    const incomingTotal = scoreTotal(match.result)
    if (derivedStatus === "finished") {
      // Keep the highest final we have seen; a stale "finished" copy can carry an older score.
      if (seen && seenTotal !== null && (incomingTotal === null || incomingTotal < seenTotal)) {
        guardedResult = seen.result
      } else if (seen || serverStatus === "finished" || matchEndedByTimeline) {
        finishedSeenAt.set(id, { at: seen?.at ?? Date.now(), result: match.result ?? seen?.result })
      }
    } else if (
      seen &&
      (derivedStatus === "live" || derivedStatus === "halftime" || derivedStatus === "upcoming") &&
      finishedReopenBlocked(seen, match.result)
    ) {
      derivedStatus = "finished"
      statusRegressionBlocked = true
      guardedResult = seen.result ?? guardedResult
    } else if (seen) {
      // Genuinely reopened with new goals: trust the backend again.
      finishedSeenAt.delete(id)
    }
  }

  return {
    id,
    homeTeam: match.home,
    awayTeam: match.away,
    teamType,
    squad: match.squad ?? null,
    winChance: typeof match.winChance === "number" ? match.winChance : null,
    expectedScore: match.expectedScore ?? null,
    scoutOdds: match.scoutOdds ?? null,
    opponent,
    normalizedTeam,
    date: parsedDate,
    displayDate: match.display?.dateCard ?? formatDisplayDate(parsedDate),
    time: match.display?.time ?? match.time ?? undefined,
    venue: mapVenueIdToName(match.venue ?? match.arena),
    series: match.series ?? undefined,
    infoUrl: match.infoUrl ?? undefined,
    result: guardedResult,
    isHome: derivedIsHome,
    playUrl: match.playUrl && match.playUrl !== "null" ? match.playUrl : undefined,
    matchStatus: derivedStatus,
    matchFeed: match.matchFeed ?? undefined,
    isHalftime: derivedStatus === "halftime",
    apiMatchId: apiId ? String(apiId) : undefined,
    provider: match.provider,
    providerType: match.providerType,
    startTimestamp: typeof match.startTimestamp === "number" ? match.startTimestamp : parsedDate.getTime(),
    timelineAvailable: match.timelineAvailable ?? match.dataAvailability?.timeline,
    eventsAvailable: match.eventsAvailable ?? match.dataAvailability?.events,
    liveEventFeed: match.liveEventFeed ?? match.dataAvailability?.liveEventFeed,
    scoreUpdateAvailable: match.scoreUpdateAvailable ?? match.dataAvailability?.scoreUpdates,
    liveScoreAvailable: match.liveScoreAvailable,
    timelineMode: match.timelineMode,
    timelineUnavailableReason: match.timelineUnavailableReason ?? null,
    hasStream: match.hasStream ?? match.dataAvailability?.stream ?? Boolean(match.playUrl),
    streamLive: typeof match.streamLive === "boolean" ? match.streamLive : null,
    streamProvider: match.streamProvider ?? match.dataAvailability?.streamProvider ?? null,
    statusLabel: statusRegressionBlocked
      ? buildStatusLabel(derivedStatus)
      : match.statusLabel ?? match.display?.statusLabel ?? buildStatusLabel(derivedStatus),
    resultState: match.resultState ?? match.dataAvailability?.resultState,
    display: match.display,
    presentation: match.presentation,
    dataAvailability: match.dataAvailability,
    homeScore: typeof match.homeScore === "number" ? match.homeScore : undefined,
    awayScore: typeof match.awayScore === "number" ? match.awayScore : undefined,
  }
}

const normalizeMatches = (matches: ApiMatch[]) =>
  matches
    .map(normalizeMatch)
    .filter((match): match is NormalizedMatch => Boolean(match))

const compareMatchesByDateAsc = compareMatchesByDateAscStable
const compareMatchesByDateDesc = compareMatchesByDateDescStable

const sortMatchesAscending = (matches: NormalizedMatch[]) => [...matches].sort(compareMatchesByDateAsc)
const sortMatchesDescending = (matches: NormalizedMatch[]) => [...matches].sort(compareMatchesByDateDesc)

const dedupeNormalizedMatches = (matches: NormalizedMatch[]) => {
  const seen = new Set<string>()
  return matches.filter((match) => {
    if (seen.has(match.id)) {
      return false
    }
    seen.add(match.id)
    return true
  })
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

// Ultra-fast cache system with match preservation
const memoryCache = new Map<string, { data: EnhancedMatchData; timestamp: number; version: number }>()
const CACHE_DURATION = 50 // Ultra-fast 50ms for maximum responsiveness

// Track latest match states to prevent regression
const latestMatchStates = new Map<string, {
  result: string | undefined
  feedLength: number
  lastEventTime: string
  timestamp: number
}>()

const sharedMatchCache = new Map<string, SharedMatchCacheEntry>()
const sharedFetchPromises = new Map<string, Promise<SharedMatchCacheEntry>>()

const isLiveMatch = (match: NormalizedMatch) =>
  match.matchStatus === "live" || match.matchStatus === "halftime"

const buildGroupedFeed = (matches: NormalizedMatch[]) => ({
  live: dedupeNormalizedMatches(matches.filter((match) => isLiveMatch(match))).sort(compareMatchesByDateAsc),
  upcoming: dedupeNormalizedMatches(matches.filter((match) => match.matchStatus === "upcoming")).sort(compareMatchesByDateAsc),
  finished: dedupeNormalizedMatches(matches.filter((match) => match.matchStatus === "finished")).sort(compareMatchesByDateDesc),
})

const buildEnhancedMatchData = (entry: SharedMatchCacheEntry, dataType: DataType): EnhancedMatchData => {
  const matches =
    dataType === "old"
      ? entry.old
      : dataType === "live"
        ? entry.current.filter(isLiveMatch)
        : entry.current

  return {
    matches,
    recentResults: entry.recentResults,
    groupedFeed: entry.groupedFeed,
    sources: entry.sources,
    window: entry.window,
  }
}

const dedupeApiMatches = (matches: ApiMatch[]) => {
  const seenIds = new Set<string>()

  return matches.filter((match) => {
    const key = match.id ?? match.matchId
    if (key === undefined || key === null) {
      return true
    }

    const normalizedKey = String(key)
    if (seenIds.has(normalizedKey)) {
      return false
    }

    seenIds.add(normalizedKey)
    return true
  })
}

const recordLatestMatchState = (match: NormalizedMatch) => {
  const currentState = latestMatchStates.get(match.id)
  const newFeedLength = match.matchFeed?.length || 0
  const newResult = match.result || ""
  const newLastEventTime = match.matchFeed?.[0]?.time || ""

  if (
    !currentState ||
    newFeedLength >= currentState.feedLength ||
    (newResult !== currentState.result && newResult !== "0-0" && newResult !== "0–0")
  ) {
    latestMatchStates.set(match.id, {
      result: newResult,
      feedLength: newFeedLength,
      lastEventTime: newLastEventTime,
      timestamp: Date.now(),
    })
  }
}

const updateLatestMatchStates = (matches: NormalizedMatch[]) => {
  matches.forEach(recordLatestMatchState)
}

// Version counter for cache entries
let cacheVersion = 0

const applyEntryToCaches = (entry: SharedMatchCacheEntry, endpoints: string[] = [getDataEndpoint()]) => {
  updateLatestMatchStates([...entry.current, ...entry.old])
  const version = ++cacheVersion
  endpoints.forEach((endpoint) => {
    sharedMatchCache.set(endpoint, entry)
    ;(["liveUpcoming", "live", "old"] as DataType[]).forEach((dataType) => {
      const cacheKey = `${dataType}-${endpoint}`
      memoryCache.set(cacheKey, {
        data: buildEnhancedMatchData(entry, dataType),
        timestamp: Date.now(),
        version,
      })
    })
  })
}

const resolveCurrentMatchPayload = (payload: any): ApiMatch[] => {
  const normalizeIncomingMatch = (match: any): ApiMatch => {
    const fallbackTimeline = resolvePreferredTimeline(match)

    return {
      ...match,
      id: match?.id ?? match?.matchId,
      matchId: match?.matchId ?? match?.id,
      home: match?.home ?? match?.homeTeam ?? "",
      away: match?.away ?? match?.awayTeam ?? "",
      matchFeed: fallbackTimeline,
    }
  }

  const normalizeList = (input: unknown): ApiMatch[] =>
    Array.isArray(input) ? input.map((match) => normalizeIncomingMatch(match)) : []

  if (!payload) {
    return []
  }

  if (Array.isArray(payload.current)) {
    return normalizeList(payload.current)
  }
  if (Array.isArray(payload.currentMatches)) {
    return normalizeList(payload.currentMatches)
  }
  if (payload.grouped && (Array.isArray(payload.grouped.live) || Array.isArray(payload.grouped.upcoming) || Array.isArray(payload.grouped.finished))) {
    return dedupeApiMatches([
      ...normalizeList(payload.grouped.live),
      ...normalizeList(payload.grouped.upcoming),
      ...normalizeList(payload.grouped.finished),
    ])
  }
  if (Array.isArray(payload.liveUpcoming)) {
    return normalizeList(payload.liveUpcoming)
  }
  if (Array.isArray(payload.live)) {
    return normalizeList(payload.live)
  }
  if (Array.isArray(payload.matches)) {
    return normalizeList(payload.matches).filter((match) => {
      const status = normalizeStatusValue(match.matchStatus)
      return status !== "finished"
    })
  }
  if (Array.isArray(payload)) {
    return normalizeList(payload)
  }

  return []
}

const resolveOldMatchPayload = (payload: any): ApiMatch[] => {
  const normalizeIncomingMatch = (match: any): ApiMatch => {
    const fallbackTimeline = resolvePreferredTimeline(match)

    return {
      ...match,
      id: match?.id ?? match?.matchId,
      matchId: match?.matchId ?? match?.id,
      home: match?.home ?? match?.homeTeam ?? "",
      away: match?.away ?? match?.awayTeam ?? "",
      matchFeed: fallbackTimeline,
    }
  }

  const normalizeList = (input: unknown): ApiMatch[] =>
    Array.isArray(input) ? input.map((match) => normalizeIncomingMatch(match)) : []

  if (!payload) {
    return []
  }

  if (Array.isArray(payload.old)) {
    return dedupeApiMatches(normalizeList(payload.old))
  }
  if (Array.isArray(payload.matches)) {
    return normalizeList(payload.matches)
      .filter((match) => normalizeStatusValue(match.matchStatus) === "finished")
  }

  return []
}

const resolveRecentResultsPayload = (payload: any): ApiMatch[] => {
  const normalizeIncomingMatch = (match: any): ApiMatch => {
    const fallbackTimeline = resolvePreferredTimeline(match)

    return {
      ...match,
      id: match?.id ?? match?.matchId,
      matchId: match?.matchId ?? match?.id,
      home: match?.home ?? match?.homeTeam ?? "",
      away: match?.away ?? match?.awayTeam ?? "",
      matchFeed: fallbackTimeline,
    }
  }

  const normalizeList = (input: unknown): ApiMatch[] =>
    Array.isArray(input) ? input.map((match) => normalizeIncomingMatch(match)) : []

  if (Array.isArray(payload?.recentResults)) {
    return dedupeApiMatches(normalizeList(payload.recentResults))
  }

  if (Array.isArray(payload?.recentFinished)) {
    return dedupeApiMatches(normalizeList(payload.recentFinished))
  }

  return []
}

const FULL_POLL_INTERVAL_MS = 10_000
const EVENT_POLL_INTERVAL_MS = 5_000
const LAST_EVENT_ID_STORAGE_KEY = "matcher_last_event_id"
const CHANNEL_ENDPOINT = getDataEndpoint()
type MatchChannelPayload = {
  current: NormalizedMatch[]
  old: NormalizedMatch[]
  groupedFeed: {
    live: NormalizedMatch[]
    upcoming: NormalizedMatch[]
    finished: NormalizedMatch[]
  }
  recentResults: NormalizedMatch[]
  sources?: MatchSources
  window?: MatchWindow
  lastUpdated: string | null
}

type ConnectionState = {
  isConnected: boolean
  hasData: boolean
}


const createMatchDataChannel = () => {
  const isBrowser = typeof window !== "undefined"
  let fullPollTimer: ReturnType<typeof setInterval> | null = null
  let eventPollTimer: ReturnType<typeof setInterval> | null = null
  let isPolling = false
  let fullPollInFlight = false
  let eventPollInFlight = false
  // First paint comes from SSR initialData; live data comes from WS/poll.
  // (A previous localStorage cache layer was removed — it flashed a stale,
  // differently-ordered result set on reload before the live data replaced it.)
  let latestEntry: SharedMatchCacheEntry | null = sharedMatchCache.get(CHANNEL_ENDPOINT) ?? null
  let lastEventId: string | number | null = null
  let lastUpdated: string | null = latestEntry?.lastUpdated ?? null

  let currentMatches: NormalizedMatch[] = []
  let oldMatches: NormalizedMatch[] = []

  const matchMap = new Map<string, NormalizedMatch>()
  const rawMatchStore = new Map<string, ApiMatch>()
  const apiIdToNormalizedId = new Map<string, string>()
  const matchEventIds = new Map<string, Set<string>>()

  const subscribers = new Set<(payload: MatchChannelPayload) => void>()
  const connectionListeners = new Set<(state: ConnectionState) => void>()

  let latestPayload: MatchChannelPayload | null = null
  let isConnected = false
  let hasData = false
  let pendingFrame: number | null = null

  const loadStoredLastEventId = () => {
    if (!isBrowser) {
      return null
    }
    const raw = window.localStorage.getItem(LAST_EVENT_ID_STORAGE_KEY)
    if (!raw) {
      return null
    }
    const parsed = Number.parseInt(raw, 10)
    if (!Number.isFinite(parsed) || parsed <= 0) {
      return null
    }
    return parsed
  }

  const persistLastEventId = (value: string | number | null | undefined) => {
    if (value === null || typeof value === "undefined") {
      return
    }
    const numeric = Number(value)
    if (!Number.isFinite(numeric) || numeric <= 0) {
      return
    }
    lastEventId = numeric
    if (isBrowser) {
      window.localStorage.setItem(LAST_EVENT_ID_STORAGE_KEY, String(numeric))
    }
  }

  lastEventId = loadStoredLastEventId()

  type DeltaMatchUpdate = {
    type: "insert" | "update" | "delete"
    match?: ApiMatch
    matchId?: string | number
    changes?: Partial<ApiMatch>
  }

  const getEventFingerprint = (event: MatchFeedEvent) => {
    if (event.eventId !== undefined && event.eventId !== null) {
      return String(event.eventId)
    }
    if (event.time || event.type || event.description) {
      return `${event.time ?? ""}|${event.type ?? ""}|${event.description ?? ""}|${event.homeScore ?? ""}-${event.awayScore ?? ""}`
    }
    return undefined
  }

  // The list snapshot carries Profixio's copy of each event (no eventId) while live deltas
  // carry our database copy (with eventId), so their fingerprints never match and the same
  // goal was appended twice. This key ignores ids, so both copies meet; player and score
  // keep apart distinct events at the same second (e.g. two players activated at once).
  const getEventContentKey = (event: MatchFeedEvent) => {
    if (!event.time || !event.type) return undefined
    const part = (value?: string | number | null) => String(value ?? "").trim().toLowerCase()
    // Secretariat comments share one type and often a frozen clock; their text tells them apart.
    const text = part(event.type) === "kommentar" ? part(event.description) : ""
    return `c:${part(event.time)}|${part(event.type)}|${part(event.team)}|${part(event.player)}|${part(event.playerNumber)}|${part(event.homeScore)}-${part(event.awayScore)}|${text}`
  }

  const parseEventTimeToMinutes = (value?: string) => {
    if (!value) {
      return 0
    }
    const normalized = value.replace(/[^\d:+]/g, "")
    if (!normalized) {
      return 0
    }
    const [primary, overtime] = normalized.split("+")
    const [minutes] = (primary ?? "").split(":")
    const base = Number.parseInt(minutes ?? "0", 10)
    const extra = Number.parseInt(overtime ?? "0", 10)
    const safeBase = Number.isNaN(base) ? 0 : base
    const safeExtra = Number.isNaN(extra) ? 0 : extra
    return safeBase + safeExtra
  }

  const compareFeedEvents = (a: MatchFeedEvent, b: MatchFeedEvent) =>
    parseEventTimeToMinutes(b.time) - parseEventTimeToMinutes(a.time)

  const getNormalizedIdFromMatchId = (matchId?: string | number) => {
    if (!matchId) {
      return undefined
    }
    const normalizedMatchId = String(matchId)
    if (matchMap.has(normalizedMatchId)) {
      return normalizedMatchId
    }
    return apiIdToNormalizedId.get(normalizedMatchId)
  }

  const cacheEventIdsForMatch = (match: NormalizedMatch) => {
    const ids = new Set<string>()
    ;(match.matchFeed ?? []).forEach((event) => {
      const fingerprint = getEventFingerprint(event)
      if (fingerprint) {
        ids.add(fingerprint)
      }
      const contentKey = getEventContentKey(event)
      if (contentKey) {
        ids.add(contentKey)
      }
    })
    if (ids.size > 0) {
      matchEventIds.set(match.id, ids)
    } else {
      matchEventIds.delete(match.id)
    }
  }

  const registerMatch = (match: NormalizedMatch, raw: ApiMatch) => {
    matchMap.set(match.id, match)
    rawMatchStore.set(match.id, raw)
    const apiId = raw.id ?? match.apiMatchId
    if (apiId) {
      apiIdToNormalizedId.set(String(apiId), match.id)
    }
    cacheEventIdsForMatch(match)
  }

  const removeMatchById = (normalizedId: string) => {
    matchMap.delete(normalizedId)
    rawMatchStore.delete(normalizedId)
    matchEventIds.delete(normalizedId)
    apiIdToNormalizedId.forEach((value, key) => {
      if (value === normalizedId) {
        apiIdToNormalizedId.delete(key)
      }
    })
    currentMatches = currentMatches.filter((match) => match.id !== normalizedId)
    oldMatches = oldMatches.filter((match) => match.id !== normalizedId)
  }

  const insertIntoSortedList = (
    list: NormalizedMatch[],
    match: NormalizedMatch,
    comparator: (a: NormalizedMatch, b: NormalizedMatch) => number,
  ) => {
    const filtered = list.filter((item) => item.id !== match.id)
    const next = [...filtered, match]
    next.sort(comparator)
    return next
  }

  const updateMatchCollections = (match: NormalizedMatch) => {
    currentMatches = currentMatches.filter((item) => item.id !== match.id)
    oldMatches = oldMatches.filter((item) => item.id !== match.id)

    if (match.matchStatus === "finished") {
      oldMatches = insertIntoSortedList(oldMatches, match, compareMatchesByDateDesc)
    } else {
      currentMatches = insertIntoSortedList(currentMatches, match, compareMatchesByDateAsc)
    }
  }

  const reconstructApiMatch = (match: NormalizedMatch): ApiMatch => ({
    id: match.apiMatchId ?? match.id,
    home: match.homeTeam,
    away: match.awayTeam,
    // Local-date formatting, NOT toISOString: UTC conversion shifts dates before
    // 02:00 Stockholm (and midnight-normalized dates) one day back, which changes
    // the composite match id and remounts the card on the first WS delta.
    date: `${match.date.getFullYear()}-${String(match.date.getMonth() + 1).padStart(2, "0")}-${String(match.date.getDate()).padStart(2, "0")}`,
    time: match.time ?? undefined,
    result: match.result ?? undefined,
    venue: match.venue ?? undefined,
    series: match.series ?? undefined,
    playUrl: match.playUrl ?? undefined,
    infoUrl: match.infoUrl ?? undefined,
    matchStatus: match.matchStatus ?? undefined,
    matchFeed: match.matchFeed ?? undefined,
    teamType: match.teamType,
    squad: match.squad ?? null,
    winChance: typeof match.winChance === "number" ? match.winChance : null,
    expectedScore: match.expectedScore ?? null,
    scoutOdds: match.scoutOdds ?? null,
    opponent: match.opponent,
    isHome: match.isHome,
    provider: match.provider,
    providerType: match.providerType,
    startTimestamp: match.startTimestamp,
    timelineAvailable: match.timelineAvailable,
    eventsAvailable: match.eventsAvailable,
    liveEventFeed: match.liveEventFeed,
    scoreUpdateAvailable: match.scoreUpdateAvailable,
    liveScoreAvailable: match.liveScoreAvailable,
    timelineMode: match.timelineMode,
    timelineUnavailableReason: match.timelineUnavailableReason,
    hasStream: match.hasStream,
    streamLive: match.streamLive,
    streamProvider: match.streamProvider,
    statusLabel: match.statusLabel,
    resultState: match.resultState,
    display: match.display,
    presentation: match.presentation,
    dataAvailability: match.dataAvailability,
    homeScore: match.homeScore,
    awayScore: match.awayScore,
    homeImg: undefined,
    awayImg: undefined,
  })

  const hydrateFromEntry = (entry: SharedMatchCacheEntry | null) => {
    matchMap.clear()
    rawMatchStore.clear()
    apiIdToNormalizedId.clear()
    matchEventIds.clear()

    if (!entry) {
      currentMatches = []
      oldMatches = []
      lastUpdated = null
      updatePayload()
      updateConnectionState({ hasData: false })
      return
    }

    const normalizedCurrent = sortMatchesAscending(entry.current)
    const normalizedOld = sortMatchesDescending(entry.old)

    currentMatches = normalizedCurrent
    oldMatches = normalizedOld

    normalizedCurrent.forEach((match) => registerMatch(match, reconstructApiMatch(match)))
    normalizedOld.forEach((match) => registerMatch(match, reconstructApiMatch(match)))

    lastUpdated = entry.lastUpdated ?? null
    updatePayload()
    updateConnectionState({ hasData: currentMatches.length > 0 || oldMatches.length > 0 })
  }

  const normalizeAndRegisterMatches = (matches: ApiMatch[]) => {
    const normalized: NormalizedMatch[] = []
    matches.forEach((raw) => {
      const match = normalizeMatch(raw)
      if (match) {
        normalized.push(match)
        registerMatch(match, raw)
      }
    })
    return normalized
  }

  const updatePayload = () => {
    latestPayload = {
      current: currentMatches,
      old: oldMatches,
      groupedFeed: latestEntry?.groupedFeed ?? buildGroupedFeed(currentMatches),
      recentResults: latestEntry?.recentResults ?? [],
      sources: latestEntry?.sources,
      window: latestEntry?.window,
      lastUpdated,
    }
  }

  const notifySubscribers = () => {
    if (!latestPayload) {
      return
    }
    subscribers.forEach((subscriber) => subscriber(latestPayload!))
  }

  const scheduleSubscriberNotification = () => {
    if (pendingFrame !== null) {
      return
    }
    const raf =
      typeof globalThis.requestAnimationFrame === "function"
        ? globalThis.requestAnimationFrame.bind(globalThis)
        : (callback: FrameRequestCallback) => globalThis.setTimeout(callback, 16)

    pendingFrame = raf(() => {
      pendingFrame = null
      notifySubscribers()
    })
  }

  const notifyConnectionState = () => {
    const state = { isConnected, hasData }
    connectionListeners.forEach((listener) => listener(state))
  }

  const updateConnectionState = (changes: Partial<ConnectionState>) => {
    let changed = false
    if (typeof changes.isConnected === "boolean" && changes.isConnected !== isConnected) {
      isConnected = changes.isConnected
      changed = true
    }
    if (typeof changes.hasData === "boolean" && changes.hasData !== hasData) {
      hasData = changes.hasData
      changed = true
    }
    if (changed) {
      notifyConnectionState()
    }
  }

  hydrateFromEntry(latestEntry)

  const applyMatchUpdate = (update: DeltaMatchUpdate) => {
    if (update.type === "delete") {
      const normalizedId = getNormalizedIdFromMatchId(update.matchId)
      if (!normalizedId) {
        return false
      }
      removeMatchById(normalizedId)
      return true
    }

    const normalizedFromMatch = update.match ? normalizeMatch(update.match) : undefined
    const existingNormalizedId =
      normalizedFromMatch?.id ?? (update.matchId ? getNormalizedIdFromMatchId(update.matchId) : undefined)
    const existingRaw = existingNormalizedId ? rawMatchStore.get(existingNormalizedId) : undefined

    const mergedRaw: ApiMatch = {
      ...(existingRaw ?? {}),
      ...(update.match ?? {}),
      ...(update.changes ?? {}),
    }

    if (!mergedRaw.date || !mergedRaw.teamType || !mergedRaw.opponent) {
      return false
    }

    const normalizedMatch = normalizeMatch(mergedRaw)
    if (!normalizedMatch) {
      return false
    }

    if (existingNormalizedId) {
      removeMatchById(existingNormalizedId)
    }

    registerMatch(normalizedMatch, mergedRaw)
    updateMatchCollections(normalizedMatch)
    return true
  }

  const mergeMatchFeed = (existing: MatchFeedEvent[] | undefined, additions: MatchFeedEvent[]) => {
    const combined = [...(existing ?? []), ...additions]
    combined.sort(compareFeedEvents)
    return combined
  }

  const applyMatchEvent = (event: MatchFeedEvent) => {
    const normalizedId = getNormalizedIdFromMatchId(event.matchId)
    if (!normalizedId) {
      return false
    }
    const existingMatch = matchMap.get(normalizedId)
    if (!existingMatch) {
      return false
    }

    const fingerprint = getEventFingerprint(event)
    const contentKey = getEventContentKey(event)
    const seen = matchEventIds.get(normalizedId)
    // A correction in place: an event id we already hold arrives again with other content (a
    // 4 minute suspension changed to 2). It replaces the old copy instead of being dropped as seen.
    const incomingId = Number(event.eventId)
    const sameIdIndex =
      Number.isFinite(incomingId) && incomingId > 0 && Array.isArray(existingMatch.matchFeed)
        ? existingMatch.matchFeed.findIndex((existing) => Number(existing.eventId) === incomingId)
        : -1
    if (sameIdIndex >= 0) {
      const held = existingMatch.matchFeed![sameIdIndex]
      if (JSON.stringify(held.payload ?? null) === JSON.stringify(event.payload ?? null)) {
        return false
      }
    } else if ((fingerprint && seen?.has(fingerprint)) || (contentKey && seen?.has(contentKey))) {
      return false
    }

    const normalizedEvent: MatchFeedEvent = {
      ...event,
      matchId: event.matchId ?? existingMatch.apiMatchId,
      description:
        event.payload?.description?.toString().trim() ||
        event.description?.toString().trim() ||
        event.type?.toString().trim() ||
        "Händelse",
      type: event.type ?? "Händelse",
      time: event.time ?? "",
    }

    const updatedFeed = mergeMatchFeed(
      sameIdIndex >= 0 ? existingMatch.matchFeed!.filter((_, index) => index !== sameIdIndex) : existingMatch.matchFeed,
      [normalizedEvent],
    )
    const nextHomeScore = normalizedEvent.homeScore ?? undefined
    const nextAwayScore = normalizedEvent.awayScore ?? undefined
    // Events are replayed, not just streamed: the server's timeline backfill re-emits a
    // whole match feed with fresh event ids long after the final whistle, and a
    // reconnect replays from the last id we stored. Applying those scores blindly
    // rewrote settled results back to an intermediate score, most visibly 0-0 from the
    // opening event. So: never touch the score of a match the server calls finished, and
    // for a live match only accept a score that has not gone backwards.
    const parseScoreTotal = (value?: string | null) => {
      const parsed = (value ?? "").match(/(\d+)\s*[-–—]\s*(\d+)/)
      if (!parsed) return null
      const total = Number.parseInt(parsed[1], 10) + Number.parseInt(parsed[2], 10)
      return Number.isFinite(total) ? total : null
    }
    let nextResult = existingMatch.result
    if (
      existingMatch.matchStatus !== "finished" &&
      typeof nextHomeScore === "number" &&
      typeof nextAwayScore === "number"
    ) {
      const currentTotal = parseScoreTotal(existingMatch.result)
      if (currentTotal === null || nextHomeScore + nextAwayScore >= currentTotal) {
        nextResult = `${nextHomeScore}–${nextAwayScore}`
      }
    }

    const updatedMatch = {
      ...existingMatch,
      matchFeed: updatedFeed,
      result: nextResult,
    }
    registerMatch(updatedMatch, reconstructApiMatch(updatedMatch))
    updateMatchCollections(updatedMatch)

    if (fingerprint || contentKey) {
      const nextSet = seen ? new Set(seen) : new Set<string>()
      if (fingerprint) nextSet.add(fingerprint)
      if (contentKey) nextSet.add(contentKey)
      matchEventIds.set(normalizedId, nextSet)
    }

    return true
  }

  // Events the secretariat deleted or rewrote in Profixio (a red card entered by mistake). Drop
  // them from the accumulated feed together with Profixio's id-less copy of the same moment;
  // registerMatch rebuilds the dedupe keys, so the corrected event is let in afterwards.
  const applyRemovedEvents = (removed: Array<{ matchId?: string | number; eventId?: string | number }>) => {
    const idsByMatch = new Map<string, Set<string>>()
    removed.forEach((entry) => {
      const normalizedId = getNormalizedIdFromMatchId(entry?.matchId)
      if (!normalizedId || entry?.eventId === undefined || entry.eventId === null) return
      const ids = idsByMatch.get(normalizedId) ?? new Set<string>()
      ids.add(String(entry.eventId))
      idsByMatch.set(normalizedId, ids)
    })

    let changed = false
    idsByMatch.forEach((ids, normalizedId) => {
      const existingMatch = matchMap.get(normalizedId)
      const feed = existingMatch?.matchFeed
      if (!existingMatch || !Array.isArray(feed) || feed.length === 0) return
      const hasId = (event: MatchFeedEvent) => event.eventId !== undefined && event.eventId !== null
      const isRemoved = (event: MatchFeedEvent) => hasId(event) && ids.has(String(event.eventId))
      const removedKeys = new Set<string>()
      feed.forEach((event) => {
        const key = isRemoved(event) ? getEventContentKey(event) : undefined
        if (key) removedKeys.add(key)
      })
      const nextFeed = feed.filter((event) => {
        if (isRemoved(event)) return false
        const key = hasId(event) ? undefined : getEventContentKey(event)
        return !(key && removedKeys.has(key))
      })
      if (nextFeed.length === feed.length) return
      const updatedMatch = { ...existingMatch, matchFeed: nextFeed }
      registerMatch(updatedMatch, reconstructApiMatch(updatedMatch))
      updateMatchCollections(updatedMatch)
      changed = true
    })
    return changed
  }

  // Replay of events Profixio corrected in place while we were offline (same id, new penalty).
  // Only replaces a copy we already hold: a replayed old event must never be added to a feed
  // that does not have it.
  const applyCorrectedEvents = (corrected: MatchFeedEvent[]) => {
    let changed = false
    corrected.forEach((event) => {
      const normalizedId = getNormalizedIdFromMatchId(event?.matchId)
      const feed = normalizedId ? matchMap.get(normalizedId)?.matchFeed : undefined
      const id = Number(event?.eventId)
      if (!Array.isArray(feed) || !Number.isFinite(id) || id <= 0) return
      if (!feed.some((existing) => Number(existing.eventId) === id)) return
      if (applyMatchEvent(event)) changed = true
    })
    return changed
  }

  const handleSnapshot = (payload: any) => {
    // Snapshots (connect + 60s safety poll) carry stripped list payloads: live
    // matches lack the full matchFeed that deltas have accumulated client-side.
    // Save the richer feeds and dedupe fingerprints so the rebuild below can't
    // regress live matches to a poorer state once a minute.
    const previousLiveFeeds = new Map<string, MatchFeedEvent[]>()
    matchMap.forEach((match, id) => {
      if ((match.matchStatus === "live" || match.matchStatus === "halftime") && Array.isArray(match.matchFeed) && match.matchFeed.length > 0) {
        previousLiveFeeds.set(id, match.matchFeed)
      }
    })
    const previousEventIds = new Map(matchEventIds)

    matchMap.clear()
    rawMatchStore.clear()
    apiIdToNormalizedId.clear()
    matchEventIds.clear()

    const normalizedCurrent = normalizeAndRegisterMatches(resolveCurrentMatchPayload(payload))
    const normalizedOld = normalizeAndRegisterMatches(resolveOldMatchPayload(payload))

    // Restore accumulated live feeds when the snapshot's copy is poorer, and
    // merge back dedupe fingerprints so the next delta's events don't re-append
    // as duplicates on top of the rebuilt state.
    normalizedCurrent.forEach((match) => {
      if (match.matchStatus !== "live" && match.matchStatus !== "halftime") return
      const savedFeed = previousLiveFeeds.get(match.id)
      if (savedFeed && savedFeed.length > (Array.isArray(match.matchFeed) ? match.matchFeed.length : 0)) {
        match.matchFeed = savedFeed
      }
      const savedIds = previousEventIds.get(match.id)
      if (savedIds && savedIds.size > 0) {
        const merged = new Set(matchEventIds.get(match.id) ?? [])
        savedIds.forEach((fp) => merged.add(fp))
        matchEventIds.set(match.id, merged)
      }
    })
    const normalizedRecentResults = sortMatchesDescending(
      dedupeNormalizedMatches(normalizeMatches(resolveRecentResultsPayload(payload))),
    )

    currentMatches = sortMatchesAscending(normalizedCurrent)
    oldMatches = sortMatchesDescending(normalizedOld)

    lastUpdated = typeof payload?.lastUpdated === "string" ? payload.lastUpdated : null
    persistLastEventId(payload?.lastEventId)

    latestEntry = {
      current: currentMatches,
      old: oldMatches,
      groupedFeed: buildGroupedFeed(currentMatches),
      recentResults: normalizedRecentResults,
      sources: payload?.sources,
      window: payload?.window,
      lastUpdated,
      timestamp: Date.now(),
    }

    applyEntryToCaches(latestEntry, [CHANNEL_ENDPOINT])
    updatePayload()
    updateConnectionState({ hasData: currentMatches.length > 0 || oldMatches.length > 0 })
    scheduleSubscriberNotification()
  }

  const handleDelta = (payload: any) => {
    const updates = Array.isArray(payload?.matchUpdates) ? payload.matchUpdates : []
    const events = Array.isArray(payload?.events) ? payload.events : []
    let changed = false

    updates.forEach((update: DeltaMatchUpdate) => {
      if (applyMatchUpdate(update)) {
        changed = true
      }
    })

    // Before the new events: a corrected event shares its content key with the one it replaces.
    if (Array.isArray(payload?.removedEvents) && payload.removedEvents.length > 0 && applyRemovedEvents(payload.removedEvents)) {
      changed = true
    }

    if (Array.isArray(payload?.correctedEvents) && payload.correctedEvents.length > 0 && applyCorrectedEvents(payload.correctedEvents)) {
      changed = true
    }

    events.forEach((event: MatchFeedEvent) => {
      if (applyMatchEvent(event)) {
        changed = true
      }
    })

    persistLastEventId(payload?.lastEventId)

    if (!changed) {
      return
    }

    lastUpdated = typeof payload?.serverTime === "string" ? payload.serverTime : lastUpdated

    latestEntry = {
      current: currentMatches,
      old: oldMatches,
      groupedFeed: buildGroupedFeed(currentMatches),
      recentResults: latestEntry?.recentResults ?? [],
      sources: latestEntry?.sources,
      window: latestEntry?.window,
      lastUpdated,
      timestamp: Date.now(),
    }

    applyEntryToCaches(latestEntry, [CHANNEL_ENDPOINT])
    updatePayload()
    updateConnectionState({ hasData: currentMatches.length > 0 || oldMatches.length > 0 })
    scheduleSubscriberNotification()
  }

  const handleMissedEvents = (payload: any) => {
    const events = Array.isArray(payload?.events) ? payload.events : []
    let changed = false

    // Removals we were not connected to hear (same order as in handleDelta).
    if (Array.isArray(payload?.removedEvents) && payload.removedEvents.length > 0 && applyRemovedEvents(payload.removedEvents)) {
      changed = true
    }

    if (Array.isArray(payload?.correctedEvents) && payload.correctedEvents.length > 0 && applyCorrectedEvents(payload.correctedEvents)) {
      changed = true
    }

    events.forEach((event: MatchFeedEvent) => {
      if (applyMatchEvent(event)) {
        changed = true
      }
    })

    persistLastEventId(payload?.lastEventId)

    if (!changed) {
      return
    }

    lastUpdated = typeof payload?.serverTime === "string" ? payload.serverTime : lastUpdated

    latestEntry = {
      current: currentMatches,
      old: oldMatches,
      groupedFeed: buildGroupedFeed(currentMatches),
      recentResults: latestEntry?.recentResults ?? [],
      sources: latestEntry?.sources,
      window: latestEntry?.window,
      lastUpdated,
      timestamp: Date.now(),
    }

    applyEntryToCaches(latestEntry, [CHANNEL_ENDPOINT])
    updatePayload()
    updateConnectionState({ hasData: currentMatches.length > 0 || oldMatches.length > 0 })
    scheduleSubscriberNotification()
  }

  const pollFull = async () => {
    if (!isBrowser || fullPollInFlight || isPageHidden()) {
      return
    }
    fullPollInFlight = true
    try {
      const response = await apiFetch(CHANNEL_ENDPOINT, {
        cache: "no-store",
        headers: { Accept: "application/json" },
      })
      if (!response.ok) {
        throw new Error(`pollFull failed (${response.status})`)
      }
      const payload = await response.json()
      handleSnapshot(payload)
      updateConnectionState({ isConnected: true })
    } catch (error) {
      updateConnectionState({ isConnected: false })
      console.warn("pollFull matcher/data failed", error)
    } finally {
      fullPollInFlight = false
    }
  }

  const pollEvents = async () => {
    if (!isBrowser || eventPollInFlight || isPageHidden()) {
      return
    }
    eventPollInFlight = true
    try {
      const since = Number(lastEventId) > 0 ? Number(lastEventId) : 0
      const response = await apiFetch(`/matcher/events?since=${since}&limit=500`, {
        cache: "no-store",
        headers: { Accept: "application/json" },
      })
      if (!response.ok) {
        throw new Error(`pollEvents failed (${response.status})`)
      }
      const payload = await response.json()
      handleMissedEvents(payload)
    } catch (error) {
      console.warn("pollEvents matcher/events failed", error)
    } finally {
      eventPollInFlight = false
    }
  }

  // --- WebSocket push channel (primary). Polling stays as fallback. ---
  // The backend pushes `snapshot` on connect, then `delta`/`missed_events`;
  // those map 1:1 onto the handlers above. While the socket is open the fast
  // poll timers no-op; a slow safety full-poll still runs to refresh fields
  // deltas don't carry (recentResults, sources) and to self-heal silently.
  const WS_RECONNECT_MIN_MS = 1_000
  const WS_RECONNECT_MAX_MS = 15_000
  const SAFETY_POLL_EVERY_N_TICKS = 6 // 6 × 10s = one full poll per minute while WS is healthy
  let ws: LiveSocket | null = null
  let wsWanted = false
  let wsReconnectDelay = WS_RECONNECT_MIN_MS
  let wsReconnectTimer: ReturnType<typeof setTimeout> | null = null
  let fullPollTick = 0

  const wsIsOpen = () => ws !== null && ws.readyState === LiveSocket.OPEN

  // Encrypted live channel (www.harnosandshf.se/_v/ws); only the query is ours to set.
  const buildWsQuery = () => (Number(lastEventId) > 0 ? `sinceEventId=${Number(lastEventId)}` : "")

  const connectWebSocket = () => {
    // Guard on ANY existing socket (CONNECTING included) — connecting again while
    // a socket is mid-handshake creates a duplicate whose handlers then close or
    // null out the wrong instance via the shared `ws` binding.
    if (!isBrowser || !wsWanted || ws !== null || !liveSocketAvailable()) {
      return
    }
    let socket: LiveSocket
    try {
      socket = new LiveSocket(buildWsQuery())
    } catch {
      scheduleWsReconnect()
      return
    }
    ws = socket
    // Every handler acts on its own captured socket instance and only touches
    // the shared `ws` binding when it still points at that instance.
    socket.onopen = () => {
      if (ws !== socket) return
      wsReconnectDelay = WS_RECONNECT_MIN_MS
      updateConnectionState({ isConnected: true })
    }
    socket.onmessage = (message) => {
      if (ws !== socket) return
      let payload: any
      try {
        payload = JSON.parse(message.data)
      } catch {
        return
      }
      if (payload?.type === "snapshot") {
        handleSnapshot(payload)
      } else if (payload?.type === "delta") {
        handleDelta(payload)
      } else if (payload?.type === "missed_events") {
        handleMissedEvents(payload)
      }
    }
    socket.onclose = () => {
      if (ws === socket) {
        ws = null
        if (wsWanted) {
          scheduleWsReconnect()
          // While the socket is down the fast poll timers take over again;
          // kick one immediately so a drop mid-match doesn't freeze scores.
          pollFull()
        }
      }
    }
    socket.onerror = () => {
      try {
        socket.close()
      } catch {
        // closing an already-broken socket can throw; reconnect handles it
      }
    }
  }

  const scheduleWsReconnect = () => {
    if (!wsWanted || wsReconnectTimer) {
      return
    }
    wsReconnectTimer = globalThis.setTimeout(() => {
      wsReconnectTimer = null
      connectWebSocket()
    }, wsReconnectDelay)
    wsReconnectDelay = Math.min(wsReconnectDelay * 2, WS_RECONNECT_MAX_MS)
  }

  const disconnectWebSocket = () => {
    wsWanted = false
    if (wsReconnectTimer) {
      globalThis.clearTimeout(wsReconnectTimer)
      wsReconnectTimer = null
    }
    if (ws) {
      const socket = ws
      ws = null
      try {
        socket.close()
      } catch {
        // ignore
      }
    }
  }

  const handleVisibilityChange = () => {
    if (typeof document === "undefined" || document.visibilityState !== "visible") {
      return
    }
    // Coming back to the tab: make sure the socket is alive and data is fresh.
    if (!wsIsOpen()) {
      connectWebSocket()
      pollFull()
    }
  }

  const startPolling = () => {
    if (!isBrowser || isPolling) {
      return
    }
    isPolling = true
    wsWanted = true
    pollFull()
    pollEvents()
    connectWebSocket()
    fullPollTimer = globalThis.setInterval(() => {
      fullPollTick += 1
      if (wsIsOpen() && fullPollTick % SAFETY_POLL_EVERY_N_TICKS !== 0) {
        return
      }
      pollFull()
    }, FULL_POLL_INTERVAL_MS)
    eventPollTimer = globalThis.setInterval(() => {
      if (wsIsOpen()) {
        return
      }
      pollEvents()
    }, EVENT_POLL_INTERVAL_MS)
    if (isBrowser && typeof document !== "undefined") {
      document.addEventListener("visibilitychange", handleVisibilityChange)
    }
  }

  const stopPolling = () => {
    if (!isPolling) {
      return
    }
    isPolling = false
    disconnectWebSocket()
    if (fullPollTimer) {
      globalThis.clearInterval(fullPollTimer)
      fullPollTimer = null
    }
    if (eventPollTimer) {
      globalThis.clearInterval(eventPollTimer)
      eventPollTimer = null
    }
    if (isBrowser && typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", handleVisibilityChange)
    }
  }

  const subscribe = (listener: (payload: MatchChannelPayload) => void) => {
    subscribers.add(listener)
    if (latestPayload) {
      listener(latestPayload)
    }
    startPolling()
    return () => {
      subscribers.delete(listener)
      if (subscribers.size === 0) {
        stopPolling()
      }
    }
  }

  const subscribeConnection = (listener: (state: ConnectionState) => void) => {
    connectionListeners.add(listener)
    listener({ isConnected, hasData })
    return () => connectionListeners.delete(listener)
  }

  const waitForConnection = () => {
    startPolling()
    return pollFull()
  }

  const broadcastEntry = (entry: SharedMatchCacheEntry) => {
    latestEntry = entry
    hydrateFromEntry(entry)
    updateConnectionState({ hasData: currentMatches.length > 0 || oldMatches.length > 0 })
    scheduleSubscriberNotification()
  }

  const forcePoll = () => {
    return Promise.all([pollFull(), pollEvents()])
  }

  return {
    subscribe,
    subscribeConnection,
    waitForConnection,
    getConnectionState: () => ({ isConnected, hasData }),
    getLatest: () => latestPayload,
    broadcastEntry,
    forcePoll,
  }
}

const matchDataChannel = createMatchDataChannel()

/** Force an immediate poll of all match data channels (cards + page). */
export const forceMatchDataPoll = () => {
  return matchDataChannel.forcePoll()
}

export const getMatchData = async (
  dataType: DataType = "liveUpcoming",
  bypassCache = false,
  params?: QueryParams,
): Promise<EnhancedMatchData> => {
  const { queryString } = buildQueryMeta(params)
  const baseEndpoint = getDataEndpoint()
  const endpoint = `${baseEndpoint}${queryString}`
  const shouldShareWithBaseEndpoint = endpoint === baseEndpoint
  const allowBaseFallback = shouldShareWithBaseEndpoint
  const cacheKey = `${dataType}-${endpoint}`
  const baseCacheKey = `${dataType}-${baseEndpoint}`
  const applyParamsToResult = (result: EnhancedMatchData) => {
    const limitParam = typeof params?.limit === "number" && params.limit >= 0 ? params.limit : undefined
    if (limitParam !== undefined) {
      return {
        ...result,
        matches: result.matches.slice(0, limitParam),
      }
    }
    return result
  }
  const sharedKey = endpoint

  if (!bypassCache) {
    const sharedCached = sharedMatchCache.get(sharedKey) ?? (allowBaseFallback ? sharedMatchCache.get(baseEndpoint) : undefined)
    if (sharedCached) {
      return applyParamsToResult(buildEnhancedMatchData(sharedCached, dataType))
    }
  }

  if (!bypassCache) {
    const cached = memoryCache.get(cacheKey) ?? (allowBaseFallback ? memoryCache.get(baseCacheKey) : undefined)
    if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
      const hasRegression = cached.data.matches.some((match) => {
        const latest = latestMatchStates.get(match.id)
        if (!latest) {
          return false
        }

        const currentFeedLength = match.matchFeed?.length || 0
        const currentResult = match.result || ""

        return (
          currentFeedLength < latest.feedLength ||
          (currentResult !== latest.result && latest.timestamp > cached.timestamp)
        )
      })

      if (!hasRegression) {
        return applyParamsToResult(cached.data)
      }
    }
  }

  const existingFetch = sharedFetchPromises.get(sharedKey)
  if (existingFetch) {
    try {
      await existingFetch
    } catch {
      // ignore
    }
    if (!bypassCache) {
      const sharedCached = sharedMatchCache.get(sharedKey) ?? (allowBaseFallback ? sharedMatchCache.get(baseEndpoint) : undefined)
      if (sharedCached) {
        return applyParamsToResult(buildEnhancedMatchData(sharedCached, dataType))
      }
    }
  }

  const fetchRunner = async (): Promise<SharedMatchCacheEntry> => {
    let attempt = 0
    let delay = 500

    while (attempt < 2) {
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 5000)

      try {
        const response = await apiFetch(endpoint, {
          cache: "no-store",
          signal: controller.signal,
          headers: {
            Accept: "application/json",
            "Cache-Control": "no-cache, must-revalidate",
            Pragma: "no-cache",
          },
        })

        if (response.status === 503) {
          attempt += 1
          await sleep(delay)
          delay = Math.min(delay * 1.1, 1500)
          continue
        }

        if (!response.ok) {
          throw new Error(`Kunde inte hämta matcher (HTTP ${response.status})`)
        }

        const payload = await response.json()

        const currentPayload = resolveCurrentMatchPayload(payload)
        const oldPayload = resolveOldMatchPayload(payload)

        const normalizedCurrent = sortMatchesAscending(normalizeMatches(currentPayload))
        const normalizedOld = sortMatchesDescending(normalizeMatches(oldPayload))
        const normalizedRecentResults = sortMatchesDescending(
          dedupeNormalizedMatches(normalizeMatches(resolveRecentResultsPayload(payload))),
        )

        const entry: SharedMatchCacheEntry = {
          current: normalizedCurrent,
          old: normalizedOld,
          groupedFeed: buildGroupedFeed(normalizedCurrent),
          recentResults: normalizedRecentResults,
          sources: payload?.sources,
          window: payload?.window,
          lastUpdated: typeof payload.lastUpdated === "string" ? payload.lastUpdated : null,
          timestamp: Date.now(),
        }

        applyEntryToCaches(entry, shouldShareWithBaseEndpoint ? [baseEndpoint] : [endpoint])
        if (shouldShareWithBaseEndpoint) {
          matchDataChannel.broadcastEntry(entry)
        }

        return entry
      } catch (error) {
        if (attempt < 1) {
          attempt += 1
          await sleep(delay)
          delay = Math.min(delay * 1.2, 1000)
          continue
        }

        throw error
      } finally {
        clearTimeout(timeoutId)
      }
    }

    throw new Error("Matchdata är inte tillgänglig just nu")
  }

  const fetchPromise = fetchRunner()
  sharedFetchPromises.set(sharedKey, fetchPromise)

  try {
    const sharedEntry = await fetchPromise
    return applyParamsToResult(buildEnhancedMatchData(sharedEntry, dataType))
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      const cached = memoryCache.get(cacheKey) ?? (allowBaseFallback ? memoryCache.get(baseCacheKey) : undefined)
      if (cached) {
        console.log("Timeout reached, using cached data")
        return applyParamsToResult(cached.data)
      }
    }

    const sharedCached = sharedMatchCache.get(sharedKey) ?? (allowBaseFallback ? sharedMatchCache.get(baseEndpoint) : undefined)
    if (sharedCached) {
      const fallback = buildEnhancedMatchData(sharedCached, dataType)
      console.warn("API failed, returning cached shared data:", error)
      return applyParamsToResult(fallback)
    }

    const cached = memoryCache.get(cacheKey) ?? (allowBaseFallback ? memoryCache.get(baseCacheKey) : undefined)
    if (cached) {
      const hasRegression = cached.data.matches.some((match) => {
        const latest = latestMatchStates.get(match.id)
        if (!latest) {
          return false
        }

        const cachedFeedLength = match.matchFeed?.length || 0
        return cachedFeedLength < latest.feedLength
      })

      if (!hasRegression) {
        console.warn("API failed, returning cached data (verified fresh):", error)
        return applyParamsToResult(cached.data)
      }
      console.warn("API failed and cached data is stale, throwing error:", error)
    }

    throw error
  } finally {
    if (sharedFetchPromises.get(sharedKey) === fetchPromise) {
      sharedFetchPromises.delete(sharedKey)
    }
  }
}

// Cleanup old match states every 5 minutes to prevent memory leaks
if (typeof window !== "undefined") {
  setInterval(() => {
    const now = Date.now()
    const maxAge = 5 * 60 * 1000 // 5 minutes

    latestMatchStates.forEach((state, matchId) => {
      if (now - state.timestamp > maxAge) {
        latestMatchStates.delete(matchId)
      }
    })

    // Also cleanup old cache entries
    memoryCache.forEach((cacheEntry, key) => {
      if (now - cacheEntry.timestamp > maxAge) {
        memoryCache.delete(key)
      }
    })
  }, 5 * 60 * 1000)
}

// Export helper functions for other components
export { getMatchEndTime, shouldShowFinishedMatch, shouldShowFinishedMatchForTeam, normalizeStatusValue }

export const useMatchData = (options?: {
  refreshIntervalMs?: number
  dataType?: DataType
  initialData?: EnhancedMatchData
  params?: QueryParams
  enabled?: boolean
  followInitialWindow?: boolean
}) => {
  const dataType = options?.dataType ?? "liveUpcoming"
  const explicitRefreshIntervalMs = options?.refreshIntervalMs
  const initialWindowParams = useMemo(
    () => (options?.followInitialWindow ? getParamsFromWindow(options?.initialData?.window) : undefined),
    [options?.followInitialWindow, options?.initialData?.window],
  )
  // Memoize params on CONTENT (signature), not object identity — callers pass
  // inline objects, and a new identity every render cascades into a new
  // `refresh` identity, tearing down and recreating the polling interval so a
  // fast-rendering parent can starve refreshes entirely.
  const rawParams = { ...(initialWindowParams ?? {}), ...(options?.params ?? {}) }
  const paramsSignature = buildQueryMeta(rawParams).signature
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const params = useMemo(() => rawParams, [paramsSignature])
  const useDirectFetching = hasWindowedParams(params)
  const enabled = options?.enabled ?? true
  const paramsLimit = typeof params?.limit === "number" && params.limit >= 0 ? params.limit : undefined
  const [hasPayload, setHasPayload] = useState(Boolean(options?.initialData))
  const [hasClientData, setHasClientData] = useState(false)

  const initialConnectionState = matchDataChannel.getConnectionState()
  const initialHasData = initialConnectionState.hasData || Boolean(options?.initialData?.matches?.length)
  // Computed once on mount; later prop changes are ignored here just as the useState seeds were.
  const [guardedInitialData] = useState(() => guardInitialData(options?.initialData))
  const [matches, setMatches] = useState<NormalizedMatch[]>(guardedInitialData?.matches ?? [])
  const [recentResults, setRecentResults] = useState<NormalizedMatch[]>(guardedInitialData?.recentResults ?? [])
  const [groupedFeed, setGroupedFeed] = useState<{
    live: NormalizedMatch[]
    upcoming: NormalizedMatch[]
    finished: NormalizedMatch[]
  }>(
    guardedInitialData?.groupedFeed ?? {
      live: [],
      upcoming: [],
      finished: [],
    },
  )
  const [sources, setSources] = useState<MatchSources | undefined>(options?.initialData?.sources)
  const [window, setWindow] = useState<MatchWindow | undefined>(options?.initialData?.window)
  const [loading, setLoading] = useState(!initialHasData && enabled)
  const [error, setError] = useState<string | null>(null)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [isConnected, setIsConnected] = useState(initialConnectionState.isConnected)
  const [hasData, setHasData] = useState(initialHasData)

  const selectMatchesFromPayload = useCallback(
    (payload: MatchChannelPayload) => {
      let selectedMatches =
        dataType === "old"
          ? payload.old
          : dataType === "live"
            ? payload.current.filter(isLiveMatch)
            : payload.current

      if (paramsLimit !== undefined) {
        selectedMatches = selectedMatches.slice(0, paramsLimit)
      }

      return selectedMatches
    },
    [dataType, paramsLimit],
  )

  // A transient empty response (backend restart, a dropped WS frame, a hiccup on
  // the API) must never wipe a list we already have on screen. Keep the last known
  // good feed and just clear the loading/error flags instead.
  const initialRefreshDoneRef = useRef(false)
  const hasRenderableContentRef = useRef(
    (options?.initialData?.matches?.length ?? 0) > 0 ||
      (options?.initialData?.recentResults?.length ?? 0) > 0 ||
      (options?.initialData?.groupedFeed?.live.length ?? 0) > 0 ||
      (options?.initialData?.groupedFeed?.upcoming.length ?? 0) > 0 ||
      (options?.initialData?.groupedFeed?.finished.length ?? 0) > 0,
  )
  const isEmptyFeed = (
    selected: NormalizedMatch[],
    recent: NormalizedMatch[] | undefined,
    grouped: { live: NormalizedMatch[]; upcoming: NormalizedMatch[]; finished: NormalizedMatch[] } | undefined,
  ) =>
    selected.length === 0 &&
    (recent?.length ?? 0) === 0 &&
    (grouped?.live.length ?? 0) === 0 &&
    (grouped?.upcoming.length ?? 0) === 0 &&
    (grouped?.finished.length ?? 0) === 0

  const applyPayload = useCallback(
    (payload: MatchChannelPayload) => {
      const selectedMatches = selectMatchesFromPayload(payload)
      selectedMatches.forEach((match) => {
        matchStateManager.queueUpdate(match.id, {
          ...match,
          lastUpdated: Date.now(),
        })
      })
      const emptyPayload = isEmptyFeed(selectedMatches, payload.recentResults, payload.groupedFeed)
      if (emptyPayload && hasRenderableContentRef.current) {
        startTransition(() => {
          setError(null)
          setLoading(false)
          setHasPayload(true)
        })
        return selectedMatches
      }
      hasRenderableContentRef.current = !emptyPayload
      startTransition(() => {
        setMatches(selectedMatches)
        setRecentResults(payload.recentResults)
        setGroupedFeed(payload.groupedFeed)
        setSources(payload.sources)
        setWindow(payload.window)
        setHasData(true)
        setError(null)
        setLoading(false)
        setHasPayload(true)
        setHasClientData(true)
      })
      return selectedMatches
    },
    [selectMatchesFromPayload],
  )

  const applyEnhancedPayload = useCallback(
    (payload: EnhancedMatchData) => {
      const selectedMatches = paramsLimit !== undefined ? payload.matches.slice(0, paramsLimit) : payload.matches
      selectedMatches.forEach((match) => {
        matchStateManager.queueUpdate(match.id, {
          ...match,
          lastUpdated: Date.now(),
        })
      })
      const nextGrouped = payload.groupedFeed ?? {
        live: [],
        upcoming: [],
        finished: [],
      }
      const emptyPayload = isEmptyFeed(selectedMatches, payload.recentResults ?? [], nextGrouped)
      if (emptyPayload && hasRenderableContentRef.current) {
        startTransition(() => {
          setError(null)
          setLoading(false)
          setHasPayload(true)
        })
        return selectedMatches
      }
      hasRenderableContentRef.current = !emptyPayload
      startTransition(() => {
        setMatches(selectedMatches)
        setRecentResults(payload.recentResults ?? [])
        setGroupedFeed(nextGrouped)
        setSources(payload.sources)
        setWindow(payload.window)
        setHasData(selectedMatches.length > 0 || (payload.recentResults?.length ?? 0) > 0)
        setError(null)
        setLoading(false)
        setHasPayload(true)
        setHasClientData(true)
      })
      return selectedMatches
    },
    [paramsLimit],
  )

  const effectiveRefreshIntervalMs = useMemo(
    () =>
      useDirectFetching
        ? getSuggestedRefreshInterval({
            explicitIntervalMs: explicitRefreshIntervalMs,
            dataType,
            window,
            groupedFeed,
            recentResults,
          })
        : explicitRefreshIntervalMs ?? 0,
    [useDirectFetching, explicitRefreshIntervalMs, dataType, window, groupedFeed, recentResults],
  )

  useEffect(() => {
    if (!enabled || useDirectFetching) {
      return
    }

    const unsubscribe = matchDataChannel.subscribe(applyPayload)
    return () => unsubscribe()
  }, [enabled, useDirectFetching, applyPayload, paramsSignature])

  useEffect(() => {
    if (!enabled || useDirectFetching) {
      return
    }

    const unsubscribe = matchDataChannel.subscribeConnection(({ isConnected, hasData: payloadHasData }) => {
      setIsConnected(isConnected)
      setHasData((prev) => prev || payloadHasData)
    })

    return unsubscribe
  }, [enabled, useDirectFetching])

  useEffect(() => {
    if (isConnected && !hasData) {
      setLoading(true)
    }
  }, [isConnected, hasData])

  const refresh = useCallback(
    async (bypassCache = false) => {
      if (!enabled) {
        return null
      }

      setIsRefreshing(true)
      try {
        if (useDirectFetching) {
          const payload = await getMatchData(dataType, bypassCache, params)
          applyEnhancedPayload(payload)
          return {
            matches: payload.matches,
            recentResults: payload.recentResults ?? [],
            groupedFeed:
              payload.groupedFeed ?? {
                live: [],
                upcoming: [],
                finished: [],
              },
            window: payload.window,
          }
        }

        await getMatchData(dataType, bypassCache, params)
        const payload = matchDataChannel.getLatest()
        if (!payload) {
          return { matches: [], recentResults: [], groupedFeed: { live: [], upcoming: [], finished: [] } }
        }
        const selectedMatches = applyPayload(payload)
        setError(null)
        setLoading(false)
        return {
          matches: selectedMatches,
          recentResults: payload.recentResults,
          groupedFeed: payload.groupedFeed,
          window: payload.window,
        }
      } catch (caught) {
        const message =
          caught instanceof Error ? caught.message : "Kunde inte hämta matchdata just nu. Försök igen om en liten stund."
        setError(message)
        setLoading(false)
        throw caught
      } finally {
        setIsRefreshing(false)
      }
    },
    [enabled, useDirectFetching, applyPayload, applyEnhancedPayload, dataType, params],
  )

  useEffect(() => {
    if (!enabled || !useDirectFetching) {
      return
    }

    if (!hasPayload) {
      refresh(false).catch(() => {
        // initial window refresh can fail silently while preserving initial SSR payload
      })
      return
    }
    // The server render can be up to a minute old (ISR + fetch cache): a live match may paint
    // as KOMMANDE, a finished one as LIVE. Fetch the current state right after hydration
    // instead of waiting for the first poll tick (5-10 s).
    if (!initialRefreshDoneRef.current) {
      initialRefreshDoneRef.current = true
      const timer = setTimeout(() => {
        refresh(true).catch(() => {
          // keep the server render; the regular poll retries
        })
      }, 400)
      return () => clearTimeout(timer)
    }
  }, [enabled, useDirectFetching, hasPayload, refresh])

  useEffect(() => {
    if (!enabled || !effectiveRefreshIntervalMs || effectiveRefreshIntervalMs <= 0) {
      return
    }

    const timer = globalThis.setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") {
        return
      }
      refresh(true).catch(() => {
        // keep existing state during transient polling failures
      })
    }, effectiveRefreshIntervalMs)

    return () => globalThis.clearInterval(timer)
  }, [enabled, effectiveRefreshIntervalMs, refresh, paramsSignature])

  return {
    matches,
    recentResults,
    groupedFeed,
    sources,
    window,
    loading,
    error,
    refresh,
    isRefreshing,
    hasPayload,
    /** True once the first client-side poll/fetch has completed (SSR data alone does not count). */
    hasClientData,
  }
}
