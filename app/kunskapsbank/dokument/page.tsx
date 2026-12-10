import type { Metadata } from "next"
import Link from "@/components/quiet-link"
import { FileText } from "lucide-react"
import { headers } from "next/headers"
import { ROLES, docAudiences, getDocs, isPreviewHost } from "@/lib/kunskapsbank-data"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "Dokument" }

const fmt = (iso?: string | null, withTime = false) =>
  iso ? new Date(iso).toLocaleString("sv-SE", { timeZone: "Europe/Stockholm", day: "numeric", month: "short", year: "numeric", ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}) }) : ""

export default async function DokumentPage() {
  const [{ files: all, syncedAt }, h] = await Promise.all([getDocs(), headers()])
  // Only approved documents are listed. The preview also lists the rest, marked "Ej godkänd",
  // so the working group can see what is waiting.
  const preview = isPreviewHost(h.get("host"))
  const files = all.filter((f) => preview || docAudiences(f) !== null)
  const scopeLabel = (f: (typeof all)[number]) => {
    const a = docAudiences(f)
    if (a === null) return "Ej godkänd"
    if (a === "alla") return null
    return `För ${a.map((k) => ROLES[k].short.toLowerCase()).join(" och ")}`
  }
  const groups = Array.from(new Set(files.map((f) => f.folder || "Allmänt")))
  return (
    <div className="container px-4 md:px-6">
      <div className="mx-auto max-w-5xl">
        <div className="mx-auto max-w-3xl pb-10 pt-10 text-center md:pt-14">
          <p className="text-xs font-semibold uppercase tracking-[0.45em] text-emerald-600">Kunskapsbank</p>
          <h1 className="mt-3 text-4xl font-black text-gray-900 md:text-5xl">Föreningens dokument</h1>
          <p className="mt-4 text-base leading-relaxed text-gray-600 md:text-lg">Hämtas direkt från föreningens Drive och uppdateras automatiskt när något ändras.</p>
        </div>
        {files.length === 0 ? (
          <p className="mx-auto max-w-xl rounded-2xl border border-dashed border-gray-300 bg-white p-6 text-center text-gray-500">Inga dokument ännu. Det som läggs i föreningens Drive-mapp dyker upp här inom en minut.</p>
        ) : (
          groups.map((g) => (
            <section key={g} className="border-t border-gray-100 py-8">
              <h2 className="text-lg font-bold text-gray-900">{g}</h2>
              <ul className="mt-4 divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                {files
                  .filter((f) => (f.folder || "Allmänt") === g)
                  .map((f) => (
                    <li key={f.id}>
                      <Link href={`/kunskapsbank/dokument/${f.id}`} className="group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-gray-50">
                        <FileText className="h-5 w-5 shrink-0 text-orange-500" aria-hidden />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold text-gray-900 group-hover:text-emerald-700">{f.name}</span>
                          {f.modified && <span className="block text-sm text-gray-500">Ändrad {fmt(f.modified)}</span>}
                          {scopeLabel(f) && (
                            <span className={`mt-1 inline-block rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${docAudiences(f) === null ? "bg-amber-100 text-amber-800" : "bg-emerald-50 text-emerald-700"}`}>
                              {scopeLabel(f)}
                            </span>
                          )}
                        </span>
                        <span className="shrink-0 text-xs font-semibold uppercase tracking-wider text-gray-400">{f.kind.label}</span>
                      </Link>
                    </li>
                  ))}
              </ul>
            </section>
          ))
        )}
        {syncedAt && <p className="mt-6 text-center text-sm text-gray-400">Senast kontrollerat {fmt(syncedAt, true)}</p>}
      </div>
    </div>
  )
}
