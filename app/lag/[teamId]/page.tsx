import { headers } from "next/headers"
import { notFound } from "next/navigation"

import { getClubTeams } from "@/lib/club-teams"
import { matchLabelFitsTeam } from "@/lib/team-display"
import { scoutFetch, type OverviewPayload } from "@/lib/scout"
import { TeamPageClientSealed } from "./team-page-client"
import { Seal } from "@/lib/seal-server"
import { kbAllowedOnHost } from "@/lib/kunskapsbank"
import { cafePublishable, getCafe, teamCafe } from "@/lib/kunskapsbank-guides"
import { ekonomiPublishable, getDocs, getEkonomi, getFeesLive, isPreviewHost, KB_EXTERNAL, resolveDoc, teamEconomy } from "@/lib/kunskapsbank-data"

// Follows laget.se like /lag: new or renamed teams get a page without a release. Ids from
// earlier seasons are 308-redirected in proxy.ts before rendering starts.

type TeamPageProps = {
  params: Promise<{ teamId: string }>
}

export default async function TeamPage({ params }: TeamPageProps) {
  const { teamId } = await params
  const team = (await getClubTeams()).find((item) => item.id === teamId)
  if (!team) notFound()
  // HHF Scout pages for this team (several when the club fields more than one team in a class).
  let scoutLinks: { slug: string; label: string }[] = []
  try {
    const overview = await scoutFetch<OverviewPayload>("/overview")
    scoutLinks = (overview?.teams ?? [])
      .filter((t) => {
        if (/\(\d{4}/.test(t.teamType)) return matchLabelFitsTeam(t.teamType, team)
        if (t.classKey === "HERR") return /herr/i.test(team.name)
        if (t.classKey === "DAM") return /dam/i.test(team.name)
        return new RegExp(`\\b${t.classKey}\\b`, "i").test(team.name)
      })
      .map((t) => ({ slug: t.slug, label: t.label }))
  } catch {
    scoutLinks = []
  }
  // "Det här gäller U14" (Jonas 2026-12-09): the team's own fees, grant and terms first, from the
  // same source as /kunskapsbank/ekonomi. Shown where the knowledge base may be opened (the
  // preview now, everywhere once it is public); club documents only when approved.
  let groupInfo = null
  const host = (await headers()).get("host")
  if (kbAllowedOnHost(host)) {
    try {
      const [ekonomi, docsIndex] = await Promise.all([getEkonomi(), getDocs()])
      const fees = await getFeesLive(docsIndex.files)
      const preview = isPreviewHost(host)
      const economy = teamEconomy(team, fees, ekonomi)
      // A draft economy text is shown in the preview only, never on the public site.
      const publishable = ekonomiPublishable(ekonomi)
      groupInfo = !economy || (!preview && !publishable) ? null : {
        economy,
        docs: ["livscykeln", "styrelsemoten", "resepolicy"]
          .map((key) => resolveDoc(key, "alla", docsIndex.files, preview))
          .filter((d): d is NonNullable<typeof d> => Boolean(d)),
        external: KB_EXTERNAL,
        preview,
      }
    } catch {
      groupInfo = null
    }
  }
  // Café duty per age group (Livscykel HHF, row Cafeansvar): a card linking the checklist, no shifts
  // assigned. Separate from the economy card, with the same preview-or-publishable rule.
  let cafeInfo: { preview: boolean } | null = null
  if (kbAllowedOnHost(host)) {
    try {
      const preview = isPreviewHost(host)
      const fees = await getFeesLive()
      if ((preview || cafePublishable(await getCafe())) && teamCafe(team, fees.season)) cafeInfo = { preview }
    } catch {
      cafeInfo = null
    }
  }
  return <Seal as={TeamPageClientSealed} team={team} scoutLinks={scoutLinks} groupInfo={groupInfo} cafeInfo={cafeInfo} />
}
