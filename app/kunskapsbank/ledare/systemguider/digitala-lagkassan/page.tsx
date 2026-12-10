import type { Metadata } from "next"
import { headers } from "next/headers"
import { notFound } from "next/navigation"
import { Crumbs, DraftNote, GoButton, MatteNote, Placeholder, PrivacyNote } from "@/components/kunskapsbank/guides"
import { getLagkassan, lagkassanPublishable } from "@/lib/kunskapsbank-guides"
import { isPreviewHost } from "@/lib/kunskapsbank-data"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "Digitala Lagkassan: guide" }

// Ledare > Systemguider > Digitala Lagkassan (Jonas 2026-12-10): the lagkassör finds what applies
// to the task and clicks on to the system. A separate service from Lagkassan i laget.se.
export default async function DigitalaLagkassanGuide() {
  const [c, h] = await Promise.all([getLagkassan(), headers()])
  const preview = isPreviewHost(h.get("host"))
  if (!preview && !lagkassanPublishable(c)) notFound()
  const g = c.guide
  const primary = g.vendor.links.find((x) => x.primary)
  return (
    <div className="container px-4 md:px-6">
      <div className="mx-auto max-w-4xl">
        <div className="mx-auto max-w-3xl pb-8 pt-8 text-center md:pt-14">
          <Crumbs items={[{ label: "Ledare", href: "/kunskapsbank/ledare" }, { label: "Systemguider", href: "/kunskapsbank/ledare/systemguider" }, { label: "Digitala Lagkassan" }]} />
          <p className="text-xs font-semibold uppercase tracking-[0.45em] text-emerald-600">Systemguide</p>
          <h1 className="mt-3 text-3xl font-black text-gray-900 sm:text-4xl md:text-5xl">{g.title}</h1>
          <p className="mt-4 text-base leading-relaxed text-gray-600 md:text-lg">{g.lead}</p>
          <p className="mt-2 text-sm text-gray-500">{g.who}</p>
        </div>
        {preview && c.status && <DraftNote text={c.status} />}

        <div className="mx-auto max-w-3xl rounded-[3px] border-l-4 border-emerald-500 bg-emerald-50/70 px-4 py-3 text-sm leading-relaxed text-gray-800">
          Det här är guiden för <strong>Digitala Lagkassan</strong>. Lagkassan i laget.se är en annan tjänst.{" "}
          <a href="/kunskapsbank/ledare/systemguider#tjanster" className="inline-flex min-h-[44px] items-center font-semibold text-emerald-700 hover:underline">Se skillnaden</a>
        </div>

        <div className="mx-auto mt-4 max-w-3xl"><Placeholder>{g.approved}</Placeholder></div>

        {/* What do you want to do? */}
        <nav aria-label="Vad vill du göra?" className="mx-auto mt-8 max-w-3xl">
          <h2 className="text-lg font-bold text-gray-900">Vad vill du göra?</h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {g.steps.map((s, i) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="flex min-h-[52px] items-center gap-3 rounded-2xl border border-gray-200 bg-white px-4 py-3 text-[15px] font-semibold text-gray-900 shadow-sm transition hover:border-emerald-400">
                  <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-sm font-bold text-white">{i + 1}</span>
                  {s.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <ol className="mt-10 space-y-4">
          {g.steps.map((s, i) => (
            <li key={s.id} id={s.id} className="scroll-mt-36 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm md:p-6">
              <div className="flex items-start gap-3">
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-sm font-bold text-white">{i + 1}</span>
                <h2 className="pt-0.5 text-xl font-bold text-gray-900">{s.title}</h2>
              </div>
              <p className="mt-3 text-[15px] leading-relaxed text-gray-800">{s.text}</p>
              {s.source && <p className="mt-1.5 text-xs text-gray-500">{s.source}</p>}
              <div className="mt-3 space-y-2">
                {s.matte && <MatteNote>{s.matte}</MatteNote>}
                {s.contact && <Placeholder>{s.contact}</Placeholder>}
              </div>
              <div className="mt-4 flex flex-wrap gap-3">
                <GoButton href={s.go.href} external>{s.go.label}</GoButton>
              </div>
            </li>
          ))}
        </ol>

        <section aria-labelledby="leverantor" className="mt-12 border-t border-gray-100 pt-10">
          <h2 id="leverantor" className="text-2xl font-bold tracking-tight text-gray-900">{g.vendor.title}</h2>
          <p className="mt-2 text-sm text-gray-600">{g.vendor.lead}</p>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {g.vendor.links.map((l) => (
              <li key={l.href}>
                <GoButton href={l.href} external tone={l === primary ? "primary" : "plain"}>{l.label}</GoButton>
              </li>
            ))}
          </ul>
          <div className="mt-4"><Placeholder>{g.vendor.placeholder}</Placeholder></div>
        </section>

        <section aria-labelledby="ex" className="mt-10 rounded-2xl border border-emerald-100 bg-gradient-to-br from-white via-white to-emerald-50 p-5 shadow-sm md:p-6">
          <h2 id="ex" className="text-lg font-bold text-gray-900">{g.example.title}</h2>
          <p className="mt-2 text-sm leading-relaxed text-gray-700">{g.example.text}</p>
          <div className="mt-4"><GoButton href={g.example.href} tone="plain">{g.example.label}</GoButton></div>
        </section>

        <PrivacyNote text="Den här sidan visar aldrig saldon, kvitton eller bokföringsunderlag. De finns bara i Digitala Lagkassan, bakom din egen inloggning." />
      </div>
    </div>
  )
}
