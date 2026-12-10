import type { Metadata } from "next"
import { headers } from "next/headers"
import { notFound } from "next/navigation"
import { Coffee } from "lucide-react"
import { Crumbs, DraftNote, GoButton, Placeholder } from "@/components/kunskapsbank/guides"
import { cafePublishable, getCafe } from "@/lib/kunskapsbank-guides"
import { isPreviewHost } from "@/lib/kunskapsbank-data"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "Arbetsuppdrag" }

// Arbetsuppdrag overview: the insatser that families and teams do for the club, from the
// Livscykel. Café has its own checklist; the others are listed until their instructions exist.
export default async function ArbetsuppdragPage() {
  const [all, h] = await Promise.all([getCafe(), headers()])
  const preview = isPreviewHost(h.get("host"))
  if (!preview && !cafePublishable(all)) notFound()
  const o = all.overview
  return (
    <div className="container px-4 md:px-6">
      <div className="mx-auto max-w-4xl">
        <div className="mx-auto max-w-3xl pb-8 pt-8 text-center md:pt-14">
          <Crumbs items={[{ label: "Kunskapsbank", href: "/kunskapsbank" }, { label: "Arbetsuppdrag" }]} />
          <h1 className="mt-3 text-3xl font-black text-gray-900 sm:text-4xl md:text-5xl">{o.title}</h1>
          <p className="mt-4 text-base leading-relaxed text-gray-600 md:text-lg">{o.lead}</p>
        </div>
        {preview && all.status && <DraftNote text={all.status} />}
        <ul className="grid gap-4 sm:grid-cols-2">
          {o.items.map((it) =>
            it.href ? (
              <li key={it.title} className="sm:col-span-2">
                <a href={it.href} className="group flex items-start gap-4 rounded-2xl border border-emerald-200 bg-gradient-to-br from-white via-white to-emerald-50 p-5 shadow-sm transition hover:border-emerald-400">
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700"><Coffee className="h-5 w-5" aria-hidden /></span>
                  <span>
                    <span className="block text-xl font-bold text-gray-900">{it.title}</span>
                    <span className="mt-0.5 block text-sm text-gray-600">{it.when}</span>
                    <span className="mt-1 block text-sm text-gray-700">{it.text}</span>
                    <span className="mt-3 inline-flex min-h-[44px] items-center rounded-[3px] bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white group-hover:bg-emerald-700">Öppna checklistan</span>
                  </span>
                </a>
              </li>
            ) : (
              <li key={it.title} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                <h2 className="text-lg font-bold text-gray-900">{it.title}</h2>
                <p className="mt-0.5 text-sm text-gray-600">{it.when}</p>
                {it.placeholder && <div className="mt-3"><Placeholder>{it.placeholder}</Placeholder></div>}
              </li>
            ),
          )}
        </ul>
        <p className="mt-6 text-sm text-gray-600">{o.source}</p>
        <div className="mt-6"><GoButton href="/kunskapsbank/ledare" tone="plain">Till Ledare</GoButton></div>
      </div>
    </div>
  )
}
