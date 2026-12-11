import type { Metadata } from "next"
import { notFound } from "next/navigation"
import Link from "@/components/quiet-link"
import { Wallet } from "lucide-react"
import { KbBlocks } from "@/components/kunskapsbank/blocks"
import { getDocs, getHandbook, ROLES, type RoleKey } from "@/lib/kunskapsbank-data"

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
  const [handbook, docs] = await Promise.all([getHandbook(), getDocs()])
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
        {roll === "foraldrar" && (
          <Link href="/kunskapsbank/avgifter" className="mx-auto mb-6 flex max-w-xl items-center gap-4 rounded-2xl border border-emerald-100 bg-gradient-to-br from-white via-white to-emerald-50 p-4 shadow-sm transition hover:border-emerald-300">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700"><Wallet className="h-5 w-5" aria-hidden /></span>
            <span className="text-sm text-gray-700"><strong className="block text-gray-900">Avgifter för säsongen</strong>Vad det kostar per födelseår, medlemsavgift och hur ni betalar.</span>
          </Link>
        )}
        <KbBlocks blocks={rest} docs={docs.files} />
      </div>
    </div>
  )
}
