import type { Metadata } from "next"
import { headers } from "next/headers"
import { notFound } from "next/navigation"
import { ArrowUpRight } from "lucide-react"
import { Crumbs, DraftNote, GoButton, MatteNote, Placeholder } from "@/components/kunskapsbank/guides"
import { getLagkassan, lagkassanPublishable } from "@/lib/kunskapsbank-guides"
import { getDocs, isPreviewHost, resolveDoc } from "@/lib/kunskapsbank-data"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "Systemguider" }

// Ledare > Systemguider: the systems a leader or treasurer works in. Digitala Lagkassan and
// Lagkassan i laget.se are shown as two separate services.
export default async function SystemguiderIndex() {
  const [c, h, docs] = await Promise.all([getLagkassan(), headers(), getDocs()])
  const preview = isPreviewHost(h.get("host"))
  // Folkbildning (RF-SISU) in Idrottsarenan: linked only once an APPROVED version is in Webben. A draft (its name,
  // its folder or its own first lines say so) is never linked; the preview only shows that a draft exists.
  const fk = resolveDoc("folkbildning-guide", "ledare", docs.files, preview)
  const fkDraft = preview && !fk && docs.files.some((d) => /folkbildning och utbildning/i.test(d.name))
  if (!preview && !lagkassanPublishable(c)) notFound()
  const s = c.services
  return (
    <div className="container px-4 md:px-6">
      <div className="mx-auto max-w-4xl">
        <div className="mx-auto max-w-3xl pb-8 pt-8 text-center md:pt-14">
          <Crumbs items={[{ label: "Ledare", href: "/kunskapsbank/ledare" }, { label: "Systemguider" }]} />
          <h1 className="mt-3 text-3xl font-black text-gray-900 sm:text-4xl md:text-5xl">Systemguider</h1>
          <p className="mt-4 text-base leading-relaxed text-gray-600 md:text-lg">Hitta guiden för det system du ska arbeta i, och gå vidare dit.</p>
        </div>
        {preview && c.status && <DraftNote text={c.status} />}
        <section id="tjanster" className="scroll-mt-36">
          <h2 className="text-2xl font-bold tracking-tight text-gray-900">{s.title}</h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-gray-600">{s.lead}</p>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <article className="flex flex-col rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm">
              <h3 className="text-xl font-bold text-gray-900">{s.dlk.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-gray-700">{s.dlk.text}</p>
              <div className="mt-auto pt-4"><GoButton href={s.dlk.href}>{s.dlk.label}</GoButton></div>
            </article>
            <article className="flex flex-col rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
              <h3 className="text-xl font-bold text-gray-900">{s.laget.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-gray-700">{s.laget.text}</p>
              <div className="mt-3"><Placeholder>{s.laget.placeholder}</Placeholder></div>
              <div className="mt-auto pt-4">
                <a href={s.laget.external.href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:underline">
                  {s.laget.external.label} <ArrowUpRight className="h-4 w-4" aria-hidden />
                </a>
              </div>
            </article>
          </div>
          {(fk || fkDraft) && (
            <div className="mt-4">
              <article className="flex flex-col rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                <h3 className="text-xl font-bold text-gray-900">Folkbildning och utbildning i Idrottsarenan</h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-700">För dig som samordnar en utbildning, lärgrupp eller ett utvecklingsarbete med RF-SISU: vad som görs före, vid och efter träffen.</p>
                {fk ? (
                  <div className="mt-auto pt-4"><GoButton href={fk.href}>Öppna guiden</GoButton></div>
                ) : (
                  <div className="mt-3"><Placeholder>Utkast för sakgranskning finns i Drive (Arbetsmaterial). Den visas för ledare först när en godkänd version ligger i Webben.</Placeholder></div>
                )}
              </article>
            </div>
          )}
          <div className="mt-4"><MatteNote>{s.which}</MatteNote></div>
        </section>
      </div>
    </div>
  )
}
