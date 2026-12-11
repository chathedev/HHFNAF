import type { Metadata } from "next"

import { getClubTeams } from "@/lib/club-teams"

// Serpa (SEO): every team page gets its own title and description, built from the team's own name. Without this all
// /lag/<team> pages inherit the site-wide title. No data is invented: an unknown team id leaves the default (the page itself answers 404).
export async function generateMetadata({ params }: { params: Promise<{ teamId: string }> }): Promise<Metadata> {
  const { teamId } = await params
  const team = (await getClubTeams()).find((item) => item.id === teamId)
  if (!team) return {}
  const name = (team.displayName || team.name).trim()
  return {
    title: { absolute: `${name} – lag i Härnösands HF` },
    description: `Träningstider och ledare för ${name} i Härnösands HF. Följ laget i handbollen i Härnösand.`,
    alternates: { canonical: `/lag/${teamId}` },
  }
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
