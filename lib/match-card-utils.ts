import type { NormalizedMatch } from "./use-match-data"
import { normalizeStatusValue } from "./use-match-data"

const DATE_FORMATTER = new Intl.DateTimeFormat("sv-SE", {
  weekday: "short",
  day: "numeric",
  month: "long",
})

const TIME_FORMATTER = new Intl.DateTimeFormat("sv-SE", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
})

const normalizeDisplayedTime = (value?: string | null) => {
  if (!value) {
    return ""
  }

  const trimmed = value.trim()
  const withSeconds = trimmed.match(/^(\d{1,2}:\d{2})(?::\d{2})$/)
  if (withSeconds) {
    return withSeconds[1]
  }

  return trimmed
}

const stripHomeAway = (value?: string) => {
  if (!value) {
    return ""
  }
  return value.replace(/\s*\((hemma|borta)\)\s*$/i, "").trim()
}

export const formatMatchDateLabel = (match: NormalizedMatch) =>
  (match.display?.dateCard || DATE_FORMATTER.format(match.date)).toLowerCase()

export const formatMatchTimeLabel = (match: NormalizedMatch) => {
  return normalizeDisplayedTime(match.display?.time) || TIME_FORMATTER.format(match.date)
}

export const buildMatchScheduleLabel = (match: NormalizedMatch) => {
  const parts = [
    formatMatchDateLabel(match),
    formatMatchTimeLabel(match),
    match.venue?.trim() ? match.venue?.trim() : undefined,
  ].filter((value): value is string => Boolean(value))

  return parts.join(" • ")
}

export const getMatchupLabel = (match: NormalizedMatch, homeTeamLabel = "Härnösands HF") => {
  const opponentName = stripHomeAway(match.opponent) || match.awayTeam || match.homeTeam
  const isHome = match.isHome !== false

  if (isHome) {
    return `${homeTeamLabel} vs ${opponentName} (hemma)`
  }
  return `${opponentName} vs ${homeTeamLabel} (borta)`
}

export const getSimplifiedMatchStatus = (match: NormalizedMatch): "live" | "finished" | "upcoming" => {
  const normalized = normalizeStatusValue(match.matchStatus)
  if (normalized === "finished") {
    return "finished"
  }
  // An explicit live status always wins. A live match publishes a running score from
  // the first whistle (often "0-0"), so the score heuristic below would otherwise file
  // every ongoing match under Resultat the moment its feed starts reporting.
  if (normalized === "live" || normalized === "halftime") {
    return "live"
  }
  // Fallback for matches whose status never got updated but which clearly have a result.
  if (match.resultState === "available" && parseScore(match.result) !== null) {
    return "finished"
  }
  return "upcoming"
}

export const canOpenMatchTimeline = (match: NormalizedMatch) => {
  return match.timelineAvailable === true
}

export const getMatchProviderBadge = (match: NormalizedMatch) => {
  if (match.provider === "procup") {
    return {
      label: "ProCup",
      tone: "bg-sky-50 text-sky-700",
    }
  }

  if (match.provider === "profixio") {
    return {
      label: "Profixio",
      tone: "bg-emerald-50 text-emerald-700",
    }
  }

  return null
}

export const getProviderHelperText = (match: NormalizedMatch) => {
  if (match.provider !== "procup") {
    return null
  }

  if (match.matchStatus === "live" || match.matchStatus === "halftime") {
    return "Livescore via ProCup"
  }

  if (match.matchStatus === "finished") {
    return "Resultat via ProCup"
  }

  return "Spelas i ProCup"
}

// streamLive false = the stream slot exists on HandbollPlay but no video is coming in yet
// (nobody at the hall has started sending). Then the button says so instead of "Se match".
export const getMatchWatchLabel = (status: string, streamLive?: boolean | null) => {
  if (status === "finished") return "Se repris"
  if ((status === "live" || status === "halftime") && streamLive === false) return "Väntar på sändning"
  return "Se match"
}

const parseScore = (result?: string) => {
  const value = (result || "").trim()
  const parsed = value.match(/(\d+)\s*[-–]\s*(\d+)/)
  if (!parsed) return null
  const home = Number.parseInt(parsed[1], 10)
  const away = Number.parseInt(parsed[2], 10)
  if (!Number.isFinite(home) || !Number.isFinite(away)) return null
  return { home, away }
}

const hasTimelineSignal = (match: NormalizedMatch) => {
  const feed = match.matchFeed ?? []
  return feed.some((event) => {
    const typeText = `${event?.type || ""}`.trim().toLowerCase()
    const descriptionText = `${event?.description || ""}`.trim().toLowerCase()
    const isGeneric =
      (typeText === "" || typeText === "händelse") &&
      (descriptionText === "" || descriptionText === "händelse")
    return !isGeneric
  })
}

export const shouldShowProfixioTechnicalIssue = (match: NormalizedMatch, nowMs = Date.now()) => {
  if (match.provider === "procup") return false
  if (match.timelineAvailable === false) return false
  if (match.resultState === "live_pending" || match.resultState === "not_started") return false
  const status = getSimplifiedMatchStatus(match)
  if (status !== "live") return false

  const elapsedMs = nowMs - match.date.getTime()
  if (!Number.isFinite(elapsedMs) || elapsedMs < 2 * 60 * 1000) return false

  const score = parseScore(match.result)
  const isZeroZero = score ? score.home === 0 && score.away === 0 : true
  if (!isZeroZero) return false

  return !hasTimelineSignal(match)
}

export const shouldShowFinishedZeroZeroIssue = (match: NormalizedMatch) => {
  if (match.provider === "procup") return false
  const status = getSimplifiedMatchStatus(match)
  if (status !== "finished") return false

  const score = parseScore(match.result)
  if (!score) return false

  return score.home === 0 && score.away === 0
}
