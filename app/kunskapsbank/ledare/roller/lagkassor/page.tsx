import type { Metadata } from "next"
import { headers } from "next/headers"
import { notFound } from "next/navigation"
import { ArrowRight } from "lucide-react"
import { Crumbs, DraftNote, GoButton, MatteNote, Placeholder, PrivacyNote } from "@/components/kunskapsbank/guides"
import { getLagkassan, lagkassanPublishable } from "@/lib/kunskapsbank-guides"
import { isPreviewHost } from "@/lib/kunskapsbank-data"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "Lagkassör: lathund" }

const GUIDE = "/kunskapsbank/ledare/systemguider/digitala-lagkassan"

// Ledare > Roller > Lagkassör (Jonas 2026-12-10): what the team treasurer does before, during and
// after the season, with a direct link from every task to the right step in the system guide.
export default async function LagkassorLathund() {
  const [c, h] = await Promise.all([getLagkassan(), headers()])
  const preview = isPreviewHost(h.get("host"))
  if (!preview && !lagkassanPublishable(c)) notFound()
  const l = c.lathund
  return (
    <div className="container px-4 md:px-6">
      <div className="mx-auto max-w-4xl">
        <div className="mx-auto max-w-3xl pb-8 pt-8 text-center md:pt-14">
          <Crumbs items={[{ label: "Ledare", href: "/kunskapsbank/ledare" }, { label: "Roller", href: "/kunskapsbank/ledare/roller" }, { label: "Lagkassör" }]} />
          <p className="text-xs font-semibold uppercase tracking-[0.45em] text-emerald-600">Lathund</p>
          <h1 className="mt-3 text-3xl font-black text-gray-900 sm:text-4xl md:text-5xl">{l.title}</h1>
          <p className="mt-4 text-base leading-relaxed text-gray-600 md:text-lg">{l.lead}</p>
        </div>
        {preview && c.status && <DraftNote text={c.status} />}

        {/* The example flow, first: works from a phone */}
        <section aria-labelledby="exempel" className="mx-auto max-w-3xl rounded-2xl border border-emerald-100 bg-gradient-to-br from-white via-white to-emerald-50 p-5 shadow-sm md:p-7">
          <p className="text-[11px] font-semibold uppercase tracking-[0.35em] text-emerald-600">{l.example.eyebrow}</p>
          <h2 id="exempel" className="mt-2 text-2xl font-bold tracking-tight text-gray-900">{l.example.title}</h2>
          <p className="mt-2 text-sm leading-relaxed text-gray-700">{l.example.intro}</p>
          <ol className="mt-4 space-y-2.5">
            {l.example.steps.map((s, i) => (
              <li key={s} className="flex gap-3 text-[15px] leading-relaxed text-gray-800">
                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-sm font-bold text-white">{i + 1}</span>
                <span className="pt-0.5">{s}</span>
              </li>
            ))}
          </ol>
          <div className="mt-5">
            <GoButton href={l.example.href}>{l.example.label}</GoButton>
          </div>
        </section>

        <nav aria-label="På sidan" className="mx-auto mt-6 flex max-w-3xl flex-wrap justify-center gap-2">
          {l.phases.map((p) => (
            <a key={p.id} href={`#${p.id}`} className="inline-flex min-h-[44px] items-center rounded-[3px] border border-gray-300 bg-white px-3.5 py-2 text-sm font-semibold text-gray-700 transition hover:border-emerald-600 hover:text-emerald-700">
              {p.title}
            </a>
          ))}
        </nav>

        {l.phases.map((phase) => (
          <section key={phase.id} id={phase.id} className="scroll-mt-36 border-t border-gray-100 py-10 md:py-12">
            <h2 className="text-2xl font-bold tracking-tight text-gray-900 md:text-3xl">{phase.title}</h2>
            <ul className="mt-6 grid gap-3 md:grid-cols-2">
              {phase.tasks.map((t) => (
                <li key={t.id} id={t.id} className="scroll-mt-36 flex flex-col rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                  <h3 className="text-lg font-bold text-gray-900">{t.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-gray-700">{t.text}</p>
                  {t.source && <p className="mt-1.5 text-xs text-gray-500">{t.source}</p>}
                  {t.matte && <div className="mt-3"><MatteNote>{t.matte}</MatteNote></div>}
                  {t.contact && <div className="mt-3"><Placeholder>{t.contact}</Placeholder></div>}
                  <div className="mt-auto pt-4">
                    <a href={`${t.step.page || GUIDE}#${t.step.id}`} className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:underline">
                      Till steget i guiden: {t.step.label} <ArrowRight className="h-4 w-4" aria-hidden />
                    </a>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}

        <PrivacyNote text={l.privacy} />
      </div>
    </div>
  )
}
