import type { Metadata } from "next"
import { headers } from "next/headers"
import { notFound } from "next/navigation"
import { Crumbs, DraftNote, GoButton } from "@/components/kunskapsbank/guides"
import { getLagkassan, lagkassanPublishable } from "@/lib/kunskapsbank-guides"
import { isPreviewHost } from "@/lib/kunskapsbank-data"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "Roller i laget" }

// Ledare > Roller: one lathund per role. Lagkassör is the first.
export default async function RollerIndex() {
  const [c, h] = await Promise.all([getLagkassan(), headers()])
  const preview = isPreviewHost(h.get("host"))
  if (!preview && !lagkassanPublishable(c)) notFound()
  return (
    <div className="container px-4 md:px-6">
      <div className="mx-auto max-w-4xl">
        <div className="mx-auto max-w-3xl pb-8 pt-8 text-center md:pt-14">
          <Crumbs items={[{ label: "Ledare", href: "/kunskapsbank/ledare" }, { label: "Roller" }]} />
          <h1 className="mt-3 text-3xl font-black text-gray-900 sm:text-4xl md:text-5xl">Roller i laget</h1>
          <p className="mt-4 text-base leading-relaxed text-gray-600 md:text-lg">En lathund per roll: vad du ansvarar för och var du gör det.</p>
        </div>
        {preview && c.status && <DraftNote text={c.status} />}
        <ul className="grid gap-4 md:grid-cols-2">
          <li className="flex flex-col rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <h2 className="text-xl font-bold text-gray-900">Lagkassör</h2>
            <p className="mt-2 text-sm leading-relaxed text-gray-700">Före, under och efter säsongen, och vart du går för att göra uppgiften.</p>
            <div className="mt-auto pt-4"><GoButton href="/kunskapsbank/ledare/roller/lagkassor">Öppna lathunden</GoButton></div>
          </li>
        </ul>
      </div>
    </div>
  )
}
