import type { Metadata } from "next"
import { headers } from "next/headers"
import { ArrowUpRight, FileText, Heart, Shirt } from "lucide-react"
import { VerifyChip } from "@/components/kunskapsbank/ekonomi"
import { getDocs, isPreviewHost, resolveDoc } from "@/lib/kunskapsbank-data"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "Föreningskläder" }

const TEAM_SHOP = "https://team.intersport.se/harnosands-handbollsforening"
const SUPPORTER_SHOP = "https://shop.harnosandshf.se"

// Föreningskläder (Jonas 2026-12-09): the club's Intersport team shop for players, coaches and
// parents ordering the club's kit, kept apart from the supporter shop. HHF's own ordering routine
// comes from Webben on Drive once it is approved there; until then the steps below are a draft.
export default async function ForeningskladerPage() {
  const [docsIndex, h] = await Promise.all([getDocs(), headers()])
  const preview = isPreviewHost(h.get("host"))
  const routine = resolveDoc("foreningsklader", "alla", docsIndex.files, preview)
  const approvedRoutine = routine && routine.status === "approved" ? routine : null
  const steps = [
    { title: "Kolla med lagets ledare", text: "Laget bestämmer vilka plagg som gäller, till exempel matchställ, träningströja och overall, och om något ska tryckas med namn eller nummer.", verify: true },
    { title: "Beställ i föreningsshopen", text: "Logga in eller skapa konto hos Intersport och välj Härnösands HF. Där finns föreningens godkända plagg och färger.", verify: true },
    { title: "Betalning och leverans", text: "Du betalar själv i shopen. Leverans och hämtning sker enligt Intersports villkor.", verify: true },
  ]
  return (
    <div className="container px-4 md:px-6">
      <div className="mx-auto max-w-5xl">
        <div className="mx-auto max-w-3xl pb-10 pt-10 text-center md:pt-14">
          <p className="text-xs font-semibold uppercase tracking-[0.45em] text-emerald-600">Kunskapsbank</p>
          <h1 className="mt-3 text-4xl font-black text-gray-900 md:text-5xl">Föreningskläder</h1>
          <p className="mt-4 text-base leading-relaxed text-gray-600 md:text-lg">För spelare, ledare och föräldrar som ska beställa föreningens kläder till laget.</p>
        </div>

        <div className="grid gap-4 md:grid-cols-[1.25fr_0.75fr]">
          {/* The team shop: this page's main way in */}
          <a href={TEAM_SHOP} target="_blank" rel="noopener noreferrer" className="group flex flex-col justify-between rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-600 to-emerald-800 p-6 text-white shadow-sm transition hover:shadow-lg md:p-8">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-white/15">
              <Shirt className="h-6 w-6" aria-hidden />
            </span>
            <span className="mt-6 block">
              <span className="block text-xs font-semibold uppercase tracking-[0.3em] text-emerald-100">För spelare, ledare och föräldrar</span>
              <span className="mt-2 block text-2xl font-black md:text-3xl">Föreningsshopen hos Intersport</span>
              <span className="mt-2 block text-sm leading-relaxed text-emerald-50">Matchställ, träningskläder och overaller i föreningens färger.</span>
              <span className="mt-5 inline-flex items-center gap-2 rounded-[3px] bg-white px-4 py-2.5 text-sm font-bold text-emerald-800 transition group-hover:bg-emerald-50">
                Till föreningsshopen <ArrowUpRight className="h-4 w-4" aria-hidden />
              </span>
            </span>
          </a>

          {/* The supporter shop: a different audience, its own way in */}
          <a href={SUPPORTER_SHOP} target="_blank" rel="noopener noreferrer" className="group flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-6 shadow-sm transition hover:border-emerald-300 md:p-8">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-gray-100 text-gray-700">
              <Heart className="h-6 w-6" aria-hidden />
            </span>
            <span className="mt-6 block">
              <span className="block text-xs font-semibold uppercase tracking-[0.3em] text-gray-500">För supportrar</span>
              <span className="mt-2 block text-xl font-black text-gray-900">Supporterbutiken</span>
              <span className="mt-2 block text-sm leading-relaxed text-gray-600">Supporterplagg och presenter för dig som vill heja på HHF. Inte för lagets kläder.</span>
              <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 group-hover:underline">
                Till supporterbutiken <ArrowUpRight className="h-4 w-4" aria-hidden />
              </span>
            </span>
          </a>
        </div>

        <section className="mt-12 border-t border-gray-100 pt-12">
          <p className="text-[11px] font-semibold uppercase tracking-[0.35em] text-emerald-600">Så beställer du</p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-gray-900 md:text-3xl">HHF:s beställningsrutin</h2>
          {approvedRoutine ? (
            <p className="mt-4 text-gray-700">
              Följ föreningens rutin:{" "}
              <a href={approvedRoutine.href} className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline">
                <FileText className="h-4 w-4" aria-hidden /> {approvedRoutine.title}
              </a>
            </p>
          ) : (
            <>
              {preview && (
                <p className="mt-4 max-w-3xl rounded-[3px] border-l-4 border-amber-400 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                  <strong className="font-semibold">Utkast.</strong> Den slutliga rutinen hämtas från Webben-mappen på Drive. Lägg ett dokument med "Föreningskläder" i namnet där, så visas det här i stället för stegen nedan.
                </p>
              )}
              <ol className="mt-6 grid gap-3 md:grid-cols-3">
                {steps.map((step, i) => (
                  <li key={step.title} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-emerald-600 text-sm font-bold text-white">{i + 1}</span>
                    <strong className="mt-3 block text-gray-900">
                      {step.title}
                      <VerifyChip show={preview && step.verify} />
                    </strong>
                    <span className="mt-1 block text-sm leading-relaxed text-gray-700">{step.text}</span>
                  </li>
                ))}
              </ol>
            </>
          )}
        </section>
      </div>
    </div>
  )
}
