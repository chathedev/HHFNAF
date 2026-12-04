import { HomePageClientSealed } from "./page-client"
import { sealProps } from "@/lib/page-seal"
import { getInitialMatchWindow } from "@/lib/get-initial-match-window"
import { getKampenStatus } from "@/lib/kampen-status"
import type { EnhancedMatchData, NormalizedMatch } from "@/lib/use-match-data"

// Kept from earlier: the page renders per request anyway (the root layout reads headers()).
export const revalidate = 60

// Strip heavy timeline/event data from matches for the initial HTML payload.
// The client re-fetches full data on mount. This just makes the first paint faster
// by reducing the serialized HTML size by ~20-30KB.
function stripHeavyMatchData(data: EnhancedMatchData | undefined): EnhancedMatchData | undefined {
  if (!data) return data
  const strip = (m: NormalizedMatch): NormalizedMatch => ({
    ...m,
    matchFeed: undefined,
  })
  return {
    ...data,
    matches: data.matches.map(strip),
    recentResults: data.recentResults?.map(strip),
    groupedFeed: data.groupedFeed ? {
      live: data.groupedFeed.live.map(strip),
      upcoming: data.groupedFeed.upcoming.map(strip),
      finished: data.groupedFeed.finished.map(strip),
    } : data.groupedFeed,
  }
}

export default async function HomePage() {
  // Camp sales status for the Handbollskampen card (closed on any error, never blocks the page).
  const [initialData, kampen] = await Promise.all([
    getInitialMatchWindow({
      minMatches: 6,
      maxDays: 21,
    }),
    getKampenStatus(),
  ])

  const sealed = await sealProps({ initialData: stripHeavyMatchData(initialData), kampen })
  return <HomePageClientSealed sealed={sealed} />
}
