import type { Metadata } from "next"
import { headers } from "next/headers"
import { notFound } from "next/navigation"
import Link from "@/components/quiet-link"
import { Coffee, FileText, Shirt, Wallet, Wrench } from "lucide-react"
import { KbBlocks } from "@/components/kunskapsbank/blocks"
import { guidesVisible } from "@/lib/kunskapsbank-guides"
import { ekonomiVisible, getDocs, getHandbook, isPreviewHost, ROLES, type RoleKey } from "@/lib/kunskapsbank-data"

export const dynamic = "force-dynamic"

type Params = { roll: string }

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { roll } = await params
  return { title: Object.prototype.hasOwnProperty.call(ROLES, roll) ? ROLES[roll as RoleKey].label : "Kunskapsbank" }
}

export default async function RolePage({ params }: { params: Promise<Params> }) {
  const { roll } = await params
  if (!Object.prototype.hasOwnProperty.call(ROLES, roll)) notFound()
  const role = ROLES[roll as RoleKey]
  const [handbook, docs, h] = await Promise.all([getHandbook(), getDocs(), headers()])
  const ctx = { audience: roll as RoleKey, preview: isPreviewHost(h.get("host")) }
  const showEkonomi = await ekonomiVisible(h.get("host"))
  const guides = await guidesVisible(h.get("host"))
  const blocks = (handbook[roll] && handbook[roll].blocks) || []
  // The first text block is the page intro; the rest follow as sections.
  const intro = blocks[0] && blocks[0].type === "text" ? blocks[0] : null
  const rest = intro ? blocks.slice(1) : blocks
  return (
    <div className="container px-4 md:px-6">
      <div className="mx-auto max-w-5xl">
        <div className="mx-auto max-w-3xl pb-6 pt-10 text-center md:pt-14">
          <p className="text-xs font-semibold uppercase tracking-[0.45em] text-emerald-600">Kunskapsbank</p>
          <h1 className="mt-3 text-4xl font-black text-gray-900 md:text-5xl">{role.label}</h1>
          <p className="mt-4 text-base leading-relaxed text-gray-600 md:text-lg">{intro && intro.paragraphs && intro.paragraphs[0] ? intro.paragraphs[0] : role.lead}</p>
          {intro && intro.callout && <p className="mx-auto mt-5 max-w-2xl rounded-[3px] border-l-4 border-emerald-500 bg-emerald-50/70 px-4 py-3 text-left text-sm leading-relaxed text-gray-800">{intro.callout}</p>}
        </div>
        {(roll === "foraldrar" || roll === "ledare") && (
          <div className="mx-auto mb-6 grid max-w-3xl gap-3 sm:grid-cols-2">
            {showEkonomi && <Link href="/kunskapsbank/ekonomi" className="flex items-center gap-4 rounded-2xl border border-emerald-100 bg-gradient-to-br from-white via-white to-emerald-50 p-4 shadow-sm transition hover:border-emerald-300">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700"><Wallet className="h-5 w-5" aria-hidden /></span>
              <span className="text-sm text-gray-700">
                <strong className="block text-gray-900">Så fungerar ekonomin</strong>
                {roll === "ledare" ? "Lagbidrag, utbetalningar, inköp och utlägg." : "Vad familjen betalar och vad föreningen bekostar."}
              </span>
            </Link>}
            <Link href="/kunskapsbank/foreningsklader" className="flex items-center gap-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm transition hover:border-emerald-300">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700"><Shirt className="h-5 w-5" aria-hidden /></span>
              <span className="text-sm text-gray-700"><strong className="block text-gray-900">Föreningskläder</strong>Beställ lagets kläder hos Intersport.</span>
            </Link>
          </div>
        )}
        {roll === "ledare" && (guides.lagkassan || guides.cafe) && (
          <div className="mx-auto mb-6 grid max-w-3xl gap-3 sm:grid-cols-3">
            {guides.lagkassan && <Link href="/kunskapsbank/ledare/roller/lagkassor" className="flex min-h-[44px] items-center gap-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm transition hover:border-emerald-300">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700"><FileText className="h-5 w-5" aria-hidden /></span>
              <span className="text-sm text-gray-700"><strong className="block text-gray-900">Roller: Lagkassör</strong>Lathund före, under och efter säsongen.</span>
            </Link>}
            {guides.lagkassan && <Link href="/kunskapsbank/ledare/systemguider" className="flex min-h-[44px] items-center gap-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm transition hover:border-emerald-300">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700"><Wrench className="h-5 w-5" aria-hidden /></span>
              <span className="text-sm text-gray-700"><strong className="block text-gray-900">Systemguider</strong>Digitala Lagkassan, steg för steg.</span>
            </Link>}
            {guides.cafe && <Link href="/kunskapsbank/arbetsuppdrag" className="flex min-h-[44px] items-center gap-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm transition hover:border-emerald-300">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700"><Coffee className="h-5 w-5" aria-hidden /></span>
              <span className="text-sm text-gray-700"><strong className="block text-gray-900">Arbetsuppdrag</strong>Café och andra insatser.</span>
            </Link>}
          </div>
        )}
        {roll === "foraldrar" && guides.cafe && (
          <div className="mx-auto mb-6 max-w-3xl">
            <Link href="/kunskapsbank/arbetsuppdrag/cafe" className="flex min-h-[44px] items-center gap-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm transition hover:border-emerald-300">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700"><Coffee className="h-5 w-5" aria-hidden /></span>
              <span className="text-sm text-gray-700"><strong className="block text-gray-900">Cafépass</strong>Checklista för före, under och efter passet.</span>
            </Link>
          </div>
        )}
        <KbBlocks blocks={rest} docs={docs.files} ctx={ctx} />
      </div>
    </div>
  )
}
