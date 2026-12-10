import type { Metadata } from "next"
import { headers } from "next/headers"
import { notFound } from "next/navigation"
import { Crumbs, DraftNote, CheckItems, GoButton, MatteNote, Placeholder } from "@/components/kunskapsbank/guides"
import { cafePublishable, getCafe } from "@/lib/kunskapsbank-guides"
import { isPreviewHost } from "@/lib/kunskapsbank-data"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "Café: checklista" }

// Arbetsuppdrag > Café (Jonas 2026-12-10): a short checklist for before, during and after the
// shift, and who to contact. Assigns no shifts.
export default async function CafePage() {
  const [all, h] = await Promise.all([getCafe(), headers()])
  const preview = isPreviewHost(h.get("host"))
  if (!preview && !cafePublishable(all)) notFound()
  const c = all.cafe
  return (
    <div className="container px-4 md:px-6">
      <div className="mx-auto max-w-4xl">
        <div className="mx-auto max-w-3xl pb-6 pt-8 text-center md:pt-14">
          <Crumbs items={[{ label: "Arbetsuppdrag", href: "/kunskapsbank/arbetsuppdrag" }, { label: "Café" }]} />
          <p className="text-xs font-semibold uppercase tracking-[0.45em] text-emerald-600">Checklista</p>
          <h1 className="mt-3 text-3xl font-black text-gray-900 sm:text-4xl md:text-5xl">{c.title}</h1>
          <p className="mt-4 text-base leading-relaxed text-gray-600 md:text-lg">{c.lead}</p>
        </div>
        {preview && all.status && <DraftNote text={all.status} />}
        <p className="mx-auto max-w-3xl rounded-[3px] border-l-4 border-emerald-500 bg-emerald-50/70 px-4 py-3 text-sm leading-relaxed text-gray-800">{c.who}</p>

        <nav aria-label="På sidan" className="mx-auto mt-6 flex max-w-3xl flex-wrap justify-center gap-2">
          {c.phases.map((p) => (
            <a key={p.id} href={`#${p.id}`} className="inline-flex min-h-[44px] items-center rounded-[3px] border border-gray-300 bg-white px-3.5 py-2 text-sm font-semibold text-gray-700 transition hover:border-emerald-600 hover:text-emerald-700">{p.title}</a>
          ))}
          <a href="#kontakt" className="inline-flex min-h-[44px] items-center rounded-[3px] border border-gray-300 bg-white px-3.5 py-2 text-sm font-semibold text-gray-700 transition hover:border-emerald-600 hover:text-emerald-700">Kontakt</a>
        </nav>

        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {c.phases.map((p, i) => (
            <section key={p.id} id={p.id} className="scroll-mt-36 flex flex-col rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-sm font-bold text-white">{i + 1}</span>
                <h2 className="text-xl font-bold text-gray-900">{p.title}</h2>
              </div>
              <div className="mt-4"><CheckItems items={p.items} /></div>
              {p.matte && <div className="mt-4"><MatteNote label="Ska bekräftas av föreningen">{p.matte}</MatteNote></div>}
            </section>
          ))}
        </div>

        <section id="kontakt" className="scroll-mt-36 mt-8 rounded-2xl border border-emerald-100 bg-gradient-to-br from-white via-white to-emerald-50 p-5 shadow-sm md:p-6">
          <h2 className="text-xl font-bold text-gray-900">{c.contact.title}</h2>
          <p className="mt-2 text-sm leading-relaxed text-gray-700">{c.contact.text}</p>
          <div className="mt-3"><Placeholder>{c.contact.placeholder}</Placeholder></div>
          <div className="mt-4"><GoButton href={c.contact.fallback.href} tone="plain">{c.contact.fallback.label}</GoButton></div>
        </section>
      </div>
    </div>
  )
}
