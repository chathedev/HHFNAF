import type { Metadata } from "next"
import { notFound } from "next/navigation"
import Link from "@/components/quiet-link"
import { ArrowLeft, Download } from "lucide-react"
import { headers } from "next/headers"
import { docAudiences, getDoc, isPreviewHost } from "@/lib/kunskapsbank-data"

export const dynamic = "force-dynamic"
type Params = { id: string }

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { id } = await params
  const doc = await getDoc(id)
  return { title: doc ? doc.file.name : "Dokument" }
}

// One Drive document. Docs and Sheets arrive as HTML that the kb service has already rebuilt
// from an allowlist (src/drive.js sanitize); other files are downloaded via ./fil.
export default async function DokumentVisning({ params }: { params: Promise<Params> }) {
  const { id } = await params
  const doc = await getDoc(id)
  if (!doc) notFound()
  // Unapproved documents (drafts, working material) open in the preview only.
  if (docAudiences(doc.file) === null && !isPreviewHost((await headers()).get("host"))) notFound()
  const { file, html } = doc
  return (
    <div className="container px-4 md:px-6">
      <div className="mx-auto max-w-3xl pt-10 md:pt-14">
        <Link href="/kunskapsbank/dokument" className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:underline">
          <ArrowLeft className="h-4 w-4" aria-hidden /> Alla dokument
        </Link>
        <p className="mt-6 text-xs font-semibold uppercase tracking-[0.35em] text-emerald-600">{file.folder || "Dokument"}</p>
        <h1 className="mt-2 text-3xl font-black text-gray-900 md:text-4xl">{file.name}</h1>
        {file.modified && (
          <p className="mt-2 text-sm text-gray-500">
            Senast ändrad {new Date(file.modified).toLocaleString("sv-SE", { timeZone: "Europe/Stockholm", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" })}. Uppdateras automatiskt.
          </p>
        )}
        {html !== null ? (
          <article
            className="mt-8 rounded-2xl border border-gray-200 bg-white p-6 leading-relaxed text-gray-800 shadow-sm [overflow-wrap:anywhere] md:p-8 [&_a]:font-semibold [&_a]:text-emerald-700 [&_a]:underline [&_h1]:mt-6 [&_h1]:text-2xl [&_h1]:font-bold [&_h2]:mt-6 [&_h2]:text-xl [&_h2]:font-bold [&_h3]:mt-4 [&_h3]:font-bold [&_li]:mt-1 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:mt-3 [&_table]:mt-4 [&_table]:block [&_table]:overflow-x-auto [&_td]:border [&_td]:border-gray-200 [&_td]:px-3 [&_td]:py-2 [&_th]:border [&_th]:border-gray-200 [&_th]:bg-gray-50 [&_th]:px-3 [&_th]:py-2 [&_th]:text-left [&_ul]:list-disc [&_ul]:pl-6"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        ) : (
          <a href={`/kunskapsbank/dokument/${file.id}/fil`} className="mt-8 inline-flex items-center gap-2 rounded-[3px] bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-orange-600">
            <Download className="h-4 w-4" aria-hidden /> Öppna {file.kind.label}
          </a>
        )}
      </div>
    </div>
  )
}
