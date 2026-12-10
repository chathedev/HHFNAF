import type { Metadata } from "next"
import { headers } from "next/headers"
import { AlertTriangle, Baby, Download, FolderOpen, Sheet as SheetIcon } from "lucide-react"
import { BildbankGrid } from "@/components/kunskapsbank/bildbank-grid"
import { DEMO_LABEL, SHEET_COLUMNS, getBildbankFor, isStagingHost, publicBildbankImage } from "@/lib/bildbank"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "Bildbank" }

const fmt = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleString("sv-SE", { timeZone: "Europe/Stockholm", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : ""

export default async function BildbankPage() {
  const host = (await headers()).get("host")
  const list = await getBildbankFor(host)
  const images = list.images.map(publicBildbankImage)
  const folderLink = list.folder?.url
  const sheetLink = list.sheet?.url

  return (
    <div className="container px-4 md:px-6">
      <div className="mx-auto max-w-5xl">
        <div className="mx-auto max-w-3xl pb-10 pt-10 text-center md:pt-14">
          <p className="text-xs font-semibold uppercase tracking-[0.45em] text-emerald-600">Kunskapsbank</p>
          <h1 className="mt-3 text-4xl font-black text-gray-900 md:text-5xl">Bildbank</h1>
          <p className="mt-4 text-base leading-relaxed text-gray-600 md:text-lg">
            Bilder som föreningen har godkänt för publicering. Vid varje bild står var den får användas och om fotografen ska anges.
          </p>
        </div>

        {list.demo && (
          <div className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden />
            <p>
              <strong>{DEMO_LABEL}.</strong> Inga godkända bilder än. Exemplen nedan visar hur bildbanken fungerar och syns bara på staging.
            </p>
          </div>
        )}

        {list.stale && list.syncedAt && (
          <div className="mb-6 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" aria-hidden />
            <p>{list.error}</p>
          </div>
        )}

        {images.length === 0 ? (
          <div className="mx-auto max-w-xl rounded-2xl border border-dashed border-gray-300 bg-white p-8 text-center">
            <p className="text-lg font-bold text-gray-900">Inga godkända bilder än</p>
            <p className="mt-2 text-gray-500">När föreningen har godkänt en bild i arket Bildbank dyker den upp här inom en minut. Se hur du gör nedan.</p>
          </div>
        ) : (
          <BildbankGrid images={images} demo={Boolean(list.demo)} previewAll={isStagingHost(host)} />
        )}

        <section className="mt-14 border-t border-gray-100 pt-12" id="guide">
          <p className="text-[11px] font-semibold uppercase tracking-[0.35em] text-emerald-600">För dig som sköter bilderna</p>
          <h2 className="mt-2 text-2xl font-bold text-gray-900">Så lägger du till och tar bort bilder</h2>

          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <article className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-600">Lägga till en bild</h3>
              <ol className="mt-3 list-decimal space-y-2 pl-5 text-gray-700">
                <li>
                  Lägg bilden i Drive-mappen <strong>Webben / Bildbank</strong>. JPG, PNG, WebP eller HEIC.
                </li>
                <li>
                  Skriv en rad för bilden i arket <strong>Bildbank</strong> i samma mapp. Finns inget ark än: ladda ner mallen, importera den i Google Kalkylark och döp arket till Bildbank.
                </li>
                <li>
                  Sätt <strong>Godkänd</strong> till ja och fyll i var bilden får användas.
                </li>
                <li>Inom en minut syns bilden här. Bilder med Hemsida = ja får en bildlänk och går att välja i hemsidans redigerare.</li>
              </ol>
            </article>
            <article className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-600">Ta bort en bild ur urvalet</h3>
              <p className="mt-3 text-gray-700">
                Sätt <strong>Godkänd</strong> till nej, ta bort raden eller ta bort filen ur mappen. Inom en minut försvinner bilden härifrån, och även från sidor på hemsidan där den redan används.
              </p>
              <p className="mt-3 text-sm text-gray-500">Saknas en rad, eller är något oklart ifyllt, räknas bilden som inte godkänd.</p>
            </article>
          </div>

          <div className="mt-4 flex items-start gap-3 rounded-2xl border border-orange-200 bg-orange-50 p-5 text-gray-800">
            <Baby className="mt-0.5 h-5 w-5 shrink-0 text-orange-600" aria-hidden />
            <p>
              <strong>Barn som går att känna igen.</strong> Kolumnen Barn går att känna igen måste alltid fyllas i med ja eller nej. Är det ja publiceras bilden bara om <strong>Samtycke finns</strong> är ja, alltså att vårdnadshavare har sagt ja. Tas samtycket tillbaka: sätt Godkänd till nej direkt.
            </p>
          </div>

          <div className="mt-8">
            <h3 className="text-lg font-bold text-gray-900">Kolumner i arket</h3>
            <p className="mt-1 text-sm text-gray-500">En rad per bild. Rubrikerna ska stå på första raden, stora och små bokstäver spelar ingen roll.</p>
            <div className="mt-4 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-left text-xs uppercase tracking-wider text-gray-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Kolumn</th>
                    <th className="px-4 py-3 font-semibold">Vad du skriver</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {SHEET_COLUMNS.map((c) => (
                    <tr key={c.name}>
                      <td className="px-4 py-2.5 font-semibold text-gray-900 sm:whitespace-nowrap">{c.name}</td>
                      <td className="px-4 py-2.5 text-gray-600">{c.hint}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href="/kunskapsbank/bildbank/mall.csv"
              download
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-emerald-700"
            >
              <Download className="h-4 w-4" aria-hidden /> Ladda ner mallen (CSV)
            </a>
            {folderLink && (
              <a href={folderLink} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-800 hover:border-emerald-300 hover:text-emerald-700">
                <FolderOpen className="h-4 w-4" aria-hidden /> Öppna mappen i Drive
              </a>
            )}
            {sheetLink && (
              <a href={sheetLink} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-800 hover:border-emerald-300 hover:text-emerald-700">
                <SheetIcon className="h-4 w-4" aria-hidden /> Öppna arket
              </a>
            )}
          </div>
          {(folderLink || sheetLink) && <p className="mt-2 text-xs text-gray-400">Länkarna fungerar för dig som har tillgång till föreningens Drive.</p>}
        </section>

        {list.syncedAt && (
          <p className="mt-10 text-center text-sm text-gray-400">
            Senast kontrollerat {fmt(list.syncedAt)}. {list.counts.files} {list.counts.files === 1 ? "bild" : "bilder"} i mappen, {list.counts.approved} godkända
            {list.counts.notApproved ? `, ${list.counts.notApproved} inte godkända` : ""}.{!list.sheet ? " Arket Bildbank finns inte än." : ""}
          </p>
        )}
      </div>
    </div>
  )
}
