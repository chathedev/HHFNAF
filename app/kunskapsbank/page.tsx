import Link from "@/components/quiet-link"
import { ArrowRight, Coffee, FileText, MessageCircle, Shirt, Wallet, Wrench } from "lucide-react"
import { headers } from "next/headers"
import { ekonomiVisible, getDocs, getFees, ROLES } from "@/lib/kunskapsbank-data"
import { guidesVisible } from "@/lib/kunskapsbank-guides"

export const dynamic = "force-dynamic"

const ROLE_IMAGES: Record<string, string> = {
  foraldrar: "/hero/p16-skott-hsta.webp",
  spelare: "/hero/f16-skott-tpleiner.webp",
  ledare: "/hero/hhf-forsvar.webp",
}

export default async function KunskapsbankStart() {
  const [fees, docs, h] = await Promise.all([getFees(), getDocs(), headers()])
  const showEkonomi = await ekonomiVisible(h.get("host"))
  const guides = await guidesVisible(h.get("host"))
  return (
    <div className="container px-4 md:px-6">
      <div className="mx-auto max-w-5xl">
        {/* Page title, the same as /lag and /kontakt */}
        <div className="mx-auto max-w-3xl pb-10 pt-10 text-center md:pt-14">
          <p className="text-xs font-semibold uppercase tracking-[0.45em] text-emerald-600">Härnösands HF</p>
          <h1 className="mt-3 text-4xl font-black text-gray-900 md:text-5xl">Kunskapsbank</h1>
          <p className="mt-4 text-base leading-relaxed text-gray-600 md:text-lg">Allt du behöver veta om att vara med i föreningen, samlat på ett ställe. Välj vem du är.</p>
        </div>

        {/* Who are you */}
        <div className="grid gap-4 md:grid-cols-3">
          {(Object.keys(ROLES) as (keyof typeof ROLES)[]).map((key) => (
            <Link key={key} href={`/kunskapsbank/${key}`} className="group block">
              <article className="h-full overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition group-hover:-translate-y-1 group-hover:border-emerald-300 group-hover:shadow-lg">
                <div className="relative h-36 overflow-hidden bg-gray-100">
                  <img src={ROLE_IMAGES[key]} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover transition group-hover:scale-[1.03]" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" aria-hidden />
                  <p className="absolute bottom-3 left-4 text-[10px] font-semibold uppercase tracking-[0.35em] text-white/90">För dig som är</p>
                </div>
                <div className="p-5">
                  <h2 className="text-xl font-bold text-gray-900">{ROLES[key].label}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-gray-600">{ROLES[key].lead}</p>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700">
                    Läs mer <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" aria-hidden />
                  </span>
                </div>
              </article>
            </Link>
          ))}
        </div>

        {/* Quick ways in */}
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {showEkonomi && <Link href="/kunskapsbank/ekonomi" className="group flex items-start gap-4 rounded-2xl border border-emerald-100 bg-gradient-to-br from-white via-white to-emerald-50 p-5 shadow-sm transition hover:border-emerald-300">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700"><Wallet className="h-5 w-5" aria-hidden /></span>
            <span>
              <span className="block font-bold text-gray-900">Ekonomi {fees.season}</span>
              <span className="mt-1 block text-sm text-gray-600">Avgifter, lagbidrag och vem som betalar vad.</span>
            </span>
          </Link>}
          <Link href="/kunskapsbank/foreningsklader" className="group flex items-start gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:border-emerald-300">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700"><Shirt className="h-5 w-5" aria-hidden /></span>
            <span>
              <span className="block font-bold text-gray-900">Föreningskläder</span>
              <span className="mt-1 block text-sm text-gray-600">Beställ lagets kläder hos Intersport.</span>
            </span>
          </Link>
          <Link href="/kunskapsbank/dokument" className="group flex items-start gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:border-emerald-300">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700"><FileText className="h-5 w-5" aria-hidden /></span>
            <span>
              <span className="block font-bold text-gray-900">Föreningens dokument</span>
              <span className="mt-1 block text-sm text-gray-600">{docs.files.length ? `${docs.files.length} dokument, alltid aktuella.` : "Rutiner, policys och underlag, uppdateras automatiskt."}</span>
            </span>
          </Link>
          <div className="flex items-start gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700"><MessageCircle className="h-5 w-5" aria-hidden /></span>
            <span>
              <span className="block font-bold text-gray-900">Fråga assistenten</span>
              <span className="mt-1 block text-sm text-gray-600">Chatten nere till höger svarar på frågor om avgifter, träningar, matcher och föreningen.</span>
            </span>
          </div>
        </div>

        {guides.cafe && (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Link href="/kunskapsbank/arbetsuppdrag/cafe" className="group flex min-h-[44px] items-start gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:border-emerald-300">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700"><Coffee className="h-5 w-5" aria-hidden /></span>
              <span>
                <span className="block font-bold text-gray-900">Cafépass</span>
                <span className="mt-1 block text-sm text-gray-600">Checklista för före, under och efter passet.</span>
              </span>
            </Link>
            <Link href="/kunskapsbank/arbetsuppdrag" className="group flex min-h-[44px] items-start gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:border-emerald-300">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700"><Wrench className="h-5 w-5" aria-hidden /></span>
              <span>
                <span className="block font-bold text-gray-900">Arbetsuppdrag</span>
                <span className="mt-1 block text-sm text-gray-600">Café och andra insatser för föreningen.</span>
              </span>
            </Link>
          </div>
        )}

        {/* Short facts */}
        <section className="mt-14 border-t border-gray-100 pt-12">
          <div className="grid gap-8 md:grid-cols-3">
            {[
              ["Laget.se", "Kallelser, närvaro, truppen och lagets kalender finns på laget.se. Där svarar du också på kallelser."],
              ["Lagets kassör", "Avgifter samlas in av lagets kassör, som betalar vidare till föreningen."],
              ["Kontakt", "Frågor du inte hittar svar på: prata med lagets ledare eller mejla kontakt@harnosandshf.se."],
            ].map(([title, text]) => (
              <div key={title}>
                <p className="text-[11px] font-semibold uppercase tracking-[0.35em] text-emerald-600">{title}</p>
                <p className="mt-2 leading-relaxed text-gray-700">{text}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
